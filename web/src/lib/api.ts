/**
 * 后端 API 客户端。
 *
 * 重要：所有密钥只存在于服务端。本文件不包含、也不接受任何密钥参数。
 */

import { withShare } from './share';

const API_BASE = (import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '');

export interface SearchItem {
  title: string;
  url: string;
  snippet: string;
  source: string;
  site?: string;
  trust: '官方' | '平台' | '社区';
  updatedAt?: string;
  caution?: string;
}

export interface SearchResponse {
  query: string;
  items: SearchItem[];
  adapter: string;
  degraded: boolean;
  notice?: string;
  fetchedAt: string;
  cached: boolean;
}

export interface KnowledgeItem {
  id: string;
  title: string;
  url: string;
  summary: string;
  category: string;
  source: string;
  updatedAt: string;
  official: boolean;
}

export interface HealthResponse {
  ok: boolean;
  version: string;
  capabilities: { zhihuAuthorized: boolean; mapEnabled: boolean };
  adapters: { name: string; label: string; available: boolean }[];
}

/** 统一的请求封装：超时 + 错误信息透传。 */
async function request<T>(path: string, init?: RequestInit & { timeoutMs?: number }): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), init?.timeoutMs ?? 10_000);
  try {
    const res = await fetch(withShare(`${API_BASE}${path}`), {
      ...init,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = (json as { message?: string }).message ?? `请求失败（${res.status}）`;
      throw new Error(message);
    }
    return json as T;
  } finally {
    clearTimeout(timeout);
  }
}

/** 搜索准备事项。 */
export async function search(query: string, limit = 8): Promise<SearchResponse> {
  const params = new URLSearchParams({ q: query, limit: String(limit) });
  return request<SearchResponse>(`/api/search?${params.toString()}`);
}

export interface ZhidaAnswer {
  ok: boolean;
  model?: string;
  content?: string;
  caution?: string;
  message?: string;
}

/**
 * 知乎「直答」大模型（经本站后端代理，前端不持有密钥）。
 * 超时给足，因为深度思考模型首字较慢。
 */
export async function askZhida(
  messages: { role: 'user' | 'assistant'; content: string }[],
  model = 'zhida-fast-1p5',
): Promise<ZhidaAnswer> {
  return request<ZhidaAnswer>('/api/zhida/chat', {
    method: 'POST',
    body: JSON.stringify({ messages, model }),
    timeoutMs: 45_000,
  });
}

/** 粤语/英语 → 普通话转述。 */
export interface RetellAnswer {
  ok: boolean;
  source?: string;
  mandarin?: string;
  caution?: string;
  message?: string;
}

export async function retell(text: string): Promise<RetellAnswer> {
  return request<RetellAnswer>('/api/retell', {
    method: 'POST',
    body: JSON.stringify({ text }),
    timeoutMs: 45_000,
  });
}

/** 普通话人声朗读地址（zh-CN 声线）。 */
export function mandarinTtsUrl(text: string, voice = 'xiaoxiao'): string {
  return withShare(`${API_BASE}/api/tts?text=${encodeURIComponent(text)}&voice=${encodeURIComponent(voice)}&locale=zh-CN`);
}

/** 获取官方链接知识库。 */
export async function fetchKnowledge(): Promise<{
  items: KnowledgeItem[];
  categories: Record<string, string>;
  updatedAt: string;
}> {
  return request('/api/knowledge');
}

/** 健康检查：用于判断后端能力（知乎授权 / 地图是否启用）。 */
export async function fetchHealth(): Promise<HealthResponse> {
  return request<HealthResponse>('/api/health', { timeoutMs: 5000 });
}

// ---------------------------------------------------------------------------
// 开放地图数据层（全部经后端代理，前端不持有任何上游凭据）
// ---------------------------------------------------------------------------

/** 香港地政总署官方地图样式（已在本函数内补成可直接交给 MapLibre 的绝对地址）。 */
export interface LandsdStyle {
  sprite?: string;
  glyphs?: string;
  sources?: Record<string, { tiles?: string[] }>;
  [key: string]: unknown;
}

