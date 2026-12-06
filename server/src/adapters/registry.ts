/**
 * 搜索适配器注册表。
 *
 * 优先级：知乎开放平台（官方授权）→ 公开来源降级适配器。
 * 任何一级失败都会自动降级到下一级，并在结果里明确告知用户当前处于哪种状态。
 */
import { zhihuAdapter } from './zhihu.js';
import { publicAdapter } from './public.js';
import type { SearchAdapter, SearchOutcome } from './types.js';

const REGISTRY: SearchAdapter[] = [zhihuAdapter, publicAdapter];

export async function runSearch(query: string, limit: number): Promise<SearchOutcome> {
  const primary = REGISTRY[0]!;
  const fallback = REGISTRY[1]!;

  if (primary.isAvailable()) {
    try {
      const items = await primary.search(query, limit);
      if (items.length > 0) {
        return { items, adapter: primary.name, degraded: false };
      }
      // 授权通道可用但无结果时，同样给出公开来源结果
      const fb = await fallback.search(query, limit);
      return {
        items: fb,
        adapter: fallback.name,
        degraded: true,
        notice: '知乎开放平台本次未返回结果，已切换到公开来源检索。',
      };
    } catch (err) {
      const fb = await fallback.search(query, limit);
      return {
        items: fb,
        adapter: fallback.name,
        degraded: true,
        notice: `知乎开放平台调用失败（${(err as Error).message}），已降级到公开来源检索。`,
      };
    }
  }

  const fb = await fallback.search(query, limit);
  return {
    items: fb,
    adapter: fallback.name,
    degraded: true,
    notice: '未配置知乎开放平台 Access Secret，当前使用公开来源检索（维基百科 + 官方链接库）。',
  };
}

export function adapterStatus(): { name: string; label: string; available: boolean }[] {
  return REGISTRY.map((a) => ({ name: a.name, label: a.label, available: a.isAvailable() }));
}

export type { SearchAdapter, SearchItem, SearchOutcome } from './types.js';
