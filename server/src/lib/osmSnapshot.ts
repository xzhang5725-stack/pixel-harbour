/**
 * 内置 OpenStreetMap 快照（兜底数据源）。
 *
 * 背景：
 *   开放地图的上游（api.openstreetmap.org）在部分部署沙箱里出网受限，
 *   实时抓取会挂起直到超时。此时地图叠加层会整层消失，页面显得「空」。
 *
 * 方案：
 *   部署包内附带一份香港中心城区的 OSM 矢量快照（ODbL 1.0，署名不变），
 *   实时抓取成功时优先用实时数据；失败或超时时，按请求 bbox 从快照里裁剪返回，
 *   保证「开放数据叠加层」在任何网络环境下都有内容可渲染。
 *
 * 快照文件：server/data/osm-snapshot.json.gz（gzip，运行时解压）
 */
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

interface SnapshotLine {
  t: 'L';
  c: [number, number][];
  p: Record<string, string>;
}
interface SnapshotPoint {
  t: 'P';
  c: [number, number];
  p: Record<string, string>;
}
type SnapshotFeature = SnapshotLine | SnapshotPoint;

interface Snapshot {
  sourceName: string;
  license: string;
  features: SnapshotFeature[];
  fetchedAt: string;
  note: string;
}

const HERE = dirname(fileURLToPath(import.meta.url));

/**
 * 快照文件候选位置。
 *
 * 优先使用 gzip 版本（部署包体积小一个数量级：6.5 MB → 1.1 MB），
 * 没有 .gz 时回退到未压缩的 .json。
 */
function snapshotPaths(): { file: string; gz: boolean }[] {
  const bases = [
    resolve(HERE, '../../data'), // server/dist/lib → server/data
    resolve(HERE, '../../../server/data'), // server/src/lib → server/data
    resolve(process.cwd(), 'server/data'),
    resolve(process.cwd(), 'data'),
  ];
  const out: { file: string; gz: boolean }[] = [];
  for (const b of bases) {
    out.push({ file: resolve(b, 'osm-snapshot.json.gz'), gz: true });
    out.push({ file: resolve(b, 'osm-snapshot.json'), gz: false });
  }
  return out;
}

let cached: Snapshot | null = null;

function load(): Snapshot | null {
  if (cached) return cached;
  for (const { file, gz } of snapshotPaths()) {
    if (!existsSync(file)) continue;
    try {
      const buf = readFileSync(file);
      const text = gz ? gunzipSync(buf).toString('utf-8') : buf.toString('utf-8');
      cached = JSON.parse(text) as Snapshot;
      return cached;
    } catch {
      // 损坏或格式不符时继续尝试下一个候选
    }
  }
  return null;
}

/** 快照是否可用（用于健康检查如实汇报）。 */
export function snapshotAvailable(): boolean {
  return load() !== null;
}

/** 快照的抓取时间与许可信息。 */
export function snapshotMeta(): { fetchedAt: string; license: string; count: number } | null {
  const s = load();
  if (!s) return null;
  return { fetchedAt: s.fetchedAt, license: s.license, count: s.features.length };
}

/** 判断要素是否落在 bbox 内（线要素按端点判定，容差 1e-4 度）。 */
function inBox(
  lon: number,
  lat: number,
  minLon: number,
  minLat: number,
  maxLon: number,
  maxLat: number,
): boolean {
  const pad = 1e-4;
  return (
    lon >= minLon - pad && lon <= maxLon + pad && lat >= minLat - pad && lat <= maxLat + pad
  );
}

/**
 * 从快照中裁剪出 bbox 范围内的要素，转换为标准 GeoJSON。
 * 返回 null 表示快照不可用。
 */
export function snapshotSlice(
  minLon: number,
  minLat: number,
  maxLon: number,
  maxLat: number,
): {
  type: 'FeatureCollection';
  features: {
    type: 'Feature';
    geometry: { type: 'LineString' | 'Point'; coordinates: number[] | number[][] };
    properties: Record<string, string>;
  }[];
  license: string;
  sourceName: string;
  fetchedAt: string;
  note: string;
} | null {
  const s = load();
  if (!s) return null;

  const features: {
    type: 'Feature';
    geometry: { type: 'LineString' | 'Point'; coordinates: number[] | number[][] };
    properties: Record<string, string>;
  }[] = [];

  for (const f of s.features) {
    if (f.t === 'P') {
      const [lon, lat] = f.c;
      if (!inBox(lon, lat, minLon, minLat, maxLon, maxLat)) continue;
      features.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: f.c },
        properties: f.p,
      });
      continue;
    }
    // 线要素：只要有一个顶点落在范围内即保留（避免裁剪后碎裂）
    const hit = f.c.some(([lon, lat]) => inBox(lon, lat, minLon, minLat, maxLon, maxLat));
    if (!hit) continue;
    features.push({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: f.c },
      properties: f.p,
    });
  }

  return {
    type: 'FeatureCollection',
    features,
    license: s.license,
    sourceName: s.sourceName,
    fetchedAt: s.fetchedAt,
    note: s.note,
  };
}
