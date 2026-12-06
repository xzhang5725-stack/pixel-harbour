/**
 * 开放地图数据层：/api/hkmap/*
 *
 * 合规设计（重要）：
 *   - **底图渲染**使用腾讯位置服务 GL JS（境内合规白名单服务），密钥仅存于后端。
 *   - **数据叠加层**通过本后端代理读取开放数据：
 *       ① OpenStreetMap 官方 API 0.6 / Nominatim（ODbL 1.0 许可）
 *       ② 香港政府「数据一站通」data.gov.hk 开放数据目录（CKAN API）
 *          —— 其中包含香港地政总署测绘处发布的官方地图数据集
 *   - 本服务**不代理、不渲染任何境外地图瓦片**，仅返回矢量要素数据，
 *     由前端叠加在合规底图之上。所有请求均在前端与后端之间，不在前端暴露凭据。
 *
 * 特性：TTL 缓存 + 按 IP 令牌桶限流 + 逐层降级（任一上游失败不影响其他图层）。
 */
import { Router, type Request, type Response as ExpressResponse } from 'express';
import { gzipSync } from 'node:zlib';
import { config } from '../config.js';
import { TtlCache } from '../lib/cache.js';
import { TokenBucketLimiter, clientIp } from '../lib/ratelimit.js';
import { shareCodeOf, shareQuery } from '../lib/share.js';
import { snapshotSlice } from '../lib/osmSnapshot.js';

export const hkmapRouter = Router();

const cache = new TtlCache<unknown>(config.mapDataCacheTtlMs);
const limiter = new TokenBucketLimiter(
  config.mapDataRateCapacity,
  config.mapDataRateRefillPerMin,
);

/** 统一的上游请求头（部分开放 API 要求可识别的 UA）。 */
const UPSTREAM_HEADERS = {
  'User-Agent': 'PixelHarbour/1.0 (+https://pixel-harbour.app.workbuddy.host; open-data proxy)',
  Accept: 'application/json, application/xml, text/xml, */*',
};

/** 数据源清单：供前端展示来源、许可与更新时间。 */
const SOURCES = [
  {
    id: 'basemap',
    name: '腾讯位置服务（底图）',
    role: '底图渲染',
    license: '腾讯位置服务开发者协议',
    source: '腾讯位置服务 JS API GL',
    updatedAt: '2026-12-04',
    note: '境内合规地图服务；密钥仅存在于服务端，前端脚本不带 key。',
  },
  {
    id: 'osm',
    name: 'OpenStreetMap（叠加矢量数据）',
    role: '矢量要素叠加',
    license: 'ODbL 1.0 — © OpenStreetMap contributors',
    source: 'api.openstreetmap.org/api/0.6/map · nominatim.openstreetmap.org',
    updatedAt: '2026-12-04',
    note: '仅通过后端读取矢量要素并叠加在合规底图上，不直接使用境外瓦片渲染底图。',
  },
  {
    id: 'hkgov',
    name: '香港政府数据一站通 · 地政总署测绘处',
    role: '官方开放数据集',
    license: '香港政府开放数据使用条款',
    source: 'data.gov.hk CKAN API（含地政总署测绘处发布的数据集）',
    updatedAt: '2026-12-04',
    note: '官方地图与地理空间数据；所有地点与办理要求以官方最新公告为准。',
  },
] as const;

/** 返回数据源清单。 */
hkmapRouter.get('/hkmap/sources', (_req: Request, res: ExpressResponse) => {
  res.json({ sources: SOURCES, fetchedAt: new Date().toISOString() });
});

/** 通用限流闸门。 */
function gate(req: Request, res: ExpressResponse): boolean {
  const ip = clientIp(req as never);
  const g = limiter.consume(ip);
  res.setHeader('X-RateLimit-Remaining', String(g.remaining));
  if (!g.allowed) {
    res.setHeader('Retry-After', String(g.retryAfterSec));
    res.status(429).json({
      error: 'rate_limited',
      message: `地图数据请求过于频繁，请 ${g.retryAfterSec} 秒后再试。`,
      retryAfterSec: g.retryAfterSec,
    });
    return false;
  }
  return true;
}

