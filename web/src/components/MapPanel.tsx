/**
 * 地图组件（双底图 + 开放数据叠加层）。
 *
 * 合规说明：
 *   - **底图 A「合规底图」**：腾讯位置服务 JS API GL（境内合规白名单服务）。
 *     key 只存在于后端（服务端通过 /_TMapService/* 反向代理注入），
 *     前端脚本 URL 不带 key 参数，浏览器 Network 面板看不到明文 key。
 *   - **底图 B「香港官方地图」**：香港地政总署测绘处官方矢量地图
 *     （Vector Map API，法定地图数据，官方样式自带 attribution 归因）。
 *   - **叠加数据层**通过本站后端代理读取：
 *       ① OpenStreetMap 开放矢量要素 / 地名（ODbL 1.0）
 *       ② 香港政府「数据一站通」开放数据集
 *     本站不代理、不渲染任何境外地图瓦片；所有叠加要素均绘制在底图之上。
 *
 * 降级：若后端未配置 TMAP_KEY，合规底图自动切换为「列表模式」，
 * 官方地图底图仍可正常使用；两者都不可用时仍展示全部地址、办公时间与官方链接。
 */
import { useCallback, useEffect, useRef, useState } from 'react';
// 样式随构建产物本地打包；渲染器 JS 按需动态加载（见 loadMapLibre），
// 避免 ~800KB 的地图库进入首屏包，影响手机端打开速度。
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  API_BASE,
  fetchGovDatasets,
  fetchLandsdStyle,
  fetchMapSources,
  fetchOsmVector,
  geocodeOsm,
  type GeoJsonFeature,
  type MapSourceInfo,
} from '../lib/api';
import { shareCode } from '../lib/share';
import { useLang } from '../lib/i18n';

export interface MapMarker {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  info?: string;
}

declare global {
  interface Window {
    TMap?: any;
    _TMapSecurityConfig?: { serviceHost: string };
    maplibregl?: any;
  }
}

const SDK_URL = 'https://map.qq.com/api/gljs?v=1.exp';

/** 底图类型。 */

/** 加载腾讯地图 SDK（不带 key）。 */
function loadSdk(): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(false), 8000);
    const done = (ok: boolean) => { window.clearTimeout(timer); resolve(ok); };
    if (window.TMap) {
      done(true);
      return;
    }
    // 必须在 SDK 引入前配置代理地址。
    // 平台网关要求请求携带 sharecode，而腾讯 SDK 只会把子路径追加到 serviceHost 后面，
    // 所以把分享码放进路径段（服务端 /_TMapService/s/<code> 有对应路由）。
    const code = shareCode();
    window._TMapSecurityConfig = { serviceHost: `${API_BASE}${code ? `/_TMapService/s/${code}` : '/_TMapService'}` };

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${SDK_URL}"]`,
    );
    if (existing) {
      existing.addEventListener('load', () => done(Boolean(window.TMap)));
      existing.addEventListener('error', () => done(false));
      return;
    }

    const script = document.createElement('script');
    script.src = SDK_URL;
    script.async = true;
    script.onload = () => done(Boolean(window.TMap));
    script.onerror = () => done(false);
    document.head.appendChild(script);
  });
}

/** 渲染器随构建产物本地打包、按需加载：不依赖外部 CDN，也不进入首屏包。 */
function loadMapLibre(): Promise<boolean> {
  if (window.maplibregl) return Promise.resolve(true);
  return import('maplibre-gl')
    .then((mod) => {
      window.maplibregl = mod.default;
      return Boolean(window.maplibregl);
    })
    .catch(() => false);
}

