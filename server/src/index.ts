/**
 * 像素港 PixelHarbour — 后端入口。
 *
 * 职责：
 *   1. /api/search        准备事项搜索（可插拔适配器 + 缓存 + 限流 + 降级）
 *   2. /_TMapService/*    腾讯地图 key 代理（key 不出后端）
 *   3. /api/account/*     可选账号与云端备份
 *   4. /api/knowledge     官方链接知识库
 *   5. 静态托管前端构建产物（生产）
 */
import express from 'express';
import cors from 'cors';
import { existsSync, readFile } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { config, hasTmapKey, hasZhihuKey } from './config.js';
import { shareCodeOf, shareQuery } from './lib/share.js';
import { snapshotMeta } from './lib/osmSnapshot.js';
import { searchRouter } from './routes/search.js';
import { tmapRouter } from './routes/tmap.js';
import { hkmapRouter } from './routes/hkmap.js';
import { zhidaRouter } from './routes/zhida.js';
import { retellRouter } from './routes/retell.js';
import { hotRouter } from './routes/hot.js';
import { refsRouter } from './routes/refs.js';
import { ttsRouter } from './routes/tts.js';
import { accountRouter } from './routes/account.js';
import { ttsInfo } from './lib/cantoneseTts.js';
import { adapterStatus } from './adapters/registry.js';
import { checkZhihuQuota } from './adapters/zhihu.js';
import { getZhihuStatus } from './lib/zhihu-status.js';
import { OFFICIAL_KNOWLEDGE_BASE, KNOWLEDGE_CATEGORIES } from './data/official-kb.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const app = express();

app.disable('x-powered-by');
app.use(cors({ origin: config.publicOrigin || true, credentials: false }));
app.use(express.json({ limit: '2mb' }));

// 基础安全响应头
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/api/health', (_req, res) => {
  const zhihu = getZhihuStatus();
  res.json({
    ok: true,
    service: 'pixelharbour-server',
    version: '1.1.0',
    time: new Date().toISOString(),
    capabilities: {
      // 仅当凭据已配置且自检通过时，才对外宣告「已授权」
      zhihuAuthorized: zhihu.status === 'ok',
      zhihuConfigured: hasZhihuKey,
      mapEnabled: hasTmapKey,
      mapDataLayer: true,
      cantoneseTts: ttsInfo(),
      // 内置 OSM 快照是否就绪（沙箱出网受限时作为实时抓取的兜底）
      osmSnapshot: snapshotMeta(),
    },
    zhihu,
    adapters: adapterStatus(),
  });
});

app.get('/api/knowledge', (_req, res) => {
  res.json({
    categories: KNOWLEDGE_CATEGORIES,
    items: OFFICIAL_KNOWLEDGE_BASE,
    updatedAt: '2026-12-04',
  });
});

app.use('/api', searchRouter);
app.use('/api', accountRouter);
app.use('/api', hkmapRouter);
app.use('/api', zhidaRouter);
app.use('/api', retellRouter);
app.use('/api', hotRouter);
app.use('/api', refsRouter);
app.use('/api', ttsRouter);
app.use(tmapRouter);

// 未匹配的 /api/* 一律返回 JSON 404。
// 必须注册在 SPA 兜底（app.get('*')）之前，否则未命中的 API 路径会拿到 index.html，
// 前端 JSON.parse 会因为拿到 <!doctype 而抛错。
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'not_found' });
});

// 生产模式：托管 web/dist
const webDist = resolve(__dirname, '../../web/dist');
if (existsSync(webDist)) {
  app.use(express.static(webDist, { index: false, maxAge: '1h' }));

  const indexHtmlPath = join(webDist, 'index.html');

  /**
   * SPA 兜底页。
   *
   * 平台网关要求进入应用的每一个请求都带上 sharecode，
   * 所以这里把当前请求携带的分享码注入到 index.html 里：
   *   · 静态资源地址补上 sharecode → 浏览器加载 JS/CSS 时不会被网关拦下；
   *   · 额外注入 meta 标签 → 前端在地址栏被平台改写时仍有兜底来源。
   */
  app.get('*', (req, res) => {
    const share = shareQuery(req);
    if (!share) {
      res.sendFile(indexHtmlPath);
      return;
    }
    readFile(indexHtmlPath, 'utf8', (err, html) => {
      if (err) {
        res.sendFile(indexHtmlPath);
        return;
      }
      const patched = html
        .replace(
          /(["'])\/assets\/([^"']+)\1/g,
          (_m, quote: string, file: string) => `${quote}/assets/${file}${share}${quote}`,
        )
        .replace(
          '<head>',
          `<head>\n    <meta name="ph-sharecode" content="${shareCodeOf(req)}" />`,
        );
      res.type('html').send(patched);
    });
  });
}

// 显式绑定 0.0.0.0，确保容器 / 反向代理 / 平台网关可以访问
const server = app.listen(config.port, '0.0.0.0', () => {
  console.error(
    `[pixelharbour] resolved port=${config.port} env.PORT=${process.env.PORT ?? '<unset>'} ` +
      `envKeys=${Object.keys(process.env)
        .filter((k) => /PORT|PROXY|SANDBOX|DEPLOY|CLOUD|WBAPP|HOST/i.test(k))
        .sort()
        .join(',')}`,
  );
  console.log(`[pixelharbour] server listening on 0.0.0.0:${config.port} (${config.nodeEnv})`);
  console.log(`[pixelharbour] zhihu configured: ${hasZhihuKey ? 'yes' : 'no (public fallback)'}`);
  console.log(`[pixelharbour] map enabled: ${hasTmapKey ? 'yes' : 'no (list-only mode)'}`);

  // 启动后异步自检知乎凭据：/api/v1/quota 不消耗业务额度
  if (hasZhihuKey) {
    void checkZhihuQuota().then((r) => {
      console.log(
        `[pixelharbour] zhihu self-check: ${r.ok ? 'authorized' : 'failed'} — ${r.message}`,
      );
    });
  }
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
