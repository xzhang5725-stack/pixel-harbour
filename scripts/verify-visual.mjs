/** 视觉验收：截图找学校、结果页与像素金币场景。 */
import { spawn } from 'node:child_process';
import os from 'node:os';
import { mkdirSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const PORT = 9361;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, '--user-data-dir=' + os.tmpdir() + '/ph-visual-' + Date.now(),
  '--window-size=1280,1400', 'about:blank',
]);
let ws; let id = 0; const pending = new Map(); const jsErrors = [];
const send = (m, p = {}, s) => new Promise((res, rej) => {
  const n = ++id; pending.set(n, { res, rej });
  ws.send(JSON.stringify({ id: n, method: m, params: p, sessionId: s }));
});
for (let i = 0; i < 60; i++) {
  try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) { ws = new WebSocket((await r.json()).webSocketDebuggerUrl); break; } } catch { /* wait */ }
  await sleep(250);
}
await new Promise((r) => (ws.onopen = r));
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.exceptionThrown') {
    jsErrors.push('EXCEPTION ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || ''));
  }
  if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) {
    jsErrors.push('CONSOLE ' + m.params.type + ' ' + m.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
  }
  if (m.id && pending.has(m.id)) {
    const { res, rej } = pending.get(m.id); pending.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
  }
};
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable');
await S('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1400, deviceScaleFactor: 1, mobile: false });
const js = async (x) => (await S('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }))?.result?.value;
const click = async (x) => { await js(`(() => { const e=${x}; if(e) e.click(); return true; })()`); await sleep(350); };
const clickText = async (t) => click(`[...document.querySelectorAll('button')].find(x=>x.textContent&&x.textContent.includes(${JSON.stringify(t)}))`);
/** 语言切换：收敛为单个下拉按钮，点开后选第 n 项。 */
const setLang = async (n) => {
  await click(`document.querySelector('.langswitch__toggle')`);
  await click(`document.querySelectorAll('.langswitch__opt')[${n - 1}]`);
};
const assertAlive = async (tag) => {
  const state = await js(`(() => ({ boundary: !!document.querySelector('.ph-error-boundary'), detail: document.querySelector('.ph-error-boundary details pre')?.textContent || '' }))()`);
  if (state.boundary || jsErrors.length) {
    console.log('RUNTIME_ERROR', tag, JSON.stringify({ detail: state.detail, jsErrors: jsErrors.slice(-8) }));
    jsErrors.length = 0;
    if (state.boundary) throw new Error(`ErrorBoundary after ${tag}: ${state.detail}`);
  }
};
mkdirSync('scripts/_shots', { recursive: true });
const shot = async (n) => {
  const { data } = await S('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  writeFileSync(`scripts/_shots/${n}.png`, Buffer.from(data, 'base64'));
  console.log('shot', n);
};

await S('Page.navigate', { url: 'http://127.0.0.1:8787' }); await sleep(2200);
await shot('start');
await click(`document.querySelector('.start-screen')`);
await click(`document.querySelector('.onboard-skip')`);
await sleep(400);
await shot('hero');
// 新手工具箱：展开并截图
await click("document.querySelector('.newcomer-kit__toggle')");
await js("document.querySelector('.newcomer-kit')?.scrollIntoView()");
await sleep(400);
await shot('newcomer-kit');
await click(`document.querySelector('.scene-entry button')`);
await sleep(700);
await shot('scene');
await click(`document.querySelector('.pixel-world__zonebar button:last-child')`);
await sleep(400);
await shot('scene-zone2');
await click(`document.querySelector('.scene-modal .modal__head button')`);
await sleep(400);
await click(`document.querySelector('.island--study')`);
await click(`document.querySelector('.island--travel')`);
await click(`document.querySelector('.island-map')?.parentElement?.querySelector('button.btn--primary')`);
await clickText('开始填情况');
await clickText('准备好了');
for (let i = 0; i < 12; i++) {
  const picked = await js(`(() => { const o=[...document.querySelectorAll('.question-card .option, .question-card input')][0]; if(!o)return false; o.click(); return true; })()`);
  if (!picked) break;
  await clickText('下一步');
}
await clickText('生成备忘录');
await clickText('准备好了');
await sleep(1200);
await shot('result-checklist');
await click(`document.querySelector('.result-steps button:nth-child(5)')`);
await sleep(400);
await shot('result');
await js(`document.querySelector('.risk-list')?.scrollIntoView()`);
await sleep(400);
await shot('risk-cards');
await click(`document.querySelector('.trip__campus summary')`);
await js(`document.querySelector('.campus')?.scrollIntoView()`);
await sleep(400);
await shot('campus');
await js(`document.querySelector('.phrase-cards')?.scrollIntoView()`);
await sleep(400);
await shot('phrases');

// 交互自测：切换男声 → 真实鼠标点击发音 → 观察状态与错误提示
await click(`document.querySelector('.phrase-cards__voices button:nth-of-type(2)')`);
const playBox = await js(`(() => { const e=document.querySelector('.phrase-card__actions button'); if(!e) return null; const r=e.getBoundingClientRect(); if(!r.width) return null; return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`);
if (playBox) {
  await S('Input.dispatchMouseEvent', { type: 'mousePressed', x: playBox.x, y: playBox.y, button: 'left', clickCount: 1 });
  await S('Input.dispatchMouseEvent', { type: 'mouseReleased', x: playBox.x, y: playBox.y, button: 'left', clickCount: 1 });
} else {
  console.log('skip real-mouse click: no visible phrase play button');
}
await sleep(2500);
const speakState = await js(`(() => ({
  speaking: document.querySelectorAll('.phrase-card.is-speaking').length,
  button: document.querySelector('.phrase-card__actions button')?.innerText || '',
  error: document.querySelector('.phrase-cards .notice--warn')?.innerText || '',
  voice: document.querySelector('.phrase-cards__voices .btn--primary')?.innerText || ''
}))()`);
console.log('speak-state', JSON.stringify(speakState));
await shot('phrases-speaking');

// 三语自测：只看控件文案，不把粤语词条本身算作翻译残留
const uiText = `(() => [...document.querySelectorAll('.phrase-cards .panel__title, .phrase-cards .panel__sub, .phrase-cards__voicehint, .phrase-cards__bar button, .phrase-cards__voices button, .phrase-cards__cats button, .phrase-card__actions button')].map(e => e.textContent || '').join(' | '))()`;
await setLang(3);
await sleep(400);
await assertAlive('lang-en');
console.log('en-ui-cjk', JSON.stringify(await js(`(${uiText}).match(/[\\u3400-\\u9fff]+/g) || []`)));
await shot('phrases-en');
await setLang(2);
await sleep(400);
await assertAlive('lang-hant');
console.log('hant-ui-hans', JSON.stringify(await js(`(${uiText}).match(/[学国说语选问请这个来里远离价购团时间实现区页设备记录转关电网图话办处报额费]/g) || []`)));
await shot('phrases-hant');
await setLang(1);
await sleep(400);

await click(`document.querySelector('.recommend-panel .panel__head button')`);
await sleep(400);
await clickText('商科');
await clickText('硕士');
await js(`(() => { const e=document.querySelector('.study-search input'); const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; s.call(e,'香港城市大学'); e.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
await sleep(600);
await shot('study-finder');
// 深色皮肤对比截图
await js(`(() => {
  const raw = localStorage.getItem('pixelharbour:quest:v1');
  const q = raw ? JSON.parse(raw) : {};
  q.crafted = true; q.xp = 800;
  q.skins = ['classic','forest','ocean','sunset','night'];
  q.activeSkin = 'night';
  localStorage.setItem('pixelharbour:quest:v1', JSON.stringify(q));
  return true;
})()`);
await S('Page.navigate', { url: 'http://127.0.0.1:8787' }); await sleep(1800);
await click(`document.querySelector('.start-screen')`);
await sleep(300);
await click(`document.querySelector('.onboard-skip')`);
await sleep(400);
await shot('skin-night');


chrome.kill('SIGKILL');
process.exit(0);
