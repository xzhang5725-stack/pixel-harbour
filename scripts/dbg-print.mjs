import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
const PORT = 9730;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--no-sandbox','--disable-gpu','--hide-scrollbars',`--remote-debugging-port=${PORT}`,'--user-data-dir='+process.env.TEMP+'/ph-print','about:blank']);
let ws, id = 0; const pend = new Map();
const send = (m,p={},s)=>new Promise((res,rej)=>{const i=++id;pend.set(i,{res,rej});ws.send(JSON.stringify({id:i,method:m,params:p,sessionId:s}));});
for (let i=0;i<60;i++){try{const r=await fetch(`http://127.0.0.1:${PORT}/json/version`);ws=new WebSocket((await r.json()).webSocketDebuggerUrl);break;}catch{await sleep(250);}}
await new Promise(r=>ws.onopen=r);
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const{res,rej}=pend.get(m.id);pend.delete(m.id);m.error?rej(new Error(JSON.stringify(m.error))):res(m.result);}};
const {targetId}=await send('Target.createTarget',{url:'about:blank'});
const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
const S=(m,p)=>send(m,p,sessionId);
await S('Page.enable');await S('Runtime.enable');
await S('Emulation.setDeviceMetricsOverride',{width:1200,height:1400,deviceScaleFactor:1,mobile:false});
await S('Page.navigate',{url:'http://127.0.0.1:9201'});
await sleep(2400);
const js=async x=>{const r=await S('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return 'ERR '+(r.exceptionDetails.exception?.description||'').slice(0,180);return r.result?.value;};
await js("localStorage.clear();sessionStorage.clear();1"); await S('Page.reload'); await sleep(2200);
await js("document.querySelector('.start-screen')?.click();1"); await sleep(400);
await js(`(()=>{const e=[...document.querySelectorAll('.island')].find(x=>x.textContent.includes('来港旅游'));if(e)e.click();return 1})()`); await sleep(250);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('下一步：查看条件矩阵'));if(b)b.click();return 1})()"); await sleep(700);
await js("(()=>{const b=document.querySelector('.ready .btn--ghost');if(b)b.click();return 1})()"); await sleep(250);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('开始填情况'));if(b)b.click();return 1})()"); await sleep(700);
await js("(()=>{const b=document.querySelector('.ready .btn--ghost');if(b)b.click();return 1})()"); await sleep(300);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('生成备忘录'));if(b)b.click();return 1})()"); await sleep(1800);

// 模拟打印媒体，检查隐藏项与链接展开
await S('Emulation.setEmulatedMedia',{media:'print'});
await sleep(500);
const r = await js(`JSON.stringify({
  boardHidden: getComputedStyle(document.querySelector('.board')).display,
  zrefsHidden: document.querySelector('.zrefs') ? getComputedStyle(document.querySelector('.zrefs')).display : 'none',
  topbar: getComputedStyle(document.querySelector('.topbar')).display,
  memoHead: getComputedStyle(document.querySelector('.memo__head')).borderTopWidth,
  tierBorder: getComputedStyle(document.querySelector('.tier')).borderTopWidth,
  linkAfter: (()=>{const a=document.querySelector('.memo-item__links a');if(!a)return 'none';return getComputedStyle(a,'::after').content})(),
  bodyBg: getComputedStyle(document.body).backgroundColor,
})`);
console.log(r);
await S('Emulation.setEmulatedMedia',{media:'screen'});
chrome.kill();process.exit(0);
