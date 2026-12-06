/** 移动端三处问题诊断：助手面板尺寸 / 问答入口命中 / 文字溢出。 */
import { spawn } from 'node:child_process';
import os from 'node:os';
import { existsSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const BASE = process.argv[2] ?? 'http://127.0.0.1:8787';
const PORT = 9389;
const candidates = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
];
const chrome = candidates.find((p) => existsSync(p));
if (!chrome) throw new Error('未找到 Chrome / Edge');
const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, '--user-data-dir=' + (os.tmpdir() + '/ph-diag-mobile-' + Date.now()),
  '--window-size=468,1074', 'about:blank']);

let ws; let id = 0;
const pending = new Map();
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
  }
};
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable');
const W = Number(process.argv[3] ?? 390), H = Number(process.argv[4] ?? 844);
await S('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: true });
const js = async (expression) => {
  const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) return 'ERR ' + (r.exceptionDetails.exception?.description || '').slice(0, 240);
  return r.result?.value;
};
const goto = async () => { await S('Page.navigate', { url: BASE }); await sleep(2000); };
const click = async (sel) => js(`(() => { const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return false; e.click(); return true; })()`);

await goto();
await js('localStorage.clear(); sessionStorage.clear(); 1');
await goto();
await click('.start-screen');
await click('.onboard-skip');

console.log('VIEWPORT', await js('JSON.stringify({w:innerWidth,h:innerHeight,dpr:devicePixelRatio})'));
console.log('FAB', await js(`JSON.stringify((() => { const e=document.querySelector('.agent-fab'); if(!e) return null; const r=e.getBoundingClientRect(),s=getComputedStyle(e); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),display:s.display,flex:s.flexDirection,inline:e.getAttribute('style')}; })())`));
await click('.agent-fab');
await sleep(400);
console.log('PANEL', await js(`JSON.stringify((() => { const e=document.querySelector('.agent-panel'); if(!e) return null; const r=e.getBoundingClientRect(),s=getComputedStyle(e); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),pos:s.position,left:s.left,top:s.top,right:s.right,bottom:s.bottom,z:s.zIndex,inline:e.getAttribute('style'),text:e.innerText.slice(0,160)}; })())`));
await js(`(() => { const b=[...document.querySelectorAll('.agent-panel button')].find(x=>x.textContent.includes('✕')); b && b.click(); return 1; })()`);
await sleep(300);

await js(`(() => { const b=[...document.querySelectorAll('.island-pages button')][1]; b && b.click(); return 1; })()`);
await sleep(300);
console.log('QUIZ BTN', await js(`JSON.stringify((() => { const e=document.querySelector('.quiz-entry .btn'); if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),hit:hit?hit.className||hit.tagName:null,disabled:e.disabled,opacity:getComputedStyle(e).opacity,pe:getComputedStyle(e).pointerEvents}; })())`));
console.log('CLICK QUIZ', await js(`(async () => { const e=document.querySelector('.quiz-entry .btn'); const t0=performance.now(); e.click(); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); return JSON.stringify({ms:Math.round(performance.now()-t0),dialog:!!document.querySelector('.quiz-hub'),body:document.body.className,overflow:document.body.style.overflow}); })()`));
console.log('MODAL', await js(`JSON.stringify((() => { const e=document.querySelector('.quiz-hub'); if(!e) return null; const r=e.getBoundingClientRect(),s=getComputedStyle(e); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),display:s.display,visibility:s.visibility,z:getComputedStyle(e.parentElement).zIndex}; })())`));
await js(`(() => { const b=[...document.querySelectorAll('.quiz-hub button')].find(x=>x.textContent.includes('✕')); b && b.click(); return 1; })()`);
await sleep(300);

console.log('OVERFLOW', await js(`JSON.stringify([...document.querySelectorAll('.panel, .quiz-entry, .phrase-cards, .phrase-cards__bar, .phrase-cards__cats, .phrase-cards__voices, .phrase-card, .npc-tip, .notice, .panel__sub')].filter(e=>e.scrollWidth>e.clientWidth+2).slice(0,20).map(e=>({cls:e.className.slice(0,60),sw:e.scrollWidth,cw:e.clientWidth,text:e.innerText.slice(0,70)})))`));
console.log('WIDE TEXT', await js(`JSON.stringify([...document.querySelectorAll('.phrase-cards *')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>W||r.right>W;}).slice(0,20).map(e=>({cls:String(e.className).slice(0,50),right:Math.round(e.getBoundingClientRect().right),text:e.innerText.slice(0,50)})))`));
proc.kill();
process.exit(0);
