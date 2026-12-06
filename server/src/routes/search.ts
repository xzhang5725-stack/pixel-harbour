/**
 * 搜索接口：/api/search
 *
 * 特性：
 *   - TTL 缓存（相同查询 15 分钟内命中缓存）
 *   - 按 IP 令牌桶限流
 *   - 适配器自动降级，响应体带 degraded / notice 字段
 *   - 每条结果带来源、更新时间与可信度标签
 */
import { Router } from 'express';
import { config } from '../config.js';
import { runSearch } from '../adapters/registry.js';
import { TtlCache } from '../lib/cache.js';
import { TokenBucketLimiter, clientIp } from '../lib/ratelimit.js';

export const searchRouter = Router();

const cache = new TtlCache<unknown>(config.searchCacheTtlMs);
const limiter = new TokenBucketLimiter(
  config.searchRateCapacity,
  config.searchRateRefillPerMin,
);

searchRouter.get('/search', async (req, res) => {
  const query = String(req.query.q ?? '').trim();
  const limit = Math.min(Math.max(Number(req.query.limit ?? 8) || 8, 1), 20);

  if (query.length < 2) {
    res.status(400).json({ error: 'query_too_short', message: '搜索关键词至少需要 2 个字符。' });
    return;
  }
  if (query.length > 120) {
    res.status(400).json({ error: 'query_too_long', message: '搜索关键词过长。' });
    return;
  }

  const ip = clientIp(req as never);
  const gate = limiter.consume(ip);
  res.setHeader('X-RateLimit-Remaining', String(gate.remaining));
  if (!gate.allowed) {
    res.setHeader('Retry-After', String(gate.retryAfterSec));
    res.status(429).json({
      error: 'rate_limited',
      message: `请求过于频繁，请 ${gate.retryAfterSec} 秒后再试。`,
      retryAfterSec: gate.retryAfterSec,
    });
    return;
  }

  const cacheKey = `${query}::${limit}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    res.json({ ...(cached as object), cached: true });
    return;
  }

  try {
    const outcome = await runSearch(query, limit);
    const payload = {
      query,
      items: outcome.items,
      adapter: outcome.adapter,
      degraded: outcome.degraded,
      notice: outcome.notice,
      fetchedAt: new Date().toISOString(),
      cached: false,
    };
    cache.set(cacheKey, payload);
    res.setHeader('X-Cache', 'MISS');
    res.json(payload);
  } catch (err) {
    res.status(502).json({
      error: 'search_failed',
      message: '检索服务暂时不可用，请稍后重试。',
      detail: (err as Error).message,
    });
  }
});

export { cache as searchCache };
