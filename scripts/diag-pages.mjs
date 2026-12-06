import { spawn } from 'node:child_process';
import { WebSocket } from 'ws';

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--remote-debugging-port=9333', '--no-sandbox', '--disable-gpu', 'about:blank',
], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 2500));
const targets = await (await fetch('http://127.0.0.1:9333/json')).json();
const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
await new Promise(r => ws.on('open', r));
let id = 0; const pending = new Map();
ws.on('message', (d) => { const m = JSON.parse(d.toString()); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate', { url: 'https://xzhang5725-stack.github.io/pixel-harbour/' });
await new Promise(r => setTimeout(r, 3500));
const js = async (e) => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result?.value; };
console.log('META', await js(`document.querySelector('meta[name=ph-sharecode]')?.content`));
console.log('FETCH', JSON.stringify(await js(`(async()=>{try{const r=await fetch('https://pixel-harbour-66652.app.workbuddy.host/api/health?sharecode=N4P4IEBDNX');return {status:r.status,ok:r.ok};}catch(e){return {error:String(e)};}})()`)));
console.log('TTS', JSON.stringify(await js(`(async()=>{try{const r=await fetch('https://pixel-harbour-66652.app.workbuddy.host/api/tts?text=%E4%BD%A0%E5%A5%BD&voice=hiumaan&sharecode=N4P4IEBDNX');const b=await r.blob();return {status:r.status,type:r.headers.get('content-type'),size:b.size};}catch(e){return {error:String(e)};}})()`)));
ws.close(); chrome.kill(); process.exit(0);