/** 原创像素风格的地图标记图标（内联 data URI，不引用任何外部演示图片）。 */
function pinDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="34" viewBox="0 0 26 34">
<rect x="8" y="2" width="10" height="3" fill="#241a35"/>
<rect x="5" y="5" width="16" height="3" fill="#241a35"/>
<rect x="3" y="8" width="20" height="12" fill="#241a35"/>
<rect x="5" y="20" width="16" height="3" fill="#241a35"/>
<rect x="8" y="23" width="10" height="3" fill="#241a35"/>
<rect x="11" y="26" width="4" height="5" fill="#241a35"/>
<rect x="6" y="9" width="14" height="9" fill="#ff6b6b"/>
<rect x="9" y="12" width="3" height="3" fill="#fff8ec"/>
<rect x="14" y="12" width="3" height="3" fill="#fff8ec"/>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** 开放数据叠加层的原创像素圆点标记。 */
function osmDotDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14">
<rect x="5" y="1" width="4" height="2" fill="#241a35"/>
<rect x="3" y="3" width="8" height="2" fill="#241a35"/>
<rect x="1" y="5" width="12" height="4" fill="#241a35"/>
<rect x="3" y="9" width="8" height="2" fill="#241a35"/>
<rect x="5" y="11" width="4" height="2" fill="#241a35"/>
<rect x="5" y="5" width="4" height="4" fill="#ffd166"/>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** 在线底图不可用时的离线像素地图：可点选办事点，不依赖任何外部瓦片。 */
function PixelMapFallback({
  markers,
  onSelect,
  note,
  onRetry,
}: {
  markers: MapMarker[];
  onSelect?: (id: string) => void;
  note: string;
  onRetry: () => void;
}) {
  const { L } = useLang();
  return (
    <div className="pixel-map-fallback" role="region" aria-label={L('离线像素地图')}>
      <svg className="pixel-map-fallback__art" viewBox="0 0 640 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="640" height="260" fill="#bfe3f2" />
        <rect y="168" width="640" height="92" fill="#7fbf8a" />
        <path d="M0 190 H640 M0 224 H640" stroke="#5a9f6b" strokeWidth="6" />
        <rect x="40" y="30" width="88" height="58" fill="#f3c98b" stroke="#2a2235" strokeWidth="3" />
        <rect x="48" y="38" width="72" height="10" fill="#ffdf9a" />
        <rect x="168" y="18" width="130" height="82" fill="#d9a3c7" stroke="#2a2235" strokeWidth="3" />
        <rect x="180" y="30" width="106" height="12" fill="#ffd1e8" />
        <rect x="336" y="42" width="96" height="66" fill="#9fc4e8" stroke="#2a2235" strokeWidth="3" />
        <rect x="470" y="24" width="120" height="84" fill="#f3c98b" stroke="#2a2235" strokeWidth="3" />
        <rect x="0" y="148" width="640" height="12" fill="#e8d6a8" stroke="#2a2235" strokeWidth="2" />
        <rect x="110" y="0" width="12" height="148" fill="#e8d6a8" stroke="#2a2235" strokeWidth="2" />
        <rect x="320" y="0" width="12" height="148" fill="#e8d6a8" stroke="#2a2235" strokeWidth="2" />
        <rect x="450" y="0" width="12" height="148" fill="#e8d6a8" stroke="#2a2235" strokeWidth="2" />
        <text x="14" y="20" fill="#2a2235" fontSize="14">VICTORIA HARBOUR</text>
      </svg>
      <div className="pixel-map-fallback__body">
        <strong>🗺️ {L('离线像素地图')}</strong>
        <p className="muted">{note || L('地图暂时不可用。地址、办公时间与官方链接仍然完整可用。')}</p>
        <div className="pixel-map-fallback__pins">
          {markers.map((m, i) => (
            <button key={m.id} type="button" className="pixel-map-fallback__pin" data-sfx="click"
              onClick={() => onSelect?.(m.id)} title={m.address}>
              📍 {i + 1}. {m.name}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn--sm btn--ghost" onClick={onRetry} data-sfx="click">🔄 {L('重试在线地图')}</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 底图 A：腾讯位置服务（合规底图）—— 当前版本暂停启用，仅保留实现以便日后恢复。
// 说明：这里显式引用一次空白计算，避免未使用告警，同时不改变运行行为。
// ---------------------------------------------------------------------------
export function TMapCanvas({
  markers,
  center,
  zoom,
  onSelect,
  osmFeatures,
  showOsm,
  height,
  onMapReady,
}: {
  markers: MapMarker[];
  center: [number, number];
  zoom: number;
  onSelect?: (id: string) => void;
  osmFeatures: GeoJsonFeature[];
  showOsm: boolean;
  height: string;
  /** 地图实例就绪回调（供上层按当前视野重取开放数据） */
  onMapReady?: (map: unknown) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const lineOverlayRef = useRef<any>(null);
  const dotOverlayRef = useRef<any>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let disposed = false;
    loadSdk().then((ok) => {
      if (disposed) return;
      if (!ok || !window.TMap) {
        setStatus('failed');
        setErrorMsg('地图 SDK 加载失败，已切换为列表模式。');
        return;
      }
      if (!containerRef.current) return;
      try {
        const TMap = window.TMap;
        const map = new TMap.Map(containerRef.current, {
          center: new TMap.LatLng(center[0], center[1]),
          zoom,
          pitch: 0,
          rotation: 0,
        });
        mapRef.current = map;

        const styles = {
          default: new TMap.MarkerStyle({
            width: 26,
            height: 34,
            anchor: { x: 13, y: 34 },
            src: pinDataUrl(),
          }),
        };
        const geometries = markers.map((m) => ({
          id: m.id,
          styleId: 'default',
          position: new TMap.LatLng(m.lat, m.lng),
          properties: { title: m.name },
        }));
        if (geometries.length > 0) {
          new TMap.MultiMarker({ map, styles, geometries });
        }

        map.on('click', (evt: any) => {
          const target = evt?.latLng;
          if (!target || !onSelect) return;
          let best: { id: string; dist: number } | null = null;
          for (const m of markers) {
            const d = (m.lat - target.lat) ** 2 + (m.lng - target.lng) ** 2;
            if (!best || d < best.dist) best = { id: m.id, dist: d };
          }
          if (best && best.dist < 0.002) onSelect(best.id);
        });

        setStatus('ready');
        onMapReady?.(map);
      } catch (err) {
        setStatus('failed');
        setErrorMsg(`地图初始化失败：${(err as Error).message}。已切换为列表模式。`);
      }
    });
    return () => {
      disposed = true;
      try {
        lineOverlayRef.current?.remove?.();
        dotOverlayRef.current?.remove?.();
        mapRef.current?.destroy?.();
      } catch {
        /* noop */
      }
    };
  }, []);

  // OSM 叠加层
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !window.TMap || status !== 'ready') return;
    const TMap = window.TMap;

    lineOverlayRef.current?.remove?.();
    dotOverlayRef.current?.remove?.();
    lineOverlayRef.current = null;
    dotOverlayRef.current = null;
    if (!showOsm || osmFeatures.length === 0) return;

    const lines: { id: string; path: any[] }[] = [];
    const points: { id: string; position: any }[] = [];
    const named = new Set<string>();

    osmFeatures.forEach((f, i) => {
      const props = f.properties ?? {};
      const name = props['name'] ?? props['name:zh'] ?? '';
      if (f.geometry.type === 'LineString') {
        const coords = f.geometry.coordinates as number[][];
        if (coords.length < 2) return;
        lines.push({
          id: `l${i}`,
          path: coords.map((c) => new TMap.LatLng(c[1]!, c[0]!)),
        });
      } else if (f.geometry.type === 'Point' && name && !named.has(name)) {
        named.add(name);
        const c = f.geometry.coordinates as number[];
        points.push({ id: `p${i}`, position: new TMap.LatLng(c[1]!, c[0]!) });
      }
    });

    if (lines.length > 0) {
      lineOverlayRef.current = new TMap.MultiPolyline({
        map,
        styles: {
          default: new TMap.PolylineStyle({
            color: '#ff9f45',
            width: 3,
            borderWidth: 1,
            borderColor: '#241a35',
            lineCap: 'round',
            showArrow: false,
          }),
        },
        geometries: lines.map((l) => ({ id: l.id, styleId: 'default', paths: l.path })),
      });
    }

    // 官方底图自带 POI，叠加黄点会与底图重复且干扰阅读，因此不再渲染点位层。
    if (false && points.length > 0) {
      dotOverlayRef.current = new TMap.MultiMarker({
        map,
        styles: {
          default: new TMap.MarkerStyle({
            width: 14,
            height: 14,
            anchor: { x: 7, y: 7 },
            src: osmDotDataUrl(),
          }),
        },
        geometries: points.map((p) => ({
          id: p.id,
          styleId: 'default',
          position: p.position,
        })),
      });
    }
  }, [osmFeatures, showOsm, status]);

  // 容器必须始终挂载：SDK 初始化时需要真实的 DOM 节点，
  // 若容器受 status 控制会形成「等就绪 → 才渲染容器 → 但初始化又需要容器」的死锁。
  return (
    <div style={{ position: 'relative' }}>
      <div ref={containerRef} className={height} />
      {status !== 'ready' ? (
        <div
          className="map-fallback"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <div>
            <strong>
              🗺️ 合规底图{status === 'loading' ? '加载中…' : '未启用'}
            </strong>
            <br />
            {status === 'failed' ? errorMsg : '正在加载地图资源…'}
            <br />
            <span className="muted">
              腾讯位置服务密钥仅存在于服务端；未配置 TMAP_KEY 时自动进入列表模式。
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 底图 B：香港地政总署官方矢量地图（MapLibre GL 渲染官方 PBF 瓦片）
// ---------------------------------------------------------------------------
function LandsdCanvas({
  markers,
  center,
  zoom,
  onSelect,
  osmFeatures,
  showOsm,
  height,
  onMapReady,
}: {
  markers: MapMarker[];
  center: [number, number];
  zoom: number;
  onSelect?: (id: string) => void;
  osmFeatures: GeoJsonFeature[];
  showOsm: boolean;
  height: string;
  /** 地图实例就绪回调（供上层按当前视野重取开放数据） */
  onMapReady?: (map: unknown) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [mapReady, setMapReady] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const { L } = useLang();
  // 语言切换会改变 L 的引用。若把它放进地图初始化依赖，切换语言会销毁并重建地图；
  // 此时 OSM 叠加层 effect 仍持有旧的 mapReady=true，对新地图 addSource 就会抛
  // 「Style is not done loading.」。因此用 ref 读取最新文案，初始化只由 attempt 驱动。
  const LRef = useRef(L);
  LRef.current = L;
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let disposed = false;
    let readyTimer = 0;
    setMapReady(false);
    setStatus('loading');
    setErrorMsg('');
    loadMapLibre().then(async (ok) => {
      if (disposed) return;
      if (!ok || !window.maplibregl) {
        setStatus('failed');
        setErrorMsg(LRef.current('本地地图渲染器未能初始化，已切换到离线像素地图。'));
        return;
      }
      if (!containerRef.current) return;
      try {
        const maplibregl = window.maplibregl;
        // 样式由前端取回并补成绝对地址后再交给 MapLibre：
        // 后端只知道反代后的 Host（可能是 127.0.0.1），由浏览器补全最可靠。
        const style = await fetchLandsdStyle();
        if (disposed || !containerRef.current) return;
        const map = new maplibregl.Map({
          container: containerRef.current,
          style,
          center: [center[1], center[0]],
          zoom,
          attributionControl: { compact: false },
        });
        mapRef.current = map;

        // 官方样式 200KB / 815 图层 + 矢量瓦片，弱网下 load 事件可能迟到。
        // 只在「仍未 ready」且样式请求确实失败时才降级；瓦片零星失败不应整图降级。
        let mapLoaded = false;
        readyTimer = window.setTimeout(() => {
          if (!disposed && !mapLoaded) setStatus('failed');
        }, 25_000);
        map.on('load', () => {
          if (disposed) return;
          mapLoaded = true;
          window.clearTimeout(readyTimer);

          // 官方办事点标记
          for (const m of markers) {
            const el = document.createElement('img');
            el.src = pinDataUrl();
            el.width = 26;
            el.height = 34;
            el.alt = m.name;
            el.style.cursor = 'pointer';
            el.addEventListener('click', () => onSelect?.(m.id));
            new maplibregl.Marker({ element: el, anchor: 'bottom' })
              .setLngLat([m.lng, m.lat])
              .setPopup(
                new maplibregl.Popup({ offset: 20 }).setHTML(
                  `<strong>${escapeHtml(m.name)}</strong><br/>${escapeHtml(m.address)}`,
                ),
              )
              .addTo(map);
          }

          setStatus('ready');
          setMapReady(true);
          onMapReady?.(map);
        });

        map.on('error', (e: any) => {
          if (disposed) return;
          // 单个瓦片 / 字形失败是常见抖动，保留已渲染内容即可，
          // 不弹「加载异常」横幅——那会让用户误以为整张地图不可用。
          // 只有初始化阶段（尚未 ready）的错误才作为降级原因。
          if (!mapLoaded) {
            setErrorMsg(`${LRef.current('官方地图加载异常')}：${e?.error?.message ?? '未知错误'}`);
          }
        });
      } catch (err) {
        setStatus('failed');
        setErrorMsg(`${LRef.current('地图初始化失败，已切换到离线像素地图。')} ${(err as Error).message}`);
      }
    });
    return () => {
      disposed = true;
      window.clearTimeout(readyTimer);
      try {
        mapRef.current?.remove?.();
      } catch {
        /* noop */
      }
    };
  }, [attempt]);

  /**
   * OSM 叠加层。
   * 开放数据通常比地图样式**晚**返回（要走上游代理 + 解析），
   * 因此叠加层必须独立成一个 effect：mapReady / osmFeatures / showOsm 任一变化都重绘，
   * 否则只会渲染成空图层。
   */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    // 样式重载期间 addSource 会抛「Style is not done loading.」，
    // 此时跳过本轮；load 事件会重新置位 mapReady 再触发一次。
    if (typeof map.isStyleLoaded === 'function' && !map.isStyleLoaded()) return;

    // 先清掉上一轮的图层与数据源。
    // 注意：osm-lines-casing 也引用 osm-lines 数据源，漏删会导致
    // removeSource 失败 → 下次 addSource 抛「Source already exists」。
    for (const layer of map.getStyle()?.layers ?? []) {
      if (!layer.id.startsWith('osm-')) continue;
      try {
        map.removeLayer(layer.id);
      } catch {
        /* noop */
      }
    }
    for (const id of ['osm-lines', 'osm-points']) {
      try {
        if (map.getSource(id)) map.removeSource(id);
      } catch {
        /* noop */
      }
    }

    if (!showOsm || osmFeatures.length === 0) return;

    const lines = osmFeatures.filter((f) => f.geometry.type === 'LineString');
    const points = osmFeatures.filter(
      (f) =>
        f.geometry.type === 'Point' &&
        Boolean(f.properties?.['name'] ?? f.properties?.['name:zh']),
    );

    if (lines.length > 0) {
      map.addSource('osm-lines', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: lines,
        } as any,
      });
      // 深色描边 + 橙色主线的像素描边风
      map.addLayer({
        id: 'osm-lines-casing',
        type: 'line',
        source: 'osm-lines',
        paint: {
          'line-color': '#241a35',
          'line-width': 5,
          'line-opacity': 0.55,
        },
      });
      map.addLayer({
        id: 'osm-lines-layer',
        type: 'line',
        source: 'osm-lines',
        paint: {
          'line-color': '#ff9f45',
          'line-width': 2.4,
          'line-opacity': 0.95,
        },
      });
    }

    if (points.length > 0) {
      map.addSource('osm-points', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: points,
        } as any,
      });
      // 官方底图自带 POI 标注，再叠黄点会重复且遮挡阅读，故不渲染点位图层。
      // 数据源 osm-points 保留，后续「点位开关」可直接复用。
    }
  }, [osmFeatures, showOsm, mapReady]);

  // 注意：容器必须**始终**挂载。
  // MapLibre 需要在容器存在时才能创建实例，若容器受 status 控制，
  // 就会形成「等 load 事件 → 才渲染容器 → 但 load 事件又需要容器」的死锁。
  return (
    <div style={{ position: 'relative' }}>
      <div ref={containerRef} className={height} />
      {status !== 'ready' ? (
        <div className="map-fallback" style={{ position: 'absolute', inset: 0 }}>
          <PixelMapFallback
            markers={markers}
            onSelect={onSelect}
            note={status === 'failed' ? errorMsg : L('正在加载官方矢量瓦片…')}
            onRetry={() => { setStatus('loading'); setErrorMsg(''); setAttempt((a) => a + 1); }}
          />
        </div>
      ) : null}
      {errorMsg && status === 'ready' ? (
        <div className="notice notice--warn" style={{ marginTop: 8 }}>
          {errorMsg}
        </div>
      ) : null}
    </div>
  );
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}

