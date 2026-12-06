/**
 * 知乎开放平台适配器（官方授权通道）。
 *
 * 鉴权（官方规范）：
 *   Authorization: Bearer <Access Secret>
 *   X-Request-Timestamp: 秒级 Unix 时间戳
 *   Content-Type: application/json
 *
 * 接口（https://developer.zhihu.com）：
 *   - 知乎站内搜索 GET {base}/zhihu_search      （Count 最大 10）
 *   - 全网搜索     GET {base}/global_search     （Count 最大 20）
 *   - 热榜         GET {base}/hot_list          （Limit 最大 30）
 *   - 额度查询     GET {base}/quota             （不消耗额度）
 *
 * Access Secret 仅从服务端环境变量 ZHIHU_API_KEY 读取，永远不会进入前端产物。
 */
import { config } from '../config.js';
import { moderateText, trustLabel } from '../lib/moderation.js';
import { markZhihuStatus } from '../lib/zhihu-status.js';
import type { SearchAdapter, SearchItem } from './types.js';

interface ZhihuRawItem {
  Title?: string;
  Url?: string;
  ContentText?: string;
  ContentType?: string;
  AuthorName?: string;
  EditTime?: number;
  AuthorityLevel?: string;
  /** 兼容小写字段 */
  title?: string;
  url?: string;
  content?: string;
  excerpt?: string;
  host?: string;
}

interface ZhihuEnvelope {
  Code?: number;
  Message?: string;
  Data?: {
    Items?: ZhihuRawItem[];
    items?: ZhihuRawItem[];
    EmptyReason?: string;
  } | null;
}

/** 错误码含义（官方文档）。 */
const CODE_MESSAGE: Record<number, string> = {
  0: '成功',
  10001: '参数错误',
  20001: '鉴权失败（Access Secret 无效、已失效或未生效）',
  30001: '触发频率限制',
  90001: '知乎服务内部错误',
};

function stripHtml(input: string): string {
  return input
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function toIso(unix?: number): string | undefined {
  if (!unix || !Number.isFinite(unix)) return undefined;
  const ms = unix > 1e12 ? unix : unix * 1000;
  return new Date(ms).toISOString();
}

/** 把开放平台返回的原始结构映射为统一的 SearchItem（字段名大小写兼容）。 */
function mapItems(json: unknown): SearchItem[] {
  const body = (json ?? {}) as ZhihuEnvelope;
  const raw = body.Data?.Items ?? body.Data?.items ?? [];
  if (!Array.isArray(raw)) return [];

  const out: SearchItem[] = [];
  for (const item of raw as ZhihuRawItem[]) {
    if (!item || typeof item !== 'object') continue;
    const title = stripHtml(item.Title ?? item.title ?? '').trim();
    const url = (item.Url ?? item.url ?? '').trim();
    if (!title || !url) continue;

    const snippetRaw = item.ContentText ?? item.content ?? item.excerpt ?? '';
    let snippet = stripHtml(snippetRaw).slice(0, 400);

    // 命中高风险话术的结果直接丢弃，不进入用户可见结果
    const verdict = moderateText(`${title} ${snippet}`);
    if (verdict === 'block') continue;

    let host = item.host;
    if (!host) {
      try {
        host = new URL(url).hostname;
      } catch {
        host = undefined;
      }
    }

    out.push({
      title,
      url,
      snippet,
      source: 'zhihu',
      site: host,
      trust: trustLabel(url),
      updatedAt: toIso(item.EditTime),
      caution: verdict === 'caution' ? '内容含推广话术，请以官方要求为准' : undefined,
    });
  }
  return out;
}

export function dedupe(items: SearchItem[]): SearchItem[] {
  const seen = new Set<string>();
  const out: SearchItem[] = [];
  for (const item of items) {
    const key = item.url.replace(/\/$/, '');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

/** 统一的请求头（含官方要求的鉴权头）。 */
function authHeaders(): Record<string, string> {
  return {
    Authorization: `Bearer ${config.zhihuApiKey}`,
    'X-Request-Timestamp': Math.floor(Date.now() / 1000).toString(),
    'Content-Type': 'application/json',
    'User-Agent': 'PixelHarbour/1.0 (zhihu open-platform client)',
  };
}

/** 发起一次带鉴权的 GET，并解析官方 Code/Message/Data 外层结构。 */
async function zhihuGet(
  url: string,
): Promise<{ ok: boolean; message: string; data: ZhihuEnvelope['Data'] }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: authHeaders(),
      signal: controller.signal,
    });
    if (!res.ok) {
      const msg =
        res.status === 404
          ? '接口路径不存在（HTTP 404），请检查 ZHIHU_API_BASE / ZHIHU_API_ROOT 配置'
          : `知乎接口返回 HTTP ${res.status}`;
      return { ok: false, message: msg, data: null };
    }
    const json = (await res.json().catch(() => ({}))) as ZhihuEnvelope;
    const code = json.Code ?? 0;
    if (code !== 0) {
      const msg = CODE_MESSAGE[code] ?? json.Message ?? `错误码 ${code}`;
      return { ok: false, message: msg, data: null };
    }
    return { ok: true, message: 'success', data: json.Data ?? null };
  } catch (err) {
    return { ok: false, message: (err as Error).message, data: null };
  } finally {
    clearTimeout(timer);
  }
}

