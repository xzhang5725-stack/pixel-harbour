import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { writeFileSync } from 'node:fs';
const PORT = 9600;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--no-sandbox','--disable-gpu','--hide-scrollbars',`--remote-debugging-port=${PORT}`,'--user-data-dir='+process.env.TEMP+'/ph-shot','about:blank']);
let ws, id = 0; const pend = new Map(); const errs=[];
const send = (m,p={},s)=>new Promise((res,rej)=>{const i=++id;pend.set(i,{res,rej});ws.send(JSON.stringify({id:i,method:m,params:p,sessionId:s}));});
for (let i=0;i<60;i++){try{const r=await fetch(`http://127.0.0.1:${PORT}/json/version`);ws=new WebSocket((await r.json()).webSocketDebuggerUrl);break;}catch{await sleep(250);}}
await new Promise(r=>ws.onopen=r);
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const{res,rej}=pend.get(m.id);pend.delete(m.id);m.error?rej(new Error(JSON.stringify(m.error))):res(m.result);}else if(m.method==='Runtime.exceptionThrown'){errs.push((m.params.exceptionDetails.exception?.description||'').slice(0,200));}};
const {targetId}=await send('Target.createTarget',{url:'about:blank'});
const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
const S=(m,p)=>send(m,p,sessionId);
await S('Page.enable');await S('Runtime.enable');
await S('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
await S('Page.navigate',{url:'http://127.0.0.1:9200'});
await sleep(2800);
const js=async x=>{const r=await S('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return 'ERR '+(r.exceptionDetails.exception?.description||'').slice(0,200);return r.result?.value;};
const shot=async(n)=>{const{data}=await S('Page.captureScreenshot',{format:'png'});writeFileSync(`shots-v3/${n}.png`,Buffer.from(data,'base64'));console.log('shot',n);};
await js(`(async()=>{
  localStorage.clear(); sessionStorage.clear();
  try{ indexedDB.deleteDatabase('pixelharbour'); }catch(e){}
  return 1;
})()`);
await S('Page.reload'); await sleep(2400);
await shot('v1-start');
await js("document.querySelector('.start-screen')?.click();1"); await sleep(900);
await shot('v2-island');
// 只截岛屿卡片区域，便于核对三卡对齐与道具外观
await js("document.querySelector('.island-map')?.scrollIntoView({block:'center'});1"); await sleep(600);
const box = await js("(()=>{const r=document.querySelector('.island-map')?.getBoundingClientRect();return r?JSON.stringify({x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height)}):'none'})()");
console.log('island box', box);
if (box !== 'none') {
  const b = JSON.parse(box);
  const { data } = await S('Page.captureScreenshot', {
    format: 'png',
    clip: { x: b.x, y: b.y, width: b.width, height: Math.min(b.height, 900), scale: 1 },
    captureBeyondViewport: true,
  });
  writeFileSync('shots-v3/v2-cards.png', Buffer.from(data, 'base64'));
  console.log('shot v2-cards');
}
console.log('actor?', await js("document.querySelectorAll('.anim-actor').length"), 'caption', await js("document.querySelector('.anim-scene__caption')?.textContent"));
await js("document.querySelector('.island')?.click();1"); await sleep(400);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('下一步：查看条件矩阵'));b&&b.click()})()"); await sleep(800);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('我已看完矩阵'));b&&b.click()})()"); await sleep(800);
await shot('v3-question');
console.log('drawer', await js("!!document.querySelector('.pdrawer')"));
console.log('scrollH q', await js("document.documentElement.scrollHeight"));
await js("localStorage.setItem('pixelharbour:quest:v1',JSON.stringify({xp:260,collected:[],unlocked:['first-island','crafted'],crafted:false}));1");
console.log('errs', errs.slice(0,3));
chrome.kill();process.exit(0);
