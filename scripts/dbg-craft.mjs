import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { writeFileSync } from 'node:fs';
const PORT = 9590;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`,
  '--user-data-dir=' + process.env.TEMP + '/ph-craft2', 'about:blank',
]);
let ws, id = 0; const pend = new Map(); const errs = [];
const send = (m, p = {}, s) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method: m, params: p, sessionId: s })); });
for (let i = 0; i < 60; i++) { try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); ws = new WebSocket((await r.json()).webSocketDebuggerUrl); break; } catch { await sleep(250); } }
await new Promise((r) => (ws.onopen = r));
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); }
  else if (m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception?.description || '').slice(0, 200));
};
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable');
await S('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
await S('Page.navigate', { url: 'http://127.0.0.1:9200' });
await sleep(2600);
const js = async (x) => { const r = await S('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return 'ERR ' + (r.exceptionDetails.exception?.description || '').slice(0, 300); return r.result?.value; };
const shot = async (n) => { const { data } = await S('Page.captureScreenshot', { format: 'png' }); writeFileSync(`shots-v3/${n}.png`, Buffer.from(data, 'base64')); console.log('shot', n); };

await js("localStorage.removeItem('pixelharbour:quest:v1');1");
await S('Page.reload'); await sleep(2400);
await js("document.querySelector('.start-screen')?.click();1"); await sleep(500);
await js("(()=>{const e=document.querySelector('.island');e&&e.click()})()"); await sleep(300);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('下一步：查看条件矩阵'));b&&b.click()})()"); await sleep(700);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('我已看完矩阵'));b&&b.click()})()"); await sleep(700);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('生成备忘录'));b&&b.click()})()"); await sleep(1500);
await shot('c1-board');

await js("(()=>{const c=[...document.querySelectorAll('.board__cat')].find(x=>x.textContent.startsWith('必办'));c&&c.click()})()"); await sleep(400);
await js("(()=>{const b=document.querySelector('.tray__more');b&&b.click()})()"); await sleep(400);
console.log('rows', await js("document.querySelectorAll('.tray__row').length"));
await js("[...document.querySelectorAll('.tray__take')].forEach(b=>b.click());1"); await sleep(800);
console.log('ready', await js("!!document.querySelector('.craft.is-ready')"), 'sub', await js("document.querySelector('.craft__sub')?.textContent"));
await shot('c2-ready');
console.log('craft', await js("(()=>{const b=document.querySelector('.craft__btn');if(!b||b.disabled)return 'disabled';b.click();return 'ok'})()"));
await sleep(900);
console.log('award', await js("!!document.querySelector('.craft__award')"), 'toast', await js("document.querySelector('.ach-toast strong')?.textContent"));
console.log('xp', await js("document.querySelector('.topbar .xp')?.textContent"));
await shot('c3-crafted');
console.log('scrollH', await js("document.documentElement.scrollHeight"));
console.log('errs', errs.slice(0, 3));
chrome.kill(); process.exit(0);