/** 带超时的上游请求。 */
async function fetchUpstream(url: string, accept?: string, timeoutMs = 12_000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      headers: accept ? { ...UPSTREAM_HEADERS, Accept: accept } : UPSTREAM_HEADERS,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// ① OpenStreetMap · Nominatim 地名/POI 搜索（返回标准 GeoJSON）
// ---------------------------------------------------------------------------
hkmapRouter.get('/hkmap/geocode', async (req: Request, res: ExpressResponse) => {
  if (!gate(req, res)) return;

  const q = String(req.query.q ?? '').trim();
  if (q.length < 2 || q.length > 120) {
    res.status(400).json({ error: 'query_invalid', message: '关键词长度需在 2~120 之间。' });
    return;
  }
  const limit = Math.min(Math.max(Number(req.query.limit ?? 8) || 8, 1), 20);

  const cacheKey = `geo:${q}:${limit}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    res.json(cached);
    return;
  }

  const url = new URL(config.nominatimBase);
  url.searchParams.set('q', q);
  url.searchParams.set('format', 'geojson');
  url.searchParams.set('limit', String(limit));
  url.searchParams.set('addressdetails', '1');
  // 限定中国范围（OSM 中香港的 country_code 为 cn），viewbox 仅用于把香港结果排前
  url.searchParams.set('countrycodes', 'cn');
  url.searchParams.set('viewbox', '113.83,22.68,114.44,22.55');
  url.searchParams.set('bounded', '0');
  url.searchParams.set('accept-language', 'zh-HK');

  try {
    const upstream = await fetchUpstream(url.toString(), 'application/json');
    if (!upstream.ok) throw new Error(`upstream ${upstream.status}`);
    const body = (await upstream.json()) as {
      features?: { geometry?: { coordinates?: number[] }; properties?: Record<string, string> }[];
      licence?: string;
    };

    // 只保留香港范围内的要素（经纬度粗过滤），排除内地同名地点
    const features = (body.features ?? []).filter((f) => {
      const c = f.geometry?.coordinates;
      if (!Array.isArray(c) || c.length < 2) return false;
      const [lon, lat] = c;
      return lon >= 113.83 && lon <= 114.44 && lat >= 22.15 && lat <= 22.56;
    });

    const payload = {
      source: 'osm',
      sourceName: 'OpenStreetMap',
      license: body.licence ?? 'ODbL 1.0 — © OpenStreetMap contributors',
      query: q,
      features,
      fetchedAt: new Date().toISOString(),
    };
    cache.set(cacheKey, payload);
    res.setHeader('X-Cache', 'MISS');
    res.json(payload);
  } catch (err) {
    res.status(502).json({
      error: 'osm_geocode_failed',
      message: '开放地图地名检索暂时不可用，底图与官方资料不受影响。',
      detail: (err as Error).message,
    });
  }
});

// ---------------------------------------------------------------------------
// ② OpenStreetMap · 矢量要素（bbox 范围内的路网与 POI）
// ---------------------------------------------------------------------------
hkmapRouter.get('/hkmap/osm', async (req: Request, res: ExpressResponse) => {
  if (!gate(req, res)) return;

  const raw = String(req.query.bbox ?? '').trim();
  const parts = raw.split(',').map((n) => Number(n.trim()));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    res.status(400).json({ error: 'bbox_invalid', message: 'bbox 需为 minLon,minLat,maxLon,maxLat。' });
    return;
  }
  const [minLon, minLat, maxLon, maxLat] = parts as [number, number, number, number];
  if (
    minLon < 113.8 || maxLon > 114.5 ||
    minLat < 22.1 || maxLat > 22.6 ||
    maxLon <= minLon || maxLat <= minLat
  ) {
    res.status(400).json({ error: 'bbox_out_of_range', message: '仅支持香港范围内的矩形范围。' });
    return;
  }
  // 限制单次范围：先钳制到 0.05° 以内再请求，避免首包过大拖垮上游
  const CENTER_LON = (minLon + maxLon) / 2;
  const CENTER_LAT = (minLat + maxLat) / 2;
  const spanLon = Math.min(maxLon - minLon, 0.05);
  const spanLat = Math.min(maxLat - minLat, 0.05);
  const qMinLon = CENTER_LON - spanLon / 2;
  const qMinLat = CENTER_LAT - spanLat / 2;
  const qMaxLon = CENTER_LON + spanLon / 2;
  const qMaxLat = CENTER_LAT + spanLat / 2;

  const cacheKey = `osm:${qMinLon},${qMinLat},${qMaxLon},${qMaxLat}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    res.json(cached);
    return;
  }

  try {
    // 上游 API 0.6 对单次请求节点数有 50000 的硬上限，香港市区极易触发。
    // 这里采用「自动收缩重试」：命中 400 too many nodes 时以中心点等比收缩再试，
    // 最多 5 次，返回实际生效的范围，前端无需感知。
    const { xml, bbox } = await fetchOsmXmlWithShrink(qMinLon, qMinLat, qMaxLon, qMaxLat);
    const geojson = parseOsmXml(xml);
    const payload = {
      source: 'osm',
      sourceName: 'OpenStreetMap',
      license: 'ODbL 1.0 — © OpenStreetMap contributors',
      bbox,
      requestedBbox: [minLon, minLat, maxLon, maxLat],
      ...geojson,
      fetchedAt: new Date().toISOString(),
    };
    cache.set(cacheKey, payload);
    res.setHeader('X-Cache', 'MISS');
    res.json(payload);
  } catch (err) {
    // 实时抓取失败（沙箱出网受限 / 上游超时）时，退回内置快照，
    // 保证「开放数据叠加层」不会整层消失。快照同样是 ODbL 1.0 数据，署名不变。
    const fallback = snapshotSlice(qMinLon, qMinLat, qMaxLon, qMaxLat);
    if (fallback && fallback.features.length > 0) {
      const payload = {
        source: 'osm',
        sourceName: 'OpenStreetMap',
        license: fallback.license,
        bbox: [qMinLon, qMinLat, qMaxLon, qMaxLat],
        requestedBbox: [minLon, minLat, maxLon, maxLat],
        type: 'FeatureCollection',
        features: fallback.features,
        fetchedAt: fallback.fetchedAt,
        degraded: true,
        degradedReason: '实时上游暂不可用，已使用内置 OSM 快照。',
      };
      cache.set(cacheKey, payload);
      res.setHeader('X-Cache', 'SNAPSHOT');
      res.json(payload);
      return;
    }
    res.status(502).json({
      error: 'osm_vector_failed',
      message: '开放地图矢量数据暂时不可用，底图与官方资料不受影响。',
      detail: (err as Error).message,
    });
  }
});

