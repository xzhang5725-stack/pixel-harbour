/**
 * 局部截图脚本（Chrome DevTools Protocol，无第三方依赖）。
 *
 * 用法：node scripts/shot-region.mjs <url> <selector> <outName> [width] [height]
 * 用于对特定区块（背包格 / 行走进度条 / 地图面板）做高分辨率局部取证。
 */
import { spawn } from 'node:child_process';
import os from 'node:os';

import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const [url, selector, outName, width = '1100', height = '900', clickSel = '', mode = 'memo'] =
  process.argv.slice(2);
if (!url || !selector || !outName) {
  console.error(
    '用法：node scripts/shot-region.mjs <url> <selector> <outName> [w] [h] [clickSelector] [memo|questions]',
  );
  process.exit(1);
}

const OUT = new URL('../docs/e2e/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const PORT = 9345;

const CHROME_CANDIDATES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
];

function findChrome() {
  for (const c of CHROME_CANDIDATES) if (existsSync(c)) return c;
  throw new Error('未找到 Chrome / Edge');
}

mkdirSync(OUT, { recursive: true });
const chrome = spawn(findChrome(), [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`,
  // 同上：profile 放系统临时目录，不落在项目里
  '--user-data-dir=' + os.tmpdir() + '/pixelharbour-shot-profile',
  `--window-size=${width},${height}`,
  'about:blank',
]);

let ws;
let msgId = 0;
const pending = new Map();

function send(method, params = {}, sessionId) {
  const id = ++msgId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
}

async function connect() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      const info = await res.json();
      return info.webSocketDebuggerUrl;
    } catch {
      await sleep(300);
    }
  }
  throw new Error('无法连接 Chrome DevTools');
}

ws = new WebSocket(await connect());
await new Promise((r) => (ws.onopen = r));
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  }
};

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);

await S('Page.enable');
await S('Runtime.enable');

await S('Page.navigate', { url });
await sleep(2600);

// 允许脚本注入的步骤：先选岛 → 进矩阵 → 进问答 → 生成备忘录
async function evalJs(expression) {
  const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  return r.result?.value;
}
async function click(text, tag = 'button') {
  const ok = await evalJs(`(() => {
    const els = [...document.querySelectorAll(${JSON.stringify(tag)})];
    const el = els.find(e => e.textContent && e.textContent.includes(${JSON.stringify(text)}));
    if (!el) return false; el.click(); return true;
  })()`);
  await sleep(800);
  return ok;
}

await evalJs(`(async () => {
  try { localStorage.clear(); } catch {}
  try {
    if (window.indexedDB) {
      await new Promise((resolve) => {
        const req = indexedDB.deleteDatabase('pixelharbour');
        req.onsuccess = req.onerror = req.onblocked = () => resolve();
      });
    }
  } catch {}
  return true;
})()`);
await S('Page.navigate', { url });
await sleep(2000);

async function clickIsland(sel) {
  const ok = await evalJs(`(() => {
    const el = document.querySelector(${JSON.stringify(sel)});
    if (!el) return false; el.click(); return true;
  })()`);
  await sleep(800);
  return ok;
}

/** 轮询等待选择器出现（线上站点首屏加载比本地慢，固定 sleep 不可靠）。 */
async function waitFor(sel, tries = 30, gap = 500) {
  for (let i = 0; i < tries; i++) {
    const ok = await evalJs(`!!document.querySelector(${JSON.stringify(sel)})`);
    if (ok) return true;
    await sleep(gap);
  }
  return false;
}

await waitFor('.island--study');
console.log('  · island found:', await evalJs(`!!document.querySelector('.island--study')`));
console.log('  · island click:', await clickIsland('.island--study'));
await clickIsland('.island--travel');
console.log('  · islands clicked →', await evalJs(`(document.body.innerText.match(/已选 \\d+ \\/ \\d+/) || ['<none>'])[0]`));
console.log('  · selected →', await evalJs(`JSON.stringify([...document.querySelectorAll('.island--selected')].map(e=>e.className))`));
await click('下一步：查看条件矩阵');
await waitFor('.digest-tab');
console.log('  · matrix entered');
console.log('  · body:', (await evalJs('document.body.innerText')).slice(0, 200).replace(/\n+/g, ' | '));
if (mode === 'matrix') {
  // 矩阵页：切到「来港学习」标签以展示含地图的身份证区块
  await click('来港学习', '.digest-tab');
  // 等 OSM 叠加层加载完成
  for (let i = 0; i < 20; i++) {
    await sleep(700);
    const note = await evalJs(
      `(document.body.innerText.match(/OSM 叠加：\\d+ 个要素/) || [''])[0]`,
    );
    if (note) {
      console.log('  ·', note);
      break;
    }
  }
  // 等地图瓦片渲染完成（canvas 出现且不再显示「加载中」）
  // 线上沙箱首次拉取地政总署矢量瓦片较慢，这里给足 60 次 × 1.2s 的等待。
  for (let i = 0; i < 60; i++) {
    await sleep(1200);
    const ready = await evalJs(
      `(() => {
        const c = document.querySelector('.maplibregl-canvas');
        const txt = document.body.innerText;
        return !!(c && !txt.includes('官方地图加载中') && !txt.includes('正在加载官方矢量瓦片'));
      })()`,
    );
    if (ready) {
      console.log('  · map canvas ready');
      break;
    }
  }
  await sleep(2500);
  console.log('  · tabs:', JSON.stringify(await evalJs(`[...document.querySelectorAll('.digest-tab')].map(b=>b.textContent.trim())`)));
  console.log('  · panes:', JSON.stringify(await evalJs(`[...document.querySelectorAll('.digest-pane__title')].map(b=>b.textContent.trim())`)));
  console.log('  · map-panel:', await evalJs(`!!document.querySelector('.map-panel')`));
} else {
  await click('我已看完矩阵，填写我的情况');
  await sleep(600);
  if (mode !== 'questions') {
    await click('你用什么证件赴港');
    await click('港澳通行证', '.question-card .option');
    await sleep(300);
    await click('生成备忘录');
    await sleep(1800);
  }
}

if (clickSel) {
  await evalJs(`(() => {
    const el = document.querySelector(${JSON.stringify(clickSel)});
    if (el) { el.scrollIntoView({ block: 'center' }); el.click(); }
    return !!el;
  })()`);
  await sleep(600);
}

const box = await evalJs(`(() => {
  const el = document.querySelector(${JSON.stringify(selector)});
  if (!el) return null;
  el.scrollIntoView({ block: 'center' });
  const r = el.getBoundingClientRect();
  // captureScreenshot 的 clip 用文档坐标，需要加上滚动偏移
  return {
    x: r.x + window.scrollX,
    y: r.y + window.scrollY,
    width: r.width,
    height: r.height,
  };
})()`);
if (!box) {
  console.error('未找到选择器：', selector);
  ws.close(); chrome.kill(); process.exit(2);
}
await sleep(500);

// 截图前再设定像素密度，保证局部图清晰
await S('Emulation.setDeviceMetricsOverride', {
  width: Number(width), height: Number(height), deviceScaleFactor: 2, mobile: false,
});
await sleep(700);

const { data } = await S('Page.captureScreenshot', {
  format: 'png',
  clip: { x: box.x, y: box.y, width: box.width, height: box.height, scale: 2 },
});
writeFileSync(OUT + outName + '.png', Buffer.from(data, 'base64'));
console.log('📸', outName + '.png', `(${Math.round(box.width)}×${Math.round(box.height)})`);

ws.close();
chrome.kill();
process.exit(0);