// ---------------------------------------------------------------------------
// 组件主体
// ---------------------------------------------------------------------------
export function MapPanel({
  markers,
  center,
  zoom = 11,
  height = 'map-canvas',
  onSelect,
}: {
  markers: MapMarker[];
  center: [number, number];
  zoom?: number;
  height?: string;
  onSelect?: (id: string) => void;
  /** 后端是否已配置 TMAP_KEY。未配置时不加载 SDK，直接进入列表模式。 */
  enabled?: boolean;
}) {
  const { L } = useLang();
  // 未配置 TMAP_KEY 时腾讯底图不可用，直接默认切到香港地政总署官方地图
  const [sources, setSources] = useState<MapSourceInfo[]>([]);
  const [showOsm, setShowOsm] = useState(true);
  const [osmFeatures, setOsmFeatures] = useState<GeoJsonFeature[]>([]);
  const [layerNote, setLayerNote] = useState('');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<{ title: string; lat: number; lng: number }[]>([]);
  const [searchNote, setSearchNote] = useState('');
  const [govOpen, setGovOpen] = useState(false);
  const [govItems, setGovItems] = useState<
    { id: string; name: string; organization: string; url?: string }[]
  >([]);
  /** 当前底图的地图实例（用于按视野重新取开放矢量数据） */
  const mapInstanceRef = useRef<any>(null);

  // ---------- 数据源清单 ----------
  useEffect(() => {
    void fetchMapSources()
      .then((r) => setSources(r.sources))
      .catch(() => setSources([]));
  }, []);

  // ---------- OSM 矢量叠加数据（上层统一取，两个底图共享）----------
  /**
   * 取开放矢量要素。
   * 上游 OSM API 0.6 有 50000 节点硬上限，香港市区极易触发；
   * 这里默认取 0.018° 的小范围（后端仍有自动收缩兜底），保证可返回。
   * 用户也可以按当前视野重新取数（视野越大，后端收缩得越狠）。
   */
  const loadOsm = useCallback(
    async (bbox?: [number, number, number, number]) => {
      const [cl, cg] = center;
      const box: [number, number, number, number] = bbox ?? [
        cg - 0.009,
        cl - 0.009,
        cg + 0.009,
        cl + 0.009,
      ];
      try {
        setLayerNote('正在读取 OpenStreetMap 开放矢量数据…');
        const data = await fetchOsmVector(box);
        setOsmFeatures(data.features);
        const actual = data.bbox
          ? ` · 覆盖 ${((data.bbox[2] - data.bbox[0]) * 111).toFixed(1)}km 见方`
          : '';
        setLayerNote(
          `OSM 叠加：${data.features.length} 个要素${actual} · ${data.license}` +
            (data.degraded ? ' · 已使用内置快照（实时上游暂不可用）' : ''),
        );
      } catch (err) {
        setOsmFeatures([]);
        setLayerNote(`开放矢量数据暂不可用：${(err as Error).message}`);
      }
    },
    [center],
  );

  useEffect(() => {
    if (showOsm) void loadOsm();
  }, [showOsm, loadOsm]);

  /** 按当前地图视野重新取开放矢量数据 */
  const reloadOsmForViewport = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map?.getBounds) {
      void loadOsm();
      return;
    }
    const b = map.getBounds();
    const bbox: [number, number, number, number] = [
      b.getWest(),
      b.getSouth(),
      b.getEast(),
      b.getNorth(),
    ];
    void loadOsm(bbox);
  }, [loadOsm]);

  // ---------- 地名检索 ----------
  const runSearch = useCallback(async () => {
    const q = query.trim();
    if (q.length < 2) return;
    setSearching(true);
    setSearchNote('');
    try {
      const data = await geocodeOsm(q, 8);
      const items = data.features
        .map((f) => {
          const c = f.geometry.coordinates as number[];
          return {
            title: (f.properties?.['name'] ?? f.properties?.['display_name'] ?? '未命名地点').slice(
              0,
              60,
            ),
            lat: c[1]!,
            lng: c[0]!,
          };
        })
        .filter((x) => Number.isFinite(x.lat) && Number.isFinite(x.lng));
      setResults(items);
      setSearchNote(
        items.length ? `找到 ${items.length} 个结果 · ${data.license}` : '没有找到匹配的地点。',
      );
    } catch (err) {
      setResults([]);
      setSearchNote(`检索失败：${(err as Error).message}`);
    } finally {
      setSearching(false);
    }
  }, [query]);

  // ---------- 香港官方开放数据 ----------
  const loadGov = useCallback(async () => {
    try {
      setLayerNote('正在读取香港政府开放数据目录…');
      const data = await fetchGovDatasets('map', 6);
      setGovItems(
        data.datasets.map((d) => ({
          id: d.id,
          name: d.name,
          organization: d.organization,
          url: d.resources.find((r) => r.url)?.url,
        })),
      );
      setGovOpen(true);
      setLayerNote(`香港政府开放数据：${data.datasets.length} 个数据集 · ${data.license}`);
    } catch (err) {
      setLayerNote(`官方开放数据暂不可用：${(err as Error).message}`);
    }
  }, []);

  return (
    <div className="map-panel">
      {/* 底图：只保留香港地政总署官方地图（腾讯位置服务模块暂时下线） */}
      <div className="map-basemap-tabs" role="tablist" aria-label={L('底图')}>
 <span
   role="tab"
          aria-selected
          className="digest-tab is-active"
          style={{ cursor: 'default' }}
        >
   🏛 {L('香港官方地图 · 地政总署')}
 </span>
        <span className="map-layers__note">
   {L('底图由香港地政总署提供；点位为本站标记，仅作导航参考。')}
        </span>
      </div>

        <LandsdCanvas
   markers={markers}
   center={center}
   zoom={zoom}
          onSelect={onSelect}
   osmFeatures={osmFeatures}
   showOsm={showOsm}
   height={height}
   onMapReady={(m) => {
     mapInstanceRef.current = m;
          }}
        />

      {/* 图层控制条 */}
      <div className="map-layers">
        <div className="map-layers__row">
          <span className="map-layers__label">{L('图层')}</span>
          <button
            type="button"
            className={`map-chip ${showOsm ? 'is-on' : ''}`}
            onClick={() => setShowOsm((v) => !v)}
            aria-pressed={showOsm}
          >
            🧩 {L('OSM 矢量叠加')}{osmFeatures.length > 0 ? ` · ${osmFeatures.length}` : ''}
          </button>
          <button
            type="button"
            className="map-chip"
            onClick={reloadOsmForViewport}
            title={L('按当前地图视野重新读取 OpenStreetMap 开放矢量数据')}
          >
            🔄 {L('按当前视野重取')}
          </button>
          <button
            type="button"
            className={`map-chip ${govOpen ? 'is-on' : ''}`}
            onClick={() => {
              if (govOpen) {
                setGovOpen(false);
                return;
              }
              void loadGov();
            }}
            aria-pressed={govOpen}
          >
            🏛 {L('香港政府开放数据')}
          </button>
          <span className="map-layers__note">
            {L('叠加数据经后端代理：OpenStreetMap（ODbL）与香港政府数据一站通（含地政总署测绘处）')}
          </span>
        </div>

        <div className="map-layers__row">
          <input
            className="field"
            style={{ maxWidth: 260 }}
            placeholder={L('在开放地图上检索地点（如：九龙 图书馆）')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void runSearch();
            }}
            aria-label={L('检索地点')}
          />
          <button
            type="button"
            className="btn btn--sm"
            onClick={() => void runSearch()}
            disabled={searching}
          >
            {searching ? L('检索中…') : L('检索')}
          </button>
        </div>

        {searchNote ? <div className="map-layers__note">{L(searchNote)}</div> : null}

        {results.length > 0 ? (
          <ul className="map-results">
            {results.map((r, i) => (
              <li key={`${r.title}-${i}`}>
                <span className="map-results__item">📍 {L(r.title)}</span>
              </li>
            ))}
          </ul>
        ) : null}

        {govOpen && govItems.length > 0 ? (
          <ul className="map-results">
            {govItems.map((d) => (
              <li key={d.id}>
                {d.url ? (
                  <a href={d.url} target="_blank" rel="noopener noreferrer nofollow">
                    🏛 {L(d.name)} — {L(d.organization)} ↗
                  </a>
                ) : (
                  <span>
                    🏛 {L(d.name)} — {L(d.organization)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : null}

        {layerNote ? <div className="map-layers__note">{L(layerNote)}</div> : null}
      </div>

      {/* 来源与更新时间 */}
      {sources.length > 0 ? (
        <div className="map-sources">
          {sources.map((s) => (
            <div key={s.id} className="map-source">
              <strong>{L(s.name)}</strong>
              <span className="muted">
                {L(s.role)} · {L(s.license)} · {L('更新')} {s.updatedAt}
              </span>
              <span className="muted">{L(s.note)}</span>
            </div>
          ))}
          <div className="muted" style={{ fontSize: 10 }}>
            {L('地政总署官方地图版权归香港特区政府所有，官方样式自带归因声明； 所有地点与办理要求以香港入境事务处及相关机构最新公告为准。')}
          </div>
        </div>
      ) : null}
    </div>
  );
}
