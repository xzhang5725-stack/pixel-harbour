/**
 * 地图加载诊断：真实浏览器打开结果页，抓取地图相关网络失败与控制台错误。
 * 用法：node scripts/diag-map.mjs [baseUrl]
 */
import { spawn } from 'node:child_process';
import os from 'node:os';
import { existsSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const BASE = process.argv[2] ?? 'http://127.0.0.1:8787';
const PORT = 9351;
const CHROME_CANDIDATES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
];
const chrome = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!chrome) throw new Error('未找到 Chrome / Edge');

const proc = spawn(chrome, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`,
  '--user-data-dir=' + (os.tmpdir() + '/pixelharbour-mapdiag-' + Date.now()),
  '--window-size=1280,1400', 'about:blank',
]);

let ws; let id = 0;
const pending = new Map();
const failed = [];
const badResponse = [];
const consoleErrors = [];
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const n = ++id;
  pending.set(n, { resolve, reject });
  ws.send(JSON.stringify({ id: n, method, params, sessionId }));
});
for (let i = 0; i < 60; i++) {
  try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) { ws = new WebSocket((await r.json()).webSocketDebuggerUrl); break; } } catch { /* wait */ }
  await sleep(300);
}
if (!ws) throw new Error('无法连接 DevTools');
await new Promise((r) => (ws.onopen = r));
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id); pending.delete(m.id);
    m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result);
  } else if (m.method === 'Network.loadingFailed') {
    const p = m.params;
    failed.push(`${p.errorText} ${p.blockedReason ?? ''} req=${p.requestId}`);
  } else if (m.method === 'Network.responseReceived') {
    const r = m.params.response;
    if (r.status >= 400 && /hkmap|maplibre|jsdelivr/.test(r.url)) badResponse.push(`${r.status} ${r.url.slice(0, 160)}`);
  } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    consoleErrors.push(m.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300));
  } else if (m.method === 'Runtime.exceptionThrown') {
    const d = m.params.exceptionDetails;
    consoleErrors.push((d.exception?.description ?? d.text ?? '').slice(0, 300));
  }
};
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable'); await S('Network.enable');
const evalJs = async (expression) => (await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
const clickSel = async (selector) => { await evalJs(`(() => { const e=document.querySelector(${JSON.stringify(selector)}); if(e) e.click(); return true; })()`); await sleep(400); };
const clickText = async (text) => { await evalJs(`(() => { const e=[...document.querySelectorAll('button')].find(x=>x.textContent&&x.textContent.includes(${JSON.stringify(text)})); if(e) e.click(); return true; })()`); await sleep(400); };

await S('Page.navigate', { url: BASE });
await sleep(2500);
await evalJs('localStorage.clear(); sessionStorage.clear();');
await S('Page.reload');
await sleep(2500);
await clickSel('.start-screen');
await sleep(400);
await clickSel('.island--travel');
await sleep(300);
await evalJs(`(() => { const m=document.querySelector('.island-map'); const b=m?.parentElement?.querySelector('button.btn--primary'); if(b) b.click(); return true; })()`);
await sleep(500);
await clickText('开始填情况');
await sleep(500);
for (let i = 0; i < 8; i++) {
  if (!await evalJs(`!!document.querySelector('.question-card')`)) break;
  await evalJs(`(() => { const opt=document.querySelector('.question-card .option'); if(opt){opt.click();return true;} const input=document.querySelector('.question-card input, .question-card textarea'); if(input){const setter=Object.getOwnPropertyDescriptor(input.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set; setter.call(input,'测试用户'); input.dispatchEvent(new Event('input',{bubbles:true})); return true;} return false; })()`);
  await clickText('下一步');
}
await clickSel('.screen__steps button:nth-child(4)');
await sleep(500);
await clickSel('.result-steps button:nth-child(5)');
await sleep(500);
await clickSel('#places > summary');
await sleep(1200);
// 结果页 -> 办理地点页
await clickSel('.result-step-checklist button:nth-child(3)');
await sleep(1000);
const before = await evalJs(`(() => ({
  url: location.href,
  mapPanel: !!document.querySelector('.map-panel'),
  canvas: document.querySelectorAll('.map-panel canvas').length,
  fallback: !!document.querySelector('.map-panel .map-fallback'),
  fallbackText: document.querySelector('.map-panel .map-fallback')?.innerText?.slice(0,300) ?? '',
  pixelFallback: !!document.querySelector('.pixel-map-fallback'),
  maplibre: typeof window.maplibregl,
}))()`);
console.log('=== 地图容器状态 ===');
console.log(JSON.stringify(before, null, 2));
await sleep(9000);
const after = await evalJs(`(() => ({
  canvas: document.querySelectorAll('.map-panel canvas').length,
  fallback: !!document.querySelector('.map-panel .map-fallback'),
  fallbackText: document.querySelector('.map-panel .map-fallback')?.innerText?.slice(0,300) ?? '',
  notice: document.querySelector('.map-panel .notice')?.innerText?.slice(0,300) ?? '',
  layers: document.querySelectorAll('.map-panel canvas').length,
}))()`);
console.log('=== 9 秒后状态 ===');
console.log(JSON.stringify(after, null, 2));
console.log('=== 网络失败 ===');
console.log([...new Set(failed)].slice(0, 40).join('\n') || '(none)');
console.log('=== 4xx/5xx ===');
console.log([...new Set(badResponse)].slice(0, 40).join('\n') || '(none)');
console.log('=== 控制台错误 ===');
console.log([...new Set(consoleErrors)].slice(0, 40).join('\n') || '(none)');
proc.kill('SIGKILL');
ws.close();
process.exit(0);
