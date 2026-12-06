/**
 * 趣味问答卡顿诊断：量化打开弹窗前后的帧率、长任务与 DOM 节点数。
 * 用法：node scripts/diag-quiz-perf.mjs [baseUrl]
 */
import { spawn } from 'node:child_process';
import os from 'node:os';
import { existsSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const BASE = process.argv[2] ?? 'http://127.0.0.1:8787';
const PORT = 9371;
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
  '--user-data-dir=' + (os.tmpdir() + '/ph-quiz-perf-' + Date.now()),
  '--window-size=1280,900', 'about:blank',
]);

let ws; let id = 0;
const pending = new Map();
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
  }
};
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable');
const js = async (expression) => {
  const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) return 'ERR ' + (r.exceptionDetails.exception?.description || '').slice(0, 240);
  return r.result?.value;
};
const goto = async () => { await S('Page.navigate', { url: BASE }); await sleep(2200); };

await goto();
await js('localStorage.clear(); sessionStorage.clear(); 1');
await goto();
await js("document.querySelector('.start-screen')?.click(); 1");
await sleep(500);
await js("document.querySelector('.onboard-skip')?.click(); 1");
await sleep(500);

await js(`(() => { window.__lt = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push(Math.round(e.duration)))).observe({ entryTypes: ['longtask'] }); } catch(e){} return 1 })()`);

const fps = (ms) => js(`(async () => {
  const t0 = performance.now(); let n = 0;
  await new Promise(res => { const tick = () => { n++; if (performance.now() - t0 < ${ms}) requestAnimationFrame(tick); else res(); }; requestAnimationFrame(tick); });
  return { frames: n, fps: Math.round(n * 1000 / (performance.now() - t0)) };
})()`);

const dom = () => js(`JSON.stringify({ nodes: document.querySelectorAll('*').length, scrollH: document.documentElement.scrollHeight })`);

console.log('BASE   ', JSON.stringify(await fps(1200)), await dom());
console.log('OPEN   ', await js(`(async () => {
  const b = document.querySelector('.quiz-entry .btn'); if (!b) return 'no button';
  const t0 = performance.now();
  b.click();
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  return { ms: Math.round(performance.now() - t0), dialog: !!document.querySelector('.quiz-hub') };
})()`));
const answer = () => js(`(async () => {
  const tabs = [...document.querySelectorAll('.quiz-hub__tabs button')];
  const p = tabs.find(x => /刷题|刷題|Practice/i.test(x.textContent)); p && p.click();
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const b = document.querySelector('.quiz-option'); if (!b) return 'no option';
  const t0 = performance.now(); b.click();
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const f = document.querySelector('.quiz-feedback strong');
  return { ms: Math.round(performance.now() - t0), ok: f && /正确|Correct/i.test(f.textContent), feedback: !!f };
})()`);

console.log('AFTER  ', JSON.stringify(await fps(1200)), await dom());
console.log('ANSWER1', await answer());
console.log('PATCH  ', await js(`(() => { const s=document.createElement('style'); s.id='ph-perf-patch';
  s.textContent='.quiz-backdrop{background:rgba(12,8,22,.88)!important;background-size:auto!important}.quiz-backdrop *{animation-play-state:paused!important}';
  document.head.appendChild(s); return 1 })()`));
console.log('AFTERPAT', JSON.stringify(await fps(1200)));
console.log('ANSWER2', await answer());
// 答对路径：会触发 App 级积分/徽章更新，用 React fiber 读取正确选项以复现最重的一条路径
console.log('CORRECT', await js(`(async () => {
  const tabs = [...document.querySelectorAll('.quiz-hub__tabs button')];
  const p = tabs.find(x => /刷题|刷題|Practice/i.test(x.textContent)); p && p.click();
  const start = [...document.querySelectorAll('.quiz-panel button')].find(b => /开始刷题|開始刷題|Start practice/.test(b.textContent));
  if (start) start.click();
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const card = document.querySelector('.quiz-card'); if (!card) return 'no card';
  const fk = Object.keys(card).find(k => k.startsWith('__reactFiber$'));
  let f = fk ? card[fk] : null, q = null;
  for (let i = 0; i < 8 && f; i++) { if (f.memoizedProps && f.memoizedProps.q && Number.isInteger(f.memoizedProps.q.answer)) { q = f.memoizedProps.q; break; } f = f.return; }
  if (!q) return 'no fiber question';
  const b = document.querySelectorAll('.quiz-option')[q.answer]; if (!b) return 'no option';
  const t0 = performance.now(); b.click();
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  return { ms: Math.round(performance.now() - t0), ok: !!document.querySelector('.quiz-feedback.is-correct') };
})()`));

// 题库 tab：300 题 details 的渲染成本
console.log('BANK   ', await js(`(async () => {
  const tabs = [...document.querySelectorAll('.quiz-hub__tabs button')];
  const b = tabs.find(x => x.textContent.includes('题库') || x.textContent.includes('題庫') || x.textContent.includes('Bank'));
  if (!b) return 'no bank tab';
  const t0 = performance.now(); b.click();
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  return { ms: Math.round(performance.now() - t0), items: document.querySelectorAll('.quiz-bank__item').length };
})()`));
console.log('AFTERBANK', JSON.stringify(await fps(1200)), await dom());
console.log('NODESBY ', await js(`JSON.stringify([...document.querySelectorAll('.app, .content-col, .pixel-world, .agent-panel, .dither-backdrop, .sidebar, .quiz-entry')].slice(0,12).map(e => [e.className.split(' ')[0], e.querySelectorAll('*').length]))`));
console.log('LONGTASK', await js('JSON.stringify(window.__lt.slice(0,20))'));
console.log('BACKDROP', await js(`(() => { const e = document.querySelector('.quiz-backdrop'); if (!e) return null; const s = getComputedStyle(e); return JSON.stringify({ bgImage: s.backgroundImage.slice(0,120), bgSize: s.backgroundSize }); })()`));

proc.kill();
process.exit(0);