/**
 * 请求 OSM API 0.6 矢量数据；遇到「节点数超限」自动收缩 bbox 后重试。
 * 返回实际生效的 bbox，供前端对齐图层范围。
 */
async function fetchOsmXmlWithShrink(
  minLon: number,
  minLat: number,
  maxLon: number,
  maxLat: number,
): Promise<{ xml: string; bbox: [number, number, number, number] }> {
  let a = minLon;
  let b = minLat;
  let c = maxLon;
  let d = maxLat;

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const url = new URL(`${config.osmApiBase}/map`);
    url.searchParams.set('bbox', `${a},${b},${c},${d}`);
    // 上游 12s：超过这个时长基本可以判定沙箱出网受限，
    // 再等下去只会拖慢页面，直接走快照兜底。
    const upstream = await fetchUpstream(url.toString(), 'application/xml', 12_000);

    if (upstream.ok) {
      const xml = await upstream.text();
      return { xml, bbox: [a, b, c, d] };
    }

    const detail = await upstream.text().catch(() => '');
    const tooManyNodes =
      upstream.status === 400 && /too many nodes/i.test(detail);

    if (!tooManyNodes || attempt === 5) {
      throw new Error(`upstream ${upstream.status}${detail ? `: ${detail.slice(0, 160)}` : ''}`);
    }

    // 以中心点等比收缩到原来的 35%
    const cLon = (a + c) / 2;
    const cLat = (b + d) / 2;
    const spanLon = (c - a) * 0.35;
    const spanLat = (d - b) * 0.35;
    a = cLon - spanLon;
    c = cLon + spanLon;
    b = cLat - spanLat;
    d = cLat + spanLat;
  }

  throw new Error('osm vector: shrink retries exhausted');
}