/**
 * 取回地政总署官方地图样式，并把其中的相对地址补成绝对地址。
 *
 * 后端只返回相对路径：反向代理 / 平台网关转发给后端时 Host 头常常是 127.0.0.1，
 * 用它拼出来的绝对地址在浏览器里访问不到（会表现为瓦片「Failed to fetch」）。
 * 这里用浏览器自己的 location.origin 补全，MapLibre 才能正确发起请求。
 */
export async function fetchLandsdStyle(): Promise<LandsdStyle> {
  const style = await request<LandsdStyle>('/api/hkmap/landsd/style', { timeoutMs: 20000 });

  const absolute = (path?: string): string | undefined => {
    if (!path) return path;
    // 注意：这里不能用 new URL(path, origin) ——
    // 它会把 {z} / {x} / {y} / {fontstack} / {range} 这些模板占位符编码成 %7B…%7D，
    // MapLibre 之后再做字符串替换就匹配不上了，瓦片与字形会全部 404。
    const url = /^https?:\/\//i.test(path)
      ? path
      : `${window.location.origin}${path.startsWith('/') ? '' : '/'}${path}`;
    return withShare(url);
  };

  const out: LandsdStyle = { ...style };
  out.sprite = absolute(out.sprite);
  out.glyphs = absolute(out.glyphs);
  for (const source of Object.values(out.sources ?? {})) {
    if (Array.isArray(source.tiles)) {
      source.tiles = source.tiles.map((t) => absolute(t) ?? t);
    }
  }
  return out;
}

export interface GeoJsonFeature {
  type: 'Feature';
  geometry: { type: string; coordinates: number[] | number[][] };
  properties: Record<string, string>;
}

export interface MapSourceInfo {
  id: string;
  name: string;
  role: string;
  license: string;
  source: string;
  updatedAt: string;
  note: string;
}

/** 地图数据源清单（底图 / OSM 叠加 / 香港官方开放数据）。 */
export async function fetchMapSources(): Promise<{
  sources: MapSourceInfo[];
  fetchedAt: string;
}> {
  return request('/api/hkmap/sources', { timeoutMs: 8000 });
}

/** OSM 地名 / POI 检索（后端代理 Nominatim）。 */
export async function geocodeOsm(
  q: string,
  limit = 8,
): Promise<{
  source: string;
  license: string;
  features: GeoJsonFeature[];
  fetchedAt: string;
}> {
  const params = new URLSearchParams({ q, limit: String(limit) });
  return request(`/api/hkmap/geocode?${params.toString()}`, { timeoutMs: 15000 });
}

/** OSM 矢量要素（后端代理 OSM API 0.6）。 */
export async function fetchOsmVector(
  bbox: [number, number, number, number],
): Promise<{
  type: string;
  features: GeoJsonFeature[];
  license: string;
  /** 实际生效的范围（上游节点数超限时后端会自动收缩） */
  bbox?: [number, number, number, number];
  fetchedAt: string;
  /** true 表示实时上游不可用、已回落到内置 OSM 快照 */
  degraded?: boolean;
  degradedReason?: string;
}> {
  const params = new URLSearchParams({ bbox: bbox.join(',') });
  return request(`/api/hkmap/osm?${params.toString()}`, { timeoutMs: 20000 });
}

/** 香港政府开放数据目录（含地政总署测绘处数据集）。 */
export async function fetchGovDatasets(
  q = 'map',
  rows = 6,
): Promise<{
  sourceName: string;
  license: string;
  datasets: {
    id: string;
    name: string;
    notes?: string;
    organization: string;
    metadataModified?: string;
    resources: { name?: string; format?: string; url?: string }[];
  }[];
  fetchedAt: string;
}> {
  const params = new URLSearchParams({ q, rows: String(rows) });
  return request(`/api/hkmap/gov?${params.toString()}`, { timeoutMs: 15000 });
}

/** 可选账号：登录 / 注册 / 备份同步。 */
export async function accountLogin(username: string, password: string) {
  return request<{ token: string; username: string }>('/api/account/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export async function accountRegister(username: string, password: string) {
  return request<{ token: string; username: string }>('/api/account/register', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export async function pushBackup(token: string, payload: unknown) {
  return request<{ ok: boolean; updatedAt: string }>('/api/account/backup', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ payload }),
  });
}

export async function pullBackup(token: string) {
  return request<{ payload: unknown; updatedAt: string | null }>('/api/account/backup', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export { API_BASE };
