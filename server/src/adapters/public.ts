/**
 * 公开来源降级适配器。
 *
 * 当知乎开放平台 Access Secret 未配置（未申请 / 未授权 / 额度耗尽）时启用，
 * 保证「准备事项搜索整理」功能仍然可用，且完全使用公开可访问的合法来源：
 *   1) 维基百科公开 REST API（无需鉴权）
 *   2) 内置的官方链接知识库（本地静态数据，标注来源与更新时间）
 *
 * 不做任何需要鉴权才能绕过的抓取，也不模拟、不伪造知乎接口。
 */
import { OFFICIAL_KNOWLEDGE_BASE } from '../data/official-kb.js';
import { moderateText, trustLabel } from '../lib/moderation.js';
import type { SearchAdapter, SearchItem } from './types.js';

const WIKIPEDIA_ENDPOINT = 'https://zh.wikipedia.org/w/api.php';
const WIKIPEDIA_API = 'https://zh.wikipedia.org/w/rest.php/v1/search/page';

/**
 * 中英文混合的分词与匹配打分。
 * 中文按「字符二元组」切分（无需分词词典，对标题与摘要足够可靠），
 * 英文与数字按空格与标点切分。
 */
function tokenize(text: string): string[] {
  const lower = text.toLowerCase();
  const tokens: string[] = [];

  // 英文 / 数字词
  for (const m of lower.matchAll(/[a-z0-9]+/g)) tokens.push(m[0]);

  // 中日韩字符：取连续片段的二元组 + 单字
  for (const m of lower.matchAll(/[一-鿿]+/g)) {
    const seg = m[0];
    for (let i = 0; i < seg.length; i++) {
      tokens.push(seg[i]!);
      if (i + 1 < seg.length) tokens.push(seg.slice(i, i + 2));
    }
  }

  return tokens;
}

function scoreMatch(haystack: string, needle: string): number {
  const hayTokens = new Set(tokenize(haystack));
  const needleTokens = tokenize(needle);
  if (needleTokens.length === 0) return 0;

  let hit = 0;
  for (const t of needleTokens) if (hayTokens.has(t)) hit += 1;
  return hit / needleTokens.length;
}

/** 维基百科公开 REST 搜索接口（无需密钥）。 */
async function searchWikipedia(query: string, limit: number): Promise<SearchItem[]> {
  const url = new URL(WIKIPEDIA_API);
  url.searchParams.set('q', query);
  url.searchParams.set('limit', String(Math.min(limit, 20)));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'PixelHarbour/1.0 (educational guide)' },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      pages?: { key?: string; title?: string; excerpt?: string; description?: string; timestamp?: string }[];
    };
    return (json.pages ?? [])
      .map((p) => ({
        title: p.title ?? '',
        url: p.key ? `https://zh.wikipedia.org/wiki/${encodeURIComponent(p.key)}` : '',
        snippet: p.description ?? p.excerpt ?? '',
        source: 'wikipedia',
        trust: '社区' as const,
        updatedAt: p.timestamp,
      }))
      .filter((i) => i.title && i.url);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/** 维基百科（MediaWiki Action API）备用通道，字段更完整。 */
async function searchWikipediaAction(query: string, limit: number): Promise<SearchItem[]> {
  const url = new URL(WIKIPEDIA_ENDPOINT);
  url.searchParams.set('action', 'query');
  url.searchParams.set('list', 'search');
  url.searchParams.set('format', 'json');
  url.searchParams.set('srsearch', query);
  url.searchParams.set('srlimit', String(Math.min(limit, 20)));
  url.searchParams.set('origin', '*');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'PixelHarbour/1.0 (educational guide)' },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      query?: { search?: { title: string; snippet: string; timestamp?: string; pageid: number }[] };
    };
    return (json.query?.search ?? []).map((p) => ({
      title: p.title,
      url: `https://zh.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`,
      snippet: p.snippet.replace(/<[^>]*>/g, ''),
      source: 'wikipedia',
      trust: '社区' as const,
      updatedAt: p.timestamp,
    }));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function searchLocalKb(query: string, limit: number): SearchItem[] {
  return OFFICIAL_KNOWLEDGE_BASE.map((entry) => ({
    title: entry.title,
    url: entry.url,
    snippet: entry.summary,
    source: 'local-official',
    trust: '官方' as const,
    updatedAt: entry.updatedAt,
  }))
    .map((item) => ({ item, score: scoreMatch(`${item.title} ${item.snippet}`, query) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.item);
}

export const publicAdapter: SearchAdapter = {
  name: 'public',
  label: '公开来源（维基百科 + 官方链接库）',

  isAvailable() {
    return true;
  },

  async search(query: string, limit: number): Promise<SearchItem[]> {
    const local = searchLocalKb(query, limit);

    const remote = await Promise.all([
      searchWikipedia(query, limit),
      searchWikipediaAction(query, limit),
    ]);

    const merged: SearchItem[] = [];
    const seen = new Set<string>();
    // 官方链接库优先置顶，其次维基百科
    for (const item of [...local, ...remote[0], ...remote[1]]) {
      const key = item.url.replace(/\/$/, '');
      if (seen.has(key)) continue;
      const verdict = moderateText(`${item.title} ${item.snippet}`);
      if (verdict === 'block') continue;
      seen.add(key);
      merged.push({
        ...item,
        trust: trustLabel(item.url) === '官方' ? '官方' : item.trust,
        caution: verdict === 'caution' ? '内容含推广话术，请以官方要求为准' : undefined,
      });
      if (merged.length >= limit) break;
    }
    return merged;
  },
};
