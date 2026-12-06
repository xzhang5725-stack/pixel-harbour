import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { writeFileSync } from 'node:fs';
const PORT = 9630;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--no-sandbox','--disable-gpu','--hide-scrollbars',`--remote-debugging-port=${PORT}`,'--user-data-dir='+process.env.TEMP+'/ph-lm2','about:blank']);
let ws, id = 0; const pend = new Map();
const send = (m,p={},s)=>new Promise((res,rej)=>{const i=++id;pend.set(i,{res,rej});ws.send(JSON.stringify({id:i,method:m,params:p,sessionId:s}));});
for (let i=0;i<60;i++){try{const r=await fetch(`http://127.0.0.1:${PORT}/json/version`);ws=new WebSocket((await r.json()).webSocketDebuggerUrl);break;}catch{await sleep(250);}}
await new Promise(r=>ws.onopen=r);
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const{res,rej}=pend.get(m.id);pend.delete(m.id);m.error?rej(new Error(JSON.stringify(m.error))):res(m.result);}};
const {targetId}=await send('Target.createTarget',{url:'about:blank'});
const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
const S=(m,p)=>send(m,p,sessionId);
await S('Page.enable');await S('Runtime.enable');
await S('Emulation.setDeviceMetricsOverride',{width:760,height:340,deviceScaleFactor:2,mobile:false});
await S('Page.navigate',{url:'http://127.0.0.1:9200'});
await sleep(2200);
const js=async x=>{const r=await S('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return 'ERR '+(r.exceptionDetails.exception?.description||'').slice(0,200);return r.result?.value;};
// 直接克隆页面里已渲染的地标 SVG，放大排成一行
console.log(await js(`(()=>{
  const src=[...document.querySelectorAll('.landmark-strip__item')];
  if(!src.length) return 'no landmarks';
  const box=document.createElement('div');
  box.style.cssText='position:fixed;inset:0;z-index:99999;background:#f8efd9;display:flex;gap:10px;align-items:center;justify-content:center;padding:10px';
  src.forEach(it=>{const c=it.cloneNode(true);c.style.cssText='background:#fff;border:2px solid #0f0a1a;padding:6px';const svg=c.querySelector('svg');if(svg){svg.setAttribute('width','96');svg.setAttribute('height','96');}box.appendChild(c);});
  document.body.appendChild(box);
  return 'ok '+src.length;
})()`));
await sleep(600);
const {data}=await S('Page.captureScreenshot',{format:'png'});
writeFileSync('shots-v3/lm-row.png',Buffer.from(data,'base64'));
console.log('shot');
chrome.kill();process.exit(0);
