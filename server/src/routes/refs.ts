/**
 * 知乎引用路由：/api/zhihu/refs?q=太平山顶&limit=3
 *
 * 用途：在景点、行程、证书旁给出知乎上的真实讨论，供用户点进去看。
 *
 * 合规边界：
 *   1. 只读官方搜索接口返回的公开字段（标题/摘要/作者/链接/缩略图）；
 *   2. 不抓取回答正文、不绕过登录、不做全文转载；
 *   3. 返回体附带 attribution，前端必须展示「来源：知乎 @作者」与原文链接；
 *   4. 图片仅透传官方返回的缩略图 URL，不下载、不二次托管；
 *      前端在图片下方标注「图片来自知乎，侵权可删」。
 */
import { Router } from 'express';
import { config } from '../config.js';
import { TtlCache } from '../lib/cache.js';
import { TokenBucketLimiter, clientIp } from '../lib/ratelimit.js';

export const refsRouter = Router();

interface RefItem {
  title: string;
  url: string;
  excerpt: string;
  author: string;
  authorUrl?: string;
  thumbnail?: string;
  contentType?: string;
  updatedAt?: string;
  source: 'zhihu';
}

const cache = new TtlCache<RefItem[]>(30 * 60 * 1000);
const limiter = new TokenBucketLimiter(30, 40);

function stripHtml(input: string): string {
  return input
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 只放行常见图片域名，避免把任意 URL 透传给前端。 */
function safeImage(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const u = new URL(url);
    if (!/^https:$/.test(u.protocol)) return undefined;
    if (!/(zhimg\.com|zhihu\.com)$/i.test(u.hostname)) return undefined;
    return u.toString();
  } catch {
    return undefined;
  }
}

refsRouter.get('/zhihu/refs', async (req, res) => {
  const query = String(req.query.q ?? '').trim().slice(0, 60);
  const limit = Math.min(Math.max(Number(req.query.limit ?? 3) || 3, 1), 6);

  if (query.length < 2) {
    res.status(400).json({ items: [], error: 'query_too_short' });
    return;
  }

  if (!config.zhihuApiKey) {
    res.json({ items: [], degraded: true, notice: '未配置知乎密钥，暂不显示引用。' });
    return;
  }

  const gate = limiter.consume(clientIp(req as never));
  if (!gate.allowed) {
    res.json({ items: [], degraded: true, notice: '引用请求过于频繁，稍后再试。' });
    return;
  }

  const key = `refs:${query}:${limit}`;
  const hit = cache.get(key);
  if (hit) {
    res.setHeader('X-Cache', 'HIT');
    res.json({ items: hit, degraded: false, cached: true });
    return;
  }

  try {
    const url = new URL(`${config.zhihuApiBase}/zhihu_search`);
    url.searchParams.set('Query', query);
    url.searchParams.set('Count', String(Math.min(limit * 2, 10)));

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const upstream = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${config.zhihuApiKey}`,
        'X-Request-Timestamp': Math.floor(Date.now() / 1000).toString(),
        'Content-Type': 'application/json',
        'User-Agent': 'PixelHarbour/1.0 (zhihu refs)',
      },
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    const json = (await upstream.json().catch(() => ({}))) as {
      Code?: number;
      Data?: { Items?: Record<string, unknown>[] };
    };

    const raw = json.Data?.Items ?? [];
    const items: RefItem[] = [];

    for (const row of raw) {
      const title = stripHtml(String(row.Title ?? row.title ?? ''));
      const link = String(row.Url ?? row.url ?? '');
      if (!title || !/^https?:\/\//.test(link)) continue;

      const excerpt = stripHtml(
        String(row.ContentText ?? row.content ?? row.Excerpt ?? ''),
      ).slice(0, 180);

      const author = stripHtml(String(row.AuthorName ?? row.author ?? '')) || '知乎用户';
      const token = String(row.AuthorToken ?? row.authorToken ?? '');
      const thumb = safeImage(
        String(row.Thumbnail ?? row.thumbnail ?? row.Image ?? '') || undefined,
      );

      items.push({
        title,
        url: link,
        excerpt,
        author,
        authorUrl: token ? `https://www.zhihu.com/people/${token}` : undefined,
        thumbnail: thumb,
        contentType: String(row.ContentType ?? '') || undefined,
        updatedAt: row.EditTime ? new Date(Number(row.EditTime) * 1000).toISOString() : undefined,
        source: 'zhihu',
      });

      if (items.length >= limit) break;
    }

    cache.set(key, items);
    res.setHeader('X-Cache', 'MISS');
    res.json({
      items,
      degraded: false,
      cached: false,
      attribution: '内容来自知乎，版权归原作者所有；如侵权请联系删除。',
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    res.json({
      items: [],
      degraded: true,
      notice: `引用暂不可用：${(err as Error).message}`,
    });
  }
});
