import {execSync} from 'child_process';
const W=ms=>new Promise(r=>setTimeout(r,ms)),sh=c=>{try{return execSync(c,{timeout:30000,encoding:'utf8'});}catch(e){return String(e.stdout||e);}};
let n=0;const shot=t=>{sh(`adb exec-out screencap -p > out/${String(n++).padStart(2,'0')}-${t}.png`);};
let L=[];for(let i=0;i<20;i++){try{L=await(await fetch('http://127.0.0.1:9222/json')).json();if(L.some(x=>x.url.includes('vrhome.local')))break;}catch{}await W(2000);}
console.log(L.map(x=>x.url));const ws=new WebSocket(L.find(x=>x.url.includes('vrhome.local')).webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const P=new Map();ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){P.get(d.id)?.(d);P.delete(d.id);}else if(d.method==='Runtime.exceptionThrown')console.log('ERRO JS',JSON.stringify(d.params.exceptionDetails).slice(0,600));};
const send=(method,params={})=>new Promise(r=>{P.set(++id,r);ws.send(JSON.stringify({id,method,params}));});await send('Runtime.enable');
const E=async x=>{const r=await Promise.race([send('Runtime.evaluate',{expression:`(async()=>{${x}})()`,awaitPromise:true,returnByValue:true}),W(60000).then(()=>({t:1}))]);return r.t?'TEMPO':r.result?.exceptionDetails?'EXC '+JSON.stringify(r.result.exceptionDetails).slice(0,300):r.result?.result?.value;};
const until=async(x,s=90)=>{for(let i=0;i<s;i++){if(await E(`return !!(${x})`)===true)return true;await W(1000);}return false;};
console.log('login',await until(`window.app&&app.stage==='login'`,120));console.log(await E(`return navigator.userAgent+' '+devicePixelRatio+' '+innerWidth+'x'+innerHeight+' VD:'+typeof VideoDecoder`));
await E(`app.login.f.name='Kay';app.login.create()`);console.log('home',await until(`app.stage==='home'`));await W(4000);await E(`app.dlg.show(false)`);await W(1500);shot('home');console.log(await E(`return JSON.stringify(app.info())+' apps:'+app.constructor.name+' shizuku:'+AndroidVR.shizuku()`));
console.log('shizuku',await E('return AndroidVR.shizuku()'));await E('AndroidVR.shizukuAsk()');await W(4000);shot('permissao');sh('adb shell uiautomator dump /sdcard/u.xml; adb pull /sdcard/u.xml /tmp/u.xml');const x=sh('cat /tmp/u.xml');const m=x.match(/text="(Allow all)[^"]*"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);if(m)sh(`adb shell input tap ${(+m[2]+ +m[4])/2|0} ${(+m[3]+ +m[5])/2|0}`);await W(3000);console.log('shizuku',await E('return AndroidVR.shizuku()'));


const D=()=>E(`const f=w=>w.job?{app:w.job.info.pkg,err:w.job.error,frames:w.job.frames,ready:w.job.ready,ctl:!!w.job.ctl,t:w.job.w+'x'+w.job.h}:null;return JSON.stringify({main:f(app.main),full:!!app.full,inside:!!app.inside,vr:app.vr,fps:Math.round(app.fps)})`);
const T=(type,pts)=>send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y,id])=>({x,y,id}))});
const log=t=>{const l=sh('adb logcat -d -s TOQUE:I').split('\n').filter(x=>x.includes('TOQUE')).map(x=>x.replace(/^.*?TOQUE *: /,''));sh('adb logcat -c');console.log('--',t,'\n   '+l.slice(-26).join('\n   '));};
await E(`app.openApp({pkg:'com.vrhome.toque',label:'Toque',game:true})`);await W(15000);console.log('painel',await D());shot('painel');log('abriu');
// joystick da cena no jogo do painel
const c=async s=>JSON.parse(await E(`const r=document.querySelector('${s}').getBoundingClientRect();return JSON.stringify([r.x+r.width/2,r.y+r.height/2,r.width])`));
let s=await c('#sL'),a=await c('#bA'),r=await c('#sR');
await T('touchStart',[[s[0]+s[2]*.35,s[1],1]]);await W(1200);await T('touchStart',[[s[0]+s[2]*.35,s[1],1],[a[0],a[1],2]]);await W(500);shot('painel-controles');await T('touchEnd',[]);await W(600);log('painel: andar + A');
// tela cheia
await E(`await app.goFull()`);await W(3500);console.log('cheia',await D());shot('cheia');log('entrou na tela cheia');
s=await c('#pb .stick');a=await c('#pb [data-k=a]');const [w,h]=JSON.parse(await E('return JSON.stringify([innerWidth,innerHeight])'));
await T('touchStart',[[s[0],s[1]-s[2]*.3,1]]);await W(400);await T('touchStart',[[s[0],s[1]-s[2]*.3,1],[w*.6,h*.4,2]]);await W(200);for(let i=1;i<=8;i++){await T('touchMove',[[s[0],s[1]-s[2]*.3,1],[w*.6+i*12,h*.4,2]]);await W(40);}
await T('touchStart',[[s[0],s[1]-s[2]*.3,1],[w*.6+96,h*.4,2],[a[0],a[1],3]]);await W(700);shot('cheia-3-dedos');await T('touchEnd',[]);await W(500);log('cheia: andar + câmera + A');
await E(`document.querySelector('#pMenu').click()`);await W(600);shot('cheia-menu');await E(`app.full.setEdit(true)`);await W(500);shot('cheia-ajustar');await E(`app.back()`);
sh('adb shell input keyevent 3');await W(4000);sh('adb shell am start -n com.vrhome.mobile/.MainActivity');await W(5000);shot('cheia-depois-do-inicio');log('foi para o Início e voltou');
await W(4000);log('fps em tela cheia');
await E(`app.back()`);await W(4000);const f0=await D();await W(2000);console.log('voltou ao painel',f0,await D());shot('voltou');log('voltou');
// sem VR Box
await E(`await app.startVR('dual')`);await W(3000);shot('sem-vrbox');
await T('touchStart',[[w*.2,h*.42,1]]);await W(300);await T('touchStart',[[w*.2,h*.42,1],[w*.78,h*.45,2]]);await W(700);shot('sem-vrbox-dois-dedos');await T('touchEnd',[]);await W(500);log('sem VR Box: dois dedos');
await E(`app.goInside()`);await W(3500);shot('dentro');s=await c('#sL');await T('touchStart',[[s[0],s[1]-s[2]*.35,1]]);await W(900);await E(`app.yaw+=.4`);await W(900);shot('dentro-andando');await T('touchEnd',[]);await W(500);log('dentro: andar + cabeça');console.log('dentro',await D());
await E(`await app.startVR('box')`);await W(4000);shot('com-vrbox-dentro');await E(`app.back()`);await W(1500);shot('com-vrbox');await E(`await app.stopVR()`);await W(1000);
// site em tela cheia
await E(`app.closeJob(app.main);app.web('https://m.youtube.com/')`);await W(14000);await E(`await app.goFull()`);await W(4000);shot('site-cheia');await T('touchStart',[[w*.5,h*.7,1]]);for(let i=1;i<=10;i++){await T('touchMove',[[w*.5,h*(.7-i*.04),1]]);await W(30);}await T('touchEnd',[]);await W(2500);shot('site-rolou');console.log('site',await E(`return app.full?.src.url`));await E(`app.back()`);await W(4000);shot('site-painel');
console.log('fim',await D());process.exit(0);