export const zhihuAdapter: SearchAdapter = {
  name: 'zhihu',
  label: '知乎开放平台（官方授权）',

  isAvailable() {
    return Boolean(config.zhihuApiKey);
  },

  async search(query: string, limit: number): Promise<SearchItem[]> {
    const key = config.zhihuApiKey;
    if (!key) throw new Error('ZHIHU_API_KEY 未配置');

    const collected: SearchItem[] = [];
    const failures: string[] = [];

    // 站内搜索单次最多 10 条，全网搜索最多 20 条
    const endpoints: { path: string; max: number }[] = [
      { path: 'zhihu_search', max: 10 },
      { path: 'global_search', max: 20 },
    ];

    for (const ep of endpoints) {
      const url = new URL(`${config.zhihuApiBase}/${ep.path}`);
      url.searchParams.set('Query', query);
      url.searchParams.set('Count', String(Math.min(limit, ep.max)));
      url.searchParams.set('SearchDB', 'all');

      const res = await zhihuGet(url.toString());
      if (!res.ok) {
        failures.push(`${ep.path}: ${res.message}`);
        continue;
      }
      collected.push(...mapItems({ Data: res.data }));
    }

    if (collected.length === 0 && failures.length > 0) {
      markZhihuStatus('error', failures.join('；'));
      throw new Error(failures[0]);
    }

    markZhihuStatus('ok', `知乎搜索可用 · ${collected.length} 条结果`);
    return dedupe(collected).slice(0, limit);
  },
};

/**
 * 额度自检：用 /api/v1/quota 验证 Access Secret 是否生效（该接口不消耗业务额度）。
 * 供 /api/health 返回真实的知乎通道状态。
 */
export async function checkZhihuQuota(): Promise<{
  ok: boolean;
  message: string;
  quotas?: { apiId: string; name: string; total: number; used: number; remaining: number }[];
}> {
  if (!config.zhihuApiKey) {
    markZhihuStatus('unconfigured', '未配置 ZHIHU_API_KEY');
    return { ok: false, message: '未配置 ZHIHU_API_KEY（当前走公开来源降级）' };
  }
  try {
    const url = new URL(`${config.zhihuApiRoot}/quota`);
    const res = await zhihuGet(url.toString());
    if (!res.ok) {
      markZhihuStatus('error', res.message);
      return { ok: false, message: res.message };
    }
    const raw = (res.data as unknown as { Items?: unknown[] } | undefined)?.Items ?? [];
    const quotas = (Array.isArray(raw) ? raw : [])
      .map((q) => {
        const o = q as Record<string, unknown>;
        return {
          apiId: String(o['APIID'] ?? ''),
          name: String(o['APIName'] ?? ''),
          total: Number(o['TotalQuota'] ?? 0),
          used: Number(o['TotalUsed'] ?? 0),
          remaining: Number(o['RemainingQuota'] ?? 0),
        };
      })
      .filter((q) => q.apiId);

    markZhihuStatus('ok', `知乎开放平台已授权（${quotas.length} 项额度可用）`);
    return { ok: true, message: '知乎开放平台已授权', quotas };
  } catch (err) {
    const msg = (err as Error).message;
    markZhihuStatus('error', msg);
    return { ok: false, message: msg };
  }
}

/** 知乎热榜条目（热榜接口不做内容审核拦截，只做标题清洗）。 */
export interface HotItem {
  title: string;
  url: string;
  excerpt?: string;
  heat?: number;
}

/**
 * 读取知乎热榜（hot_list，Limit 最大 30）。
 * 该接口同样消耗额度，因此由路由层做 10 分钟缓存。
 */
export async function fetchHotList(limit: number): Promise<HotItem[]> {
  if (!config.zhihuApiKey) throw new Error('ZHIHU_API_KEY 未配置');

  const url = new URL(`${config.zhihuApiBase}/hot_list`);
  url.searchParams.set('Limit', String(Math.min(Math.max(limit, 1), 30)));

  const res = await zhihuGet(url.toString());
  if (!res.ok) {
    markZhihuStatus('error', res.message);
    throw new Error(res.message);
  }

  const raw = (res.data as unknown as { Items?: unknown[] } | null)?.Items ?? [];
  const out: HotItem[] = [];
  if (Array.isArray(raw)) {
    for (const row of raw) {
      const o = (row ?? {}) as Record<string, unknown>;
      const title = stripHtml(String(o.Title ?? o.title ?? '')).trim();
      const link = String(o.Url ?? o.url ?? '').trim();
      if (!title || !/^https?:\/\//.test(link)) continue;
      const excerpt = stripHtml(String(o.Summary ?? o.Excerpt ?? o.Description ?? '')).slice(0, 160);
      const heatRaw = Number(o.Hot ?? o.Heat ?? o.HotValue ?? 0);
      out.push({
        title,
        url: link,
        excerpt: excerpt || undefined,
        heat: Number.isFinite(heatRaw) && heatRaw > 0 ? heatRaw : undefined,
      });
    }
  }

  markZhihuStatus('ok', `知乎开放平台可用 · 热榜 ${out.length} 条`);
  return out;
}
