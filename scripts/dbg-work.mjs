import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
const PORT = 9690;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--no-sandbox','--disable-gpu',`--remote-debugging-port=${PORT}`,'--user-data-dir='+process.env.TEMP+'/ph-w','about:blank']);
let ws, id = 0; const pend = new Map();
const send = (m,p={},s)=>new Promise((res,rej)=>{const i=++id;pend.set(i,{res,rej});ws.send(JSON.stringify({id:i,method:m,params:p,sessionId:s}));});
for (let i=0;i<60;i++){try{const r=await fetch(`http://127.0.0.1:${PORT}/json/version`);ws=new WebSocket((await r.json()).webSocketDebuggerUrl);break;}catch{await sleep(250);}}
await new Promise(r=>ws.onopen=r);
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const{res,rej}=pend.get(m.id);pend.delete(m.id);m.error?rej(new Error(JSON.stringify(m.error))):res(m.result);}};
const {targetId}=await send('Target.createTarget',{url:'about:blank'});
const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
const S=(m,p)=>send(m,p,sessionId);
await S('Page.enable');await S('Runtime.enable');
await S('Page.navigate',{url:'http://127.0.0.1:9201'});
await sleep(2400);
const js=async x=>{const r=await S('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return 'ERR '+(r.exceptionDetails.exception?.description||'').slice(0,200);return r.result?.value;};
await js("localStorage.clear();sessionStorage.clear();1"); await S('Page.reload'); await sleep(2200);
await js("document.querySelector('.start-screen')?.click();1"); await sleep(400);
await js(`(()=>{const e=[...document.querySelectorAll('.island')].find(x=>x.textContent.includes('来港工作'));e&&e.click()})()`); await sleep(250);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('下一步：查看条件矩阵'));b&&b.click()})()"); await sleep(700);
await js("(()=>{const b=document.querySelector('.ready .btn--ghost');b&&b.click();return 1})()"); await sleep(250);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('开始填情况'));b&&b.click()})()"); await sleep(700);
await js("(()=>{const b=document.querySelector('.ready .btn--ghost');b&&b.click();return 1})()"); await sleep(250);

console.log('sections after gen:');
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('生成备忘录'));b&&b.click()})()"); await sleep(1600);
console.log('tiers', await js("JSON.stringify([...document.querySelectorAll('.tier__sect')].map(e=>e.textContent.slice(0,24)))"));
console.log('answers', await js("JSON.stringify(Object.keys(JSON.parse(localStorage.getItem('pixelharbour:draft')||'{}').answers||{}))"));
chrome.kill();process.exit(0);
