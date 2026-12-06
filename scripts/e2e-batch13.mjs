/**
 * batch13 回归：趣味问答打开 / 答题 / 题库的流畅性修复。
 * 用法：node scripts/e2e-batch13.mjs [baseUrl]
 */
import { spawn } from 'node:child_process';
import os from 'node:os';
import { existsSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const BASE = process.argv[2] ?? 'http://127.0.0.1:8787';
const PORT = 9382;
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
  '--user-data-dir=' + (os.tmpdir() + '/ph-e2e-batch13-' + Date.now()),
  '--window-size=1280,900', 'about:blank',
]);

let ws; let id = 0;
const pending = new Map();
const errors = [];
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
  } else if (m.method === 'Runtime.exceptionThrown') {
    const d = m.params.exceptionDetails;
    const text = d.exception?.description ?? d.text ?? '';
    if (!/AbortError|signal is aborted|net::ERR_/i.test(text)) errors.push(text.slice(0, 300));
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
const goto = async () => { await S('Page.navigate', { url: BASE }); await sleep(2000); };
const clickSel = async (selector) => {
  const ok = await js(`(() => { const e=document.querySelector(${JSON.stringify(selector)}); if(!e) return false; e.click(); return true; })()`);
  await sleep(300);
  return ok;
};
const clickText = async (text, selector = 'button') => {
  const ok = await js(`(() => { const e=[...document.querySelectorAll(${JSON.stringify(selector)})].find(x=>x.textContent&&x.textContent.includes(${JSON.stringify(text)})); if(!e)return false; e.click(); return true; })()`);
  await sleep(300);
  return ok;
};

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ' — ' + detail : ''}`); };

await goto();
await js('localStorage.clear(); sessionStorage.clear(); 1');
await goto();
await clickSel('.start-screen');
await clickSel('.onboard-skip');

// 1. 打开弹窗：冻结背景、替换全屏锥形渐变遮罩
await clickSel('.quiz-entry .btn');
const openState = await js(`(() => {
  const e = document.querySelector('.quiz-backdrop'); if (!e) return null;
  const s = getComputedStyle(e);
  return JSON.stringify({
    cls: document.body.classList.contains('is-quiz-open'),
    overflow: document.body.style.overflow,
    bg: s.backgroundImage,
    dither: getComputedStyle(document.querySelector('.dither-backdrop')).visibility,
    dialog: !!document.querySelector('.quiz-hub'),
  });
})()`);
const st = openState && openState.startsWith('{') ? JSON.parse(openState) : {};
check('弹窗打开并冻结背景滚动', st.dialog && st.cls && st.overflow === 'hidden', `${st.cls}/${st.overflow}`);
check('背景重型图层暂停绘制', st.dither === 'hidden', String(st.dither));
check('遮罩不再使用全屏锥形渐变', !/conic/i.test(st.bg ?? ''), String(st.bg).slice(0, 60));

// 2. 题库按需渲染：每类 20 题，展开后增至 40 题/类
await clickText('题库', '.quiz-hub__tabs button');
const bankBefore = await js(`document.querySelectorAll('.quiz-bank__item').length`);
check('题库默认只渲染 120 项而非 300 项', bankBefore === 120, `${bankBefore} 项`);
await clickSel('.quiz-bank__more');
const bankAfter = await js(`document.querySelectorAll('.quiz-bank__item').length`);
check('可按需展开更多题目', bankAfter > bankBefore, `${bankBefore} → ${bankAfter}`);

// 3. 关闭弹窗后恢复背景
await clickSel('.quiz-hub .modal__head button');
const closed = await js(`JSON.stringify({ cls: document.body.classList.contains('is-quiz-open'), overflow: document.body.style.overflow, dither: getComputedStyle(document.querySelector('.dither-backdrop')).visibility })`);
const cl = JSON.parse(closed);
check('关闭后解除冻结', !cl.cls && cl.overflow === '' && cl.dither !== 'hidden', JSON.stringify(cl));

// 4. 答对路径：反馈即时出现，统计同步更新
await clickSel('.quiz-entry .btn');
const correct = await js(`(async () => {
  const card = document.querySelector('.quiz-card'); if (!card) return 'no card';
  const fk = Object.keys(card).find(k => k.startsWith('__reactFiber$'));
  let f = fk ? card[fk] : null, q = null;
  for (let i = 0; i < 8 && f; i++) { if (f.memoizedProps && f.memoizedProps.q && Number.isInteger(f.memoizedProps.q.answer)) { q = f.memoizedProps.q; break; } f = f.return; }
  if (!q) return 'no fiber question';
  const b = document.querySelectorAll('.quiz-option')[q.answer]; if (!b) return 'no option';
  b.click();
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  return JSON.stringify({ feedback: !!document.querySelector('.quiz-feedback.is-correct'), stats: document.querySelector('.quiz-hub__stats').innerText.replace(/\\s+/g, ' ') });
})()`);
const cr = correct && correct.startsWith('{') ? JSON.parse(correct) : {};
check('答对后反馈即时显示', cr.feedback === true, String(correct).slice(0, 120));
check('答对后统计同步更新', /答对\s*1/.test(cr.stats ?? ''), String(cr.stats).slice(0, 90));
check('控制台无异常', errors.length === 0, errors.slice(0, 2).join(' | '));

console.log(`\n通过 ${results.filter((r) => r.ok).length}/${results.length}`);
proc.kill();
process.exit(results.every((r) => r.ok) ? 0 : 1);