/**
 * 有信息量的标签白名单。
 * 上游 XML 动辄十几 MB、几万个节点，若全部转成 GeoJSON 会让响应体积失控。
 * 这里只保留对用户有意义的要素：命名地点、主要道路、建筑物与土地利用、绿地水体等。
 */
const MEANINGFUL_TAGS = new Set([
  'name', 'name:zh', 'name:en', 'name:zh-HK',
  'amenity', 'shop', 'tourism', 'leisure', 'office', 'craft', 'healthcare',
  'highway', 'railway', 'waterway', 'aerialway', 'harbour', 'ferry_terminal',
  'building', 'building:part', 'landuse', 'natural', 'place', 'historic',
  'man_made', 'public_transport', 'route', 'boundary', 'aeroway', 'attraction',
]);

/** 线/面类要素：至少要有一条上述标签才保留。 */
function hasMeaningfulTag(tags: Record<string, string>): boolean {
  for (const k of Object.keys(tags)) {
    if (MEANINGFUL_TAGS.has(k)) return true;
  }
  return false;
}

/** 点要素额外要求：有名称，或带 POI 类标签（amenity/shop/tourism/…）。 */
const POINT_TAGS = new Set([
  'amenity', 'shop', 'tourism', 'leisure', 'office', 'craft', 'healthcare',
  'public_transport', 'railway', 'place', 'historic', 'ferry_terminal', 'attraction',
]);

function isUsefulPoint(tags: Record<string, string>): boolean {
  if (tags['name']) return true;
  for (const k of Object.keys(tags)) {
    if (POINT_TAGS.has(k)) return true;
  }
  return false;
}

/** 单次响应的要素配额：线/面优先（提供路网骨架），同时保留一定点位配额。 */
const MAX_LINE_FEATURES = 600;
const MAX_POINT_FEATURES = 300;

/**
 * 轻量 OSM XML → GeoJSON 转换。
 * 只解析 node / way（含 tag），relation 忽略，避免引入额外依赖。
 * 仅保留有意义标签的要素，并限制坐标精度与要素总数，控制响应体积。
 */
function parseOsmXml(xml: string): {
  type: 'FeatureCollection';
  features: {
    type: 'Feature';
    geometry: { type: 'Point' | 'LineString'; coordinates: number[] | number[][] };
    properties: Record<string, string>;
  }[];
} {
  type F = {
    type: 'Feature';
    geometry: { type: 'Point' | 'LineString'; coordinates: number[] | number[][] };
    properties: Record<string, string>;
  };
  const points: F[] = [];
  const lines: F[] = [];

  const nodePos = new Map<number, [number, number]>();
  const nodeRe = /<node\b([^>]*)\/?>(?:([\s\S]*?)<\/node>)?/g;
  const tagRe = /<tag\b([^>]*)\/>/g;
  const attrRe = /(\w+)="([^"]*)"/g;

  /** 坐标保留 6 位小数（约 0.1 米精度），足够地图展示且显著压缩体积。 */
  const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

  const readAttrs = (raw: string): Record<string, string> => {
    const out: Record<string, string> = {};
    let m: RegExpExecArray | null;
    const re = new RegExp(attrRe.source, 'g');
    while ((m = re.exec(raw))) out[m[1]!] = m[2]!;
    return out;
  };

  const readTags = (inner: string): Record<string, string> => {
    const out: Record<string, string> = {};
    let m: RegExpExecArray | null;
    const re = new RegExp(tagRe.source, 'g');
    while ((m = re.exec(inner))) {
      const a = readAttrs(m[1]!);
      if (a.k !== undefined) out[a.k] = a.v ?? '';
    }
    return out;
  };

  let nm: RegExpExecArray | null;
  const nre = new RegExp(nodeRe.source, 'g');
  while ((nm = nre.exec(xml))) {
    const attrs = readAttrs(nm[1]!);
    const id = Number(attrs.id);
    const lat = Number(attrs.lat);
    const lon = Number(attrs.lon);
    if (!Number.isFinite(id) || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    nodePos.set(id, [lon, lat]);
    const tags = readTags(nm[2] ?? '');
    // 节点绝大多数只是路网几何，无标签的直接丢弃，避免海量无意义点位
    if (Object.keys(tags).length === 0) continue;
    if (!isUsefulPoint(tags)) continue;
    points.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [round6(lon), round6(lat)] },
      properties: { ...tags, '@id': String(id) },
    });
  }

  const wayRe = /<way\b([^>]*)\/?>(?:([\s\S]*?)<\/way>)?/g;
  let wm: RegExpExecArray | null;
  const wre = new RegExp(wayRe.source, 'g');
  while ((wm = wre.exec(xml))) {
    const inner = wm[2] ?? '';
    const tags = readTags(inner);
    if (!hasMeaningfulTag(tags)) continue;
    const ndRe = /<nd\b[^>]*ref="(\d+)"[^>]*\/?>/g;
    const coords: number[][] = [];
    let ndm: RegExpExecArray | null;
    const nre2 = new RegExp(ndRe.source, 'g');
    while ((ndm = nre2.exec(inner))) {
      const p = nodePos.get(Number(ndm[1]));
      if (p) coords.push([round6(p[0]), round6(p[1])]);
    }
    if (coords.length < 2) continue;
    lines.push({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: coords },
      properties: { ...tags, '@kind': 'way' },
    });
  }

  // 线/面优先（提供路网骨架），再补充点位；分别设配额，避免某一类把另一类挤掉
  const features = [
    ...lines.slice(0, MAX_LINE_FEATURES),
    ...points.slice(0, MAX_POINT_FEATURES),
  ];
  return { type: 'FeatureCollection', features };
}

