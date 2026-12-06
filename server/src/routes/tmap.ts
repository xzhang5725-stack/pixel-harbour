/**
 * 腾讯位置服务 key 代理：/_TMapService/*
 *
 * 前端通过 window._TMapSecurityConfig.serviceHost 指向本服务，
 * SDK 内部所有带 key 的请求都会先打到服务端，由服务端注入 key 后再转发到腾讯。
 * 因此浏览器 Network 面板中永远看不到明文 key。
 *
 * 路由对应腾讯官方文档给出的 nginx 配置：
 *   /_TMapService              -> https://pr.map.qq.com/pingd?appid=jsapi_v3
 *   /_TMapService/checkKey     -> https://apikey.map.qq.com/mkey/index.php/mkey/check
 *   /_TMapService/oversea      -> https://overseactrl.map.qq.com
 *   /_TMapService/service/*    -> https://apis.map.qq.com/ws/*
 *
 * 未配置 TMAP_KEY 时返回 503，前端会降级为「无地图模式」（仍可显示全部地址与官方链接）。
 */
import { Router, type Request, type Response } from 'express';
import { config } from '../config.js';

export const tmapRouter = Router();

/** 仅代理腾讯地图白名单路径，避免本服务被当作任意转发器。 */
const SERVICE_PREFIX = '/service';

async function forward(
  req: Request,
  res: Response,
  baseUrl: string,
  path: string,
  paramName: 'key' | 'apikey',
): Promise<void> {
  const key = config.tmapKey;
  if (!key) {
    res.status(503).json({ error: 'tmap_key_missing', message: '服务端未配置 TMAP_KEY。' });
    return;
  }

  // baseUrl 形如 https://apis.map.qq.com/ws，path 形如 /place/v1/suggestion
  const target = new URL(`${baseUrl}${path}`);

  // 透传原始 query（丢弃客户端自带的 key / apikey）
  const original = req.originalUrl.split('?')[1];
  if (original) {
    for (const [k, v] of new URLSearchParams(original)) {
      if (k === 'key' || k === 'apikey') continue;
      target.searchParams.append(k, v);
    }
  }
  target.searchParams.set(paramName, key);

  try {
    const upstream = await fetch(target.toString(), {
      headers: { 'User-Agent': 'PixelHarbour/1.0 (map proxy)' },
      signal: AbortSignal.timeout(10_000),
    });
    const body = Buffer.from(await upstream.arrayBuffer());
    res.status(upstream.status);
    const ct = upstream.headers.get('content-type');
    if (ct) res.setHeader('Content-Type', ct);
    res.send(body);
  } catch (err) {
    res.status(502).json({ error: 'tmap_upstream_failed', message: (err as Error).message });
  }
}

/** 处理 /_TMapService 之后的子路径（与是否携带分享码无关）。 */
async function handleSubPath(req: Request, res: Response, path: string): Promise<void> {
  if (path === SERVICE_PREFIX || path.startsWith(`${SERVICE_PREFIX}/`)) {
    const upstreamPath = path.slice(SERVICE_PREFIX.length) || '/';
    await forward(req, res, 'https://apis.map.qq.com/ws', upstreamPath, 'key');
    return;
  }

  if (path === '/checkKey' || path.startsWith('/checkKey/')) {
    await forward(req, res, 'https://apikey.map.qq.com/mkey/index.php/mkey', '/check', 'key');
    return;
  }

  if (path === '/oversea' || path.startsWith('/oversea/')) {
    const upstreamPath = path.slice('/oversea'.length) || '/';
    await forward(req, res, 'https://overseactrl.map.qq.com', upstreamPath, 'apikey');
    return;
  }

  res.status(400).json({ error: 'tmap_path_not_allowed', path });
}

tmapRouter.all('/_TMapService', async (req, res) => {
  await forward(req, res, 'https://pr.map.qq.com', '/pingd?appid=jsapi_v3', 'key');
});

/**
 * 带分享码的变体：/_TMapService/s/<sharecode>[/子路径]。
 *
 * 平台网关要求请求携带 sharecode，而腾讯 SDK 只会把子路径追加到 serviceHost 后面，
 * 无法自己加查询串 —— 于是把分享码放进路径段里，由前端把 serviceHost 指向这里。
 */
const SHARE_SEGMENT = '/_TMapService/s/:code([A-Za-z0-9_-]{4,64})';

tmapRouter.all(SHARE_SEGMENT, async (req, res) => {
  await forward(req, res, 'https://pr.map.qq.com', '/pingd?appid=jsapi_v3', 'key');
});

tmapRouter.all(`${SHARE_SEGMENT}/*`, async (req, res) => {
  const path = req.path.replace(/^\/_TMapService\/s\/[^/]+/, '') || '/';
  await handleSubPath(req, res, path);
});

tmapRouter.all('/_TMapService/*', async (req, res) => {
  // req.path 形如 /_TMapService/service/place/v1/suggestion
  const path = req.path.replace(/^\/_TMapService/, '') || '/';
  await handleSubPath(req, res, path);
});
