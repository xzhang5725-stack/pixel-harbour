import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { writeFileSync } from 'node:fs';
const PORT = 9720;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--no-sandbox','--disable-gpu','--hide-scrollbars',`--remote-debugging-port=${PORT}`,'--user-data-dir='+process.env.TEMP+'/ph-lang','about:blank']);
let ws, id = 0; const pend = new Map(); const errs=[];
const send = (m,p={},s)=>new Promise((res,rej)=>{const i=++id;pend.set(i,{res,rej});ws.send(JSON.stringify({id:i,method:m,params:p,sessionId:s}));});
for (let i=0;i<60;i++){try{const r=await fetch(`http://127.0.0.1:${PORT}/json/version`);ws=new WebSocket((await r.json()).webSocketDebuggerUrl);break;}catch{await sleep(250);}}
await new Promise(r=>ws.onopen=r);
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const{res,rej}=pend.get(m.id);pend.delete(m.id);m.error?rej(new Error(JSON.stringify(m.error))):res(m.result);}else if(m.method==='Runtime.exceptionThrown'){errs.push((m.params.exceptionDetails.exception?.description||'').slice(0,140));}};
const {targetId}=await send('Target.createTarget',{url:'about:blank'});
const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
const S=(m,p)=>send(m,p,sessionId);
await S('Page.enable');await S('Runtime.enable');
await S('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
await S('Page.navigate',{url:'http://127.0.0.1:9201'});
await sleep(2400);
const js=async x=>{const r=await S('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return 'ERR '+(r.exceptionDetails.exception?.description||'').slice(0,180);return r.result?.value;};
await js("localStorage.clear();sessionStorage.clear();1"); await S('Page.reload'); await sleep(2200);
await js("document.querySelector('.start-screen')?.click();1"); await sleep(600);

const readNav = async () => js("JSON.stringify([...document.querySelectorAll('.screen__step')].map(e=>e.textContent.trim()))");
console.log('zh-Hans', await readNav());
await js("document.querySelectorAll('.langswitch__btn')[1].click();1"); await sleep(500);
console.log('zh-Hant', await readNav());
console.log('lang attr', await js("document.documentElement.lang"), 'body class', await js("document.body.className"));
await js("document.querySelectorAll('.langswitch__btn')[2].click();1"); await sleep(500);
console.log('en', await readNav());
await js("document.querySelectorAll('.langswitch__btn')[0].click();1"); await sleep(400);
console.log('back', await readNav());

// 助手拖动
const before = await js("(()=>{const b=document.querySelector('.agent-fab').getBoundingClientRect();return JSON.stringify({x:Math.round(b.x),y:Math.round(b.y)})})()");
await S('Input.dispatchMouseEvent',{type:'mousePressed',x:1360,y:930,button:'left',clickCount:1});
await S('Input.dispatchMouseEvent',{type:'mouseMoved',x:1200,y:700,button:'left'});
await S('Input.dispatchMouseEvent',{type:'mouseMoved',x:1000,y:520,button:'left'});
await S('Input.dispatchMouseEvent',{type:'mouseReleased',x:1000,y:520,button:'left'});
await sleep(400);
const after = await js("(()=>{const b=document.querySelector('.agent-fab').getBoundingClientRect();return JSON.stringify({x:Math.round(b.x),y:Math.round(b.y)})})()");
console.log('fab before', before, 'after', after);
console.log('fab saved', await js("localStorage.getItem('pixelharbour:fab-pos')"));
console.log('errs', errs.slice(0,2));
const {data}=await S('Page.captureScreenshot',{format:'png'});writeFileSync('shots-v3/v4-lang.png',Buffer.from(data,'base64'));
chrome.kill();process.exit(0);