// ---------------------------------------------------------------------------
// ④ 香港地政总署测绘处 · 官方矢量地图（Vector Map API）
//
//   官方资源（https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/vt/）：
//     basemap/WGS84/resources/styles/root.json   样式（MapLibre v8 兼容）
//     basemap/WGS84/tile/{z}/{x}/{y}.pbf         矢量瓦片
//     basemap/WGS84/resources/sprites/sprite(.json|.png)
//     basemap/WGS84/resources/fonts/{fontstack}/{range}.pbf
//
//   官方样式内的 sprite 指向已弃用域名 mapapi.geodata.gov.hk（2027-03-15 停用），
//   这里统一改写到本服务代理路径，顺带提供缓存与限流。
//
//   官方样式自带 attribution：「Map information from Lands Department」，
//   由 MapLibre 的 AttributionControl 自动渲染，无需额外拼接版权文案。
// ---------------------------------------------------------------------------
const LANDSD_BASE = 'https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/vt';
const LANDSD_STYLE_PATH = 'basemap/WGS84/resources/styles/root.json';

/** 代理地政总署资源（带缓存与限流）。 */
async function proxyLandsd(
  req: Request,
  res: ExpressResponse,
  upstreamPath: string,
  contentType: string,
): Promise<void> {
  if (!gate(req, res)) return;

  const cacheKey = `landsd:${upstreamPath}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    res.setHeader('Content-Type', contentType);
    res.send(cached);
    return;
  }

  const url = `${LANDSD_BASE}/${upstreamPath}`;
  try {
    const upstream = await fetchUpstream(url);
    if (!upstream.ok) throw new Error(`upstream ${upstream.status}`);
    const body = Buffer.from(await upstream.arrayBuffer());
    cache.set(cacheKey, body);
    res.setHeader('X-Cache', 'MISS');
    res.setHeader('Content-Type', contentType);
    res.send(body);
  } catch (err) {
    res.status(502).json({
      error: 'landsd_failed',
      message: '香港地政总署官方地图服务暂时不可用，底图与官方资料不受影响。',
      detail: (err as Error).message,
    });
  }
}

/**
 * 上游 TileJSON 地址（目录形式返回 TileJSON）。
 * 官方样式里的 source 指向 `basemap/WGS84/`（相对样式文件所在目录解析），
 * 其中的瓦片模板是 `{z}/{y}/{x}.pbf`。
 */
const LANDSD_TILEJSON_PATH = 'basemap/WGS84/';

/** 本站代理的瓦片模板（对外统一使用标准的 {z}/{x}/{y} 顺序）。 */
const LANDSD_TILE_TEMPLATE = '/api/hkmap/landsd/tiles/{z}/{x}/{y}.pbf';

/**
 * 说明：服务端**不再**推导站点绝对地址。
 *
 * 原因：反向代理 / 平台网关转发给沙箱时，Host 头常常是 127.0.0.1，
 * 用它拼出来的绝对地址在浏览器里根本访问不到（表现为地图瓦片「Failed to fetch」）。
 * 现在样式与 TileJSON 一律返回相对路径，由前端在浏览器侧用 location.origin 补成绝对地址，
 * 这样本地直连、反向代理、平台网关三种部署方式都能拿到正确的地址。
 */

/**
 * 样式：代理官方 root.json，并把 sprite / glyphs / 数据源改写到本服务代理路径。
 *
 * 这里**只返回相对路径**，不猜测站点绝对地址：
 *   · 反向代理 / 平台网关转发给沙箱时，Host 头常常是 127.0.0.1，
 *     用它拼出来的绝对地址在浏览器里根本访问不到；
 *   · 相对路径由前端在浏览器侧补成绝对地址（见 web/src/lib/api.ts 的 fetchLandsdStyle），
 *     这样不论部署在本地、反代还是平台网关上都能拿到正确的地址。
 */
hkmapRouter.get('/hkmap/landsd/style', async (req: Request, res: ExpressResponse) => {
  if (!gate(req, res)) return;

  // 平台网关校验每一个请求的 sharecode，样式里下发的地址也带上同一个分享码，
  // 这样即使浏览器没有携带网关下发的会话 Cookie 也能取到 sprite / 字形 / 瓦片。
  const share = shareQuery(req);

  const cacheKey = `landsd:style:json:${shareCodeOf(req)}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.send(cached);
    return;
  }

  try {
    const upstream = await fetchUpstream(`${LANDSD_BASE}/${LANDSD_STYLE_PATH}`, 'application/json');
    if (!upstream.ok) throw new Error(`upstream ${upstream.status}`);
    const style = (await upstream.json()) as Record<string, unknown>;

    // MapLibre 取 sprite 时会在「?」之前插入 .json / .png 后缀（见其内部 urlWithExtension），
    // 因此把 sharecode 放在查询串里是安全的。
    style['sprite'] = `/api/hkmap/landsd/sprite${share}`;
    style['glyphs'] = `/api/hkmap/landsd/fonts/{fontstack}/{range}.pbf${share}`;

    // 官方样式里的数据源用的是相对地址 "../../"（相对样式文件所在目录），
    // 直接用会解析到本站根目录 → 拿到 index.html → MapLibre JSON.parse 报错。
    //
    // 这里把官方 TileJSON 的内容**内联**进 source（tiles / maxzoom），
    // 而不是让它再走一次 TileJSON 间接层：
    //   · 间接层时 MapLibre 需要用 source.url 作为解析基准，
    //     而 source.url 是相对路径 → new URL(相对, 相对) 直接抛错；
    //   · 内联后由前端补成绝对地址，能正确落到本服务的瓦片代理。
    const sources = style['sources'] as Record<string, Record<string, unknown>> | undefined;
    if (sources) {
      let tileJson: Record<string, unknown> | null = null;
      for (const src of Object.values(sources)) {
        if (typeof src['url'] !== 'string') continue;
        try {
          if (!tileJson) {
            const tj = await fetchUpstream(
              `${LANDSD_BASE}/${LANDSD_TILEJSON_PATH}`,
              'application/json',
            );
            tileJson = (await tj.json()) as Record<string, unknown>;
          }
        } catch {
          tileJson = null;
        }
        src['tiles'] = [`${LANDSD_TILE_TEMPLATE}${share}`];
        if (tileJson && typeof tileJson['maxzoom'] === 'number') {
          src['maxzoom'] = tileJson['maxzoom'];
        }
        delete src['url'];
      }
    }

    const payload = JSON.stringify(style);
    cache.set(cacheKey, payload);
    res.setHeader('X-Cache', 'MISS');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.send(payload);
  } catch (err) {
    res.status(502).json({
      error: 'landsd_style_failed',
      message: '香港地政总署官方地图样式加载失败，已保持当前底图。',
      detail: (err as Error).message,
    });
  }
});

