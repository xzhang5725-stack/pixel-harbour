import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { writeFileSync } from 'node:fs';
const PORT = 9580;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`,
  '--user-data-dir=' + process.env.TEMP + '/ph-dbg2', 'about:blank',
]);
let ws, id = 0; const pend = new Map();
const send = (m, p = {}, s) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method: m, params: p, sessionId: s })); });
for (let i = 0; i < 60; i++) { try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); ws = new WebSocket((await r.json()).webSocketDebuggerUrl); break; } catch { await sleep(250); } }
await new Promise((r) => (ws.onopen = r));
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } };
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable');
await S('Page.navigate', { url: 'http://127.0.0.1:9200' });
await sleep(2500);
const js = async (x) => { const r = await S('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return 'ERR ' + (r.exceptionDetails.exception?.description || '').slice(0, 300); return r.result?.value; };
await js("document.querySelector('.start-screen')?.click();1"); await sleep(500);
await js("document.querySelector('.island')?.click();1"); await sleep(300);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('下一步：查看条件矩阵'));b&&b.click()})()"); await sleep(700);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('我已看完矩阵'));b&&b.click()})()"); await sleep(700);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('生成备忘录'));b&&b.click()})()"); await sleep(1500);
console.log('cats:', await js("JSON.stringify([...document.querySelectorAll('.board__cat')].map(c=>c.textContent))"));
console.log('rows:', await js("document.querySelectorAll('.tray__row').length"));
console.log('rowTitles:', await js("JSON.stringify([...document.querySelectorAll('.tray__title')].map(t=>t.textContent))"));
console.log('mustBadges:', await js("document.querySelectorAll('.tray__must').length"));
console.log('packItems total:', await js("document.querySelectorAll('.pack__slot').length"));
chrome.kill(); process.exit(0);
