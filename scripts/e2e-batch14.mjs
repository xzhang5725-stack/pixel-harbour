/** batch14 回归：移动端助手底部抽屉 / 问答弹窗可见 / 首页二级分页。 */
import { spawn } from 'node:child_process';
import os from 'node:os';
import { existsSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const BASE = process.argv[2] ?? 'http://127.0.0.1:8787';
const W = Number(process.argv[3] ?? 390), H = Number(process.argv[4] ?? 844);
const PORT = 9390;
const candidates = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
];
const chrome = candidates.find((p) => existsSync(p));
if (!chrome) throw new Error('未找到 Chrome / Edge');
const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, '--user-data-dir=' + (os.tmpdir() + '/ph-e2e-batch14-' + Date.now()),
  `--window-size=${W},${H}`, 'about:blank']);

let ws; let id = 0;
const pending = new Map();
const errors = [];
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const n = ++id; pending.set(n, { resolve, reject });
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
    const text = m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text ?? '';
    if (!/AbortError|signal is aborted|net::ERR_/i.test(text)) errors.push(text.slice(0, 300));
  }
};
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable');
await S('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: true });
const js = async (expression) => {
  const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) return 'ERR ' + (r.exceptionDetails.exception?.description || '').slice(0, 240);
  return r.result?.value;
};
const goto = async () => { await S('Page.navigate', { url: BASE }); await sleep(2000); };
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ' — ' + detail : ''}`); };
const obj = async (expr) => { const v = await js(expr); return typeof v === 'string' && v.startsWith('{') ? JSON.parse(v) : {}; };

await goto();
await js('localStorage.clear(); sessionStorage.clear(); 1');
await goto();
await js(`(() => { document.querySelector('.start-screen')?.click(); document.querySelector('.onboard-skip')?.click(); return 1; })()`);
await sleep(400);

// 1. 首页默认只显示地图页
const first = await obj(`JSON.stringify({
  plan: document.querySelector('.island-plan')?.getBoundingClientRect().height || 0,
  extras: document.querySelector('.island-extras')?.getBoundingClientRect().height || 0,
  pages: document.querySelectorAll('.island-pages button').length,
  next: !!document.querySelector('.island-map'),
})`);
check('首页第一页只显示地图与下一步', first.plan > 100 && first.extras === 0 && first.next, `plan=${first.plan} extras=${first.extras}`);
check('首页提供二级分页入口', first.pages === 2, `${first.pages} 个按钮`);

// 2. 切到第二页后工具与练习可见
await js(`(() => { const b=[...document.querySelectorAll('.island-pages button')][1]; b?.click(); return 1; })()`);
await sleep(300);
const second = await obj(`JSON.stringify({
  plan: document.querySelector('.island-plan')?.getBoundingClientRect().height || 0,
  extras: document.querySelector('.island-extras')?.getBoundingClientRect().height || 0,
  quiz: document.querySelector('.quiz-entry .btn')?.getBoundingClientRect().height || 0,
  kit: !!document.querySelector('.newcomer-kit'),
})`);
check('第二页显示问答、工具箱与小任务', second.extras > 100 && second.plan === 0 && second.quiz > 0 && second.kit, JSON.stringify(second));

// 3. 问答入口在窄屏可打开且弹窗可见
const modal = await js(`(async () => {
  const b=document.querySelector('.quiz-entry .btn'); b.scrollIntoView({block:'center'});
  const r=b.getBoundingClientRect();
  const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  b.click(); await new Promise(x=>requestAnimationFrame(()=>requestAnimationFrame(x)));
  const d=document.querySelector('.quiz-hub'); if(!d) return JSON.stringify({open:false});
  const q=d.getBoundingClientRect();
  return JSON.stringify({open:true, hit:!!hit?.closest('button'), x:Math.round(q.x), y:Math.round(q.y), w:Math.round(q.width), h:Math.round(q.height), vw:innerWidth, vh:innerHeight});
})()`);
const m = typeof modal === 'string' && modal.startsWith('{') ? JSON.parse(modal) : {};
check('问答按钮命中自身且弹窗打开', m.open && m.hit, JSON.stringify(m).slice(0, 110));
check('弹窗在手机视口内可见', m.open && m.x >= 0 && m.y >= 0 && m.x + m.w <= m.vw + 1 && m.h > 100, `${m.x},${m.y} ${m.w}×${m.h}`);
await js(`(() => { [...document.querySelectorAll('.quiz-hub button')].find(x=>x.textContent.includes('✕'))?.click(); return 1; })()`);
await sleep(300);

// 4. 助手窄屏为全宽底部抽屉，不跟随窗口坐标
await js(`(() => { document.querySelector('.agent-fab')?.click(); return 1; })()`);
await sleep(300);
const panel = await obj(`JSON.stringify((() => {
  const e=document.querySelector('.agent-panel'); if(!e) return {};
  const r=e.getBoundingClientRect(), s=getComputedStyle(e);
  return {w:Math.round(r.width),h:Math.round(r.height),bottom:Math.round(r.bottom),vw:innerWidth,vh:innerHeight,pos:s.position,inline:e.getAttribute('style')||''};
})())`);
check('助手面板宽度等于视口宽度', Math.abs(panel.w - panel.vw) <= 1, `${panel.w}/${panel.vw}`);
check('助手面板贴底且不超出视口', Math.abs(panel.bottom - panel.vh) <= 1 && panel.h <= panel.vh, `${panel.bottom}/${panel.vh}`);
check('助手不再使用内联绝对坐标', panel.inline === '' && panel.pos === 'fixed', JSON.stringify(panel).slice(0, 110));
await js(`(() => { [...document.querySelectorAll('.agent-panel button')].find(x=>x.textContent.includes('✕'))?.click(); return 1; })()`);
await sleep(200);

// 5. 文本不越过卡片边框
const overflow = await js(`JSON.stringify([...document.querySelectorAll('.panel, .quiz-entry, .phrase-cards, .notice, .npc-tip')].filter(e=>e.scrollWidth>e.clientWidth+2).length)`);
check('正文与词卡无横向溢出', Number(overflow) === 0, `${overflow} 处`);

// 6. 结果页「全部」：词卡文字不越框，问答弹窗同样可见（Portal 脱离隐藏容器）
await js(`(() => { document.querySelector('.screen__steps button:nth-child(4)')?.click(); return 1; })()`);
await sleep(900);
await js(`(() => { const b=[...document.querySelectorAll('.result-steps button')].find(x=>/全部|All/i.test(x.textContent||'')); b?.click(); return 1; })()`);
await sleep(600);
const result = await obj(`JSON.stringify({
  cards: document.querySelector('.phrase-cards')?.getBoundingClientRect().height || 0,
  quiz: document.querySelector('.quiz-entry .btn')?.getBoundingClientRect().height || 0,
  overflow: [...document.querySelectorAll('.phrase-cards, .phrase-cards *, .quiz-entry')].filter(e=>e.scrollWidth>e.clientWidth+2).length,
})`);
check('结果页全部视图含词卡与问答', result.cards > 100 && result.quiz > 0, JSON.stringify(result));
check('词卡与问答区无横向溢出', result.overflow === 0, `${result.overflow} 处`);
const resultModal = await js(`(async () => {
  document.querySelector('.quiz-entry .btn')?.click();
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const d=document.querySelector('.quiz-hub'); if(!d) return JSON.stringify({open:false});
  const r=d.getBoundingClientRect();
  return JSON.stringify({open:true,w:Math.round(r.width),h:Math.round(r.height)});
})()`);
const rm = typeof resultModal === 'string' && resultModal.startsWith('{') ? JSON.parse(resultModal) : {};
check('结果页问答弹窗可打开并可见', rm.open && rm.w > 100 && rm.h > 100, JSON.stringify(rm));

check('控制台无异常', errors.length === 0, errors.slice(0, 1).join(''));
const pass = results.filter((r) => r.ok).length;
console.log(`\n通过 ${pass}/${results.length}`);
proc.kill();
process.exit(pass === results.length ? 0 : 1);