/**
 * TileJSON 代理。
 * 上游地址为 `basemap/WGS84/`（目录形式返回 TileJSON），
 * 其中的瓦片模板是 `{z}/{y}/{x}.pbf`，这里改写为本站标准的 `{z}/{x}/{y}` 顺序。
 *
 * 与样式接口一致，这里返回相对路径：反向代理下的 Host 头不可信，
 * 绝对地址交由前端在浏览器侧补全。
 */
hkmapRouter.get('/hkmap/landsd/tiles.json', async (req: Request, res: ExpressResponse) => {
  if (!gate(req, res)) return;

  const share = shareQuery(req);
  const cacheKey = `landsd:tilejson:${shareCodeOf(req)}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.send(cached);
    return;
  }

  try {
    const upstream = await fetchUpstream(`${LANDSD_BASE}/${LANDSD_TILEJSON_PATH}`, 'application/json');
    if (!upstream.ok) throw new Error(`upstream ${upstream.status}`);
    const tj = (await upstream.json()) as Record<string, unknown>;
    tj['tiles'] = [`${LANDSD_TILE_TEMPLATE}${share}`];
    tj['url'] = `/api/hkmap/landsd/tiles.json${share}`;
    const payload = JSON.stringify(tj);
    cache.set(cacheKey, payload);
    res.setHeader('X-Cache', 'MISS');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.send(payload);
  } catch (err) {
    res.status(502).json({
      error: 'landsd_tilejson_failed',
      message: '香港地政总署官方地图数据源加载失败，已保持当前底图。',
      detail: (err as Error).message,
    });
  }
});

/**
 * 矢量瓦片代理：`/tiles/:z/:x/:y` → 上游 `basemap/WGS84/tile/{z}/{y}/{x}.pbf`。
 * 上游返回 gzip 压缩的 PBF，这里解压后重新 gzip 并显式声明编码，
 * 避免代理层把压缩流重复解压导致 MapLibre 解析失败。
 */
hkmapRouter.get('/hkmap/landsd/tiles/:z/:x/:y', async (req: Request, res: ExpressResponse) => {
  if (!gate(req, res)) return;

  const z = String(req.params['z'] ?? '');
  const x = String(req.params['x'] ?? '');
  // Express 会把 .pbf 留在参数里，这里去掉扩展名
  const y = String(req.params['y'] ?? '').replace(/\.pbf$/i, '');
  if (!/^\d{1,2}$/.test(z) || !/^\d{1,7}$/.test(x) || !/^\d{1,7}$/.test(y)) {
    res.status(400).json({ error: 'tile_params_invalid' });
    return;
  }

  const cacheKey = `landsd:tile:${z}:${x}:${y}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    res.setHeader('Content-Type', 'application/x-protobuf');
    res.setHeader('Content-Encoding', 'gzip');
    res.send(cached);
    return;
  }

  try {
    const upstream = await fetchUpstream(
      `${LANDSD_BASE}/basemap/WGS84/tile/${z}/${y}/${x}.pbf`,
      'application/x-protobuf',
      20_000,
    );
    if (upstream.status === 204) {
      // 上游对空白瓦片返回 204：给一个空但合法的响应，避免浏览器报错
      res.setHeader('X-Cache', 'MISS');
      res.setHeader('Content-Type', 'application/x-protobuf');
      res.status(204).end();
      return;
    }
    if (!upstream.ok) throw new Error(`upstream ${upstream.status}`);
    const raw = Buffer.from(await upstream.arrayBuffer());
    const gz = gzipSync(raw);
    cache.set(cacheKey, gz);
    res.setHeader('X-Cache', 'MISS');
    res.setHeader('Content-Type', 'application/x-protobuf');
    res.setHeader('Content-Encoding', 'gzip');
    res.send(gz);
  } catch (err) {
    res.status(502).json({
      error: 'landsd_tile_failed',
      message: '香港地政总署地图瓦片暂时不可用。',
      detail: (err as Error).message,
    });
  }
});

// MapLibre 会按「基址 + .json / .png」两种形式取 sprite，两条路由都要覆盖，
// 否则未命中的那条会落到 SPA 兜底页，前端 JSON.parse 会拿到 <!doctype 而报错。
hkmapRouter.get('/hkmap/landsd/sprite', async (req: Request, res: ExpressResponse) => {
  await proxyLandsd(req, res, 'basemap/WGS84/resources/sprites/sprite.json', 'application/json');
});

hkmapRouter.get('/hkmap/landsd/sprite.json', async (req: Request, res: ExpressResponse) => {
  await proxyLandsd(req, res, 'basemap/WGS84/resources/sprites/sprite.json', 'application/json');
});

hkmapRouter.get('/hkmap/landsd/sprite.png', async (req: Request, res: ExpressResponse) => {
  await proxyLandsd(req, res, 'basemap/WGS84/resources/sprites/sprite.png', 'image/png');
});

hkmapRouter.get(
  '/hkmap/landsd/fonts/:fontstack/:range',
  async (req: Request, res: ExpressResponse) => {
    const fontstack = encodeURIComponent(String(req.params['fontstack'] ?? ''));
    const range = encodeURIComponent(String(req.params['range'] ?? ''));
    if (!fontstack || !range) {
      res.status(400).json({ error: 'font_params_missing' });
      return;
    }
    await proxyLandsd(
      req,
      res,
      `basemap/WGS84/resources/fonts/${fontstack}/${range}`,
      'application/octet-stream',
    );
  },
);

/** 官方地图元信息：归因、许可、更新时间。 */
hkmapRouter.get('/hkmap/landsd/info', (_req: Request, res: ExpressResponse) => {
  res.json({
    name: '香港地政总署测绘处 · 官方矢量地图（Vector Map API）',
    provider: 'The Government of the HKSAR - Lands Department',
    attribution: 'Map information from Lands Department',
    disclaimerUrl: 'https://api.portal.hkmapservice.gov.hk/disclaimer',
    license: '香港特区政府版权 · 受 LandsD Map API 条款与知识产权声明约束',
    updatedAt: '2026-12-04',
    note: '官方样式自带 attribution 控件；本服务仅做代理与缓存，不改动地图内容。',
  });
});

hkmapRouter.get('/hkmap/gov', async (req: Request, res: ExpressResponse) => {
  if (!gate(req, res)) return;

  const q = String(req.query.q ?? '').trim() || 'map';
  const rows = Math.min(Math.max(Number(req.query.rows ?? 8) || 8, 1), 20);

  const cacheKey = `gov:${q}:${rows}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    res.json(cached);
    return;
  }

  const url = new URL(config.govDataBase);
  url.searchParams.set('q', q);
  url.searchParams.set('rows', String(rows));

  try {
    const upstream = await fetchUpstream(url.toString(), 'application/json');
    if (!upstream.ok) throw new Error(`upstream ${upstream.status}`);
    const body = (await upstream.json()) as {
      result?: { results?: Record<string, unknown>[] };
    };
    const results = body.result?.results ?? [];
    const datasets = results.map((r) => {
      const org = r['organization'] as { title?: string } | undefined;
      const resources = (r['resources'] as Record<string, unknown>[] | undefined) ?? [];
      return {
        id: r['id'] as string,
        name: (r['name'] as string) ?? (r['title'] as string) ?? '未命名数据集',
        notes: typeof r['notes'] === 'string' ? (r['notes'] as string).slice(0, 300) : undefined,
        organization: org?.title ?? '香港政府数据一站通',
        metadataModified: r['metadata_modified'] as string | undefined,
        resources: resources
          .map((res) => ({
            name: res['name'] as string | undefined,
            format: res['format'] as string | undefined,
            url: res['url'] as string | undefined,
          }))
          .filter((res) => Boolean(res.url))
          .slice(0, 6),
      };
    });

    const payload = {
      source: 'hkgov',
      sourceName: '香港政府数据一站通（含地政总署测绘处）',
      license: '香港政府开放数据使用条款',
      query: q,
      datasets,
      fetchedAt: new Date().toISOString(),
    };
    cache.set(cacheKey, payload);
    res.setHeader('X-Cache', 'MISS');
    res.json(payload);
  } catch (err) {
    res.status(502).json({
      error: 'gov_data_failed',
      message: '香港政府开放数据目录暂时不可用，底图与官方资料不受影响。',
      detail: (err as Error).message,
    });
  }
});
