// Janelas, barra universal, teclado, avisos e caixas de diálogo.
import * as THREE from 'three';
import {Panel} from './panel.js';
import {C} from './ui.js';
import {S,save} from '../core/state.js';
import {bridge} from '../core/bridge.js';
import {media} from '../core/media.js';
import {home,explorar,meusapps,biblioteca} from './pages/main.js';
import {navegador,jogar,videos,store,shizuku} from './pages/run.js';
import {Screen} from './screen.js';
import {pessoas,social,notificacoes,capturas} from './pages/social.js';
import {rapido,config} from './pages/system.js';
const ajuda={title:'Como usar',icon:'Info',draw(u,a,A){const x=a.x+40,w=a.w-80;u.text('Bem-vindo ao Quest Mobile',x,a.y+54,{size:34,weight:750});u.text('Tudo funciona com os dedos na tela, com os botões ou com um controle Bluetooth.',x,a.y+94,{size:19,color:C.sub});
  const L=[['Hand','Tocar em um painel','aponta o laser e clica'],['Eye','Arrastar no cenário','olha para onde o dedo vai'],['Gamepad2','GATILHO ou A','seleciona o que o laser aponta'],['ChevronLeft','B','volta uma tela'],['Smartphone','X','abre Meus Apps'],['SlidersHorizontal','Y ou ☰','abre o Menu rápido'],['Pin','AGARRAR','segura e move a janela apontada'],['Maximize','Tela cheia','entra no jogo aberto, com joystick'],['House','Início','mostra ou esconde os menus'],['Glasses','VR Box','com os óculos ou só com os dedos']];
  const cw=(w-20)/2;L.forEach(([ic,t,d],i)=>{const bx=x+(i%2)*(cw+20),y=a.y+132+(i/2|0)*84;u.rect(bx,y,cw,72,12,C.card);u.icon(ic,bx+38,y+36,28,'#7ab4ff');u.text(t,bx+76,y+25,{size:19,weight:650});u.text(d,bx+76,y+50,{size:16,color:C.sub,max:cw-90});});
  u.button('ok',x+w-260,a.y+a.h-76,260,56,{label:'Entendi, começar',kind:'blue',click:()=>{S.seen=true;save();A.go('home');}});}};
export const PAGES={home,explorar,store,navegador,jogar,videos,shizuku,biblioteca,meusapps,pessoas,social,notificacoes,config,capturas,rapido,ajuda};
export const BASE=[1360,740,2.55];
export class Win extends Panel{
  constructor(A,o){super({w:BASE[0],h:BASE[1],width:o.width||BASE[2],grab:true,order:10,res:A.lite?1.2:1.6,...o});this.A=A;this.screen=new Screen(this);this.page='home';this.sec={};this.st={};this.hist=[];this.base=[BASE[0],BASE[1],this.width];}
  state(p=this.page){return this.st[p]??={};}
  go(p,sec,keep){if(!PAGES[p])return;if(p!==this.page&&!keep){this.hist.push(this.page);if(this.hist.length>20)this.hist.shift();}this.page=p;if(sec)this.sec[p]=sec;this.fit();this.ui.hov=null;this.dirty=true;}
  fit(){let s=PAGES[this.page].size;if(typeof s==='function')s=s(this.A,this);const k=this.A.cinema&&!this.side?1.42:1,b=s?[s[0],s[1],s[2]*this.base[2]/BASE[2]]:this.base;if(b[0]!==this.w||b[1]!==this.h||b[2]*k!==this.width){this.w=0;this.size(b[0],b[1],b[2]*k);}this.dirty=true;}
  back(){const s=this.state('capturas');if(this.page==='store'&&this.state('store').item){this.state('store').item=null;return true;}if(this.page==='navegador'&&this.browser?.back){this.browser.nav('back');return true;}if(this.page==='capturas'&&s.view){this.A.viewMedia(null);return true;}const p=this.hist.pop();if(p){this.go(p,null,true);return true;}if(this.page!=='home'){this.go('home',null,true);return true;}return false;}
  draw(u){const P=PAGES[this.page],A=this.A,W=this.w,H=this.h,sh=46;A.cur=this;
    u.rect(0,0,W,H,0,C.bg);const c=u.c,g=c.createLinearGradient(0,0,0,150);g.addColorStop(0,'rgba(255,255,255,.055)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,W,150);
    let sx=0,sec=null;
    if(P.side){sx=268;sec=this.sec[this.page]||P.side[0].id;u.rect(0,0,sx,H,0,C.side);u.text(P.short||P.title,28,46,{size:28,weight:700,max:sx-44});
      P.side.forEach((s,i)=>{const y=86+i*58,on=s.id===sec,t=u.hit('sd'+s.id,0,y,sx,54,{click:()=>s.go&&s.go!==this.page?this.go(s.go,s.go==='capturas'?null:undefined):(this.sec[this.page]=s.id,this.dirty=true)});u.rect(10,y,sx-20,54,8,on?C.blue:t.h?'#3a3e43':null);u.icon(s.icon,40,y+27,23,on?'#fff':C.sub);u.text(s.label,68,y+28,{size:20,weight:on?650:500,color:on||t.h?'#fff':'#cfd2d6',max:sx-90});});}
    const ar={x:sx,y:0,w:W-sx,h:H-sh};P.draw(u,ar,A,sec,this.state());const sc=P.screen?.(A,ar,this);this.screen.set(sc?.rect,sc?.src);
    // tira da janela: fechar, minimizar, título e fixar ao lado
    u.rect(0,H-sh,W,sh,0,C.strip);u.button('wx',12,H-sh+4,44,38,{icon:'X',kind:'ghost',click:()=>A.closeWin(this)});u.button('wm',62,H-sh+4,44,38,{icon:'Minus',kind:'ghost',click:()=>A.hideAll()});u.text(P.title,W/2,H-sh/2+1,{size:17,weight:600,align:'center',color:'#d5d8dc'});
    u.button('wp',112,H-sh+4,130,38,{icon:'Pin',label:this.side?'Trazer':'Ao lado',size:15,kind:'ghost',click:()=>A.pin(this)});
  }
}
const BAR=[['home','House','Início','#5b6470','#3a4049'],['navegador','Globe','Navegador','#34a5dd','#1b6fb4'],['store','ShoppingBag','Loja','#f5a623','#d2741a'],['biblioteca','Library','Biblioteca','#6f7bf0','#4a47c4'],['meusapps','Smartphone','Meus Apps','#46c07e','#1f8a5b'],['videos','Film','Vídeos','#f0705a','#b83a4a'],['pessoas','Users','Pessoas','#b36be8','#7a3cc0'],['capturas','Share2','Compartilhar','#f2657c','#cf3560'],['notificacoes','Bell','Notificações'],['config','Settings','Configurações']];
export class Bar extends Panel{
  constructor(A){super({w:1040,h:124,width:1.28,curve:1.75,radius:20,depth:.018,res:1.5,order:20});this.A=A;}
  draw(u){const A=this.A,W=this.w;u.rect(0,0,W,124,0,'#1b1c1f');const s=u.hit('st',8,8,214,108,{click:()=>A.toggle('rapido')});if(s.h||A.main.page==='rapido'&&A.main.vis)u.rect(8,8,214,108,14,s.h?'#3a3e43':'#2b2e32');
    u.text(new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),26,42,{size:27,weight:650});const b=bridge.battery();u.icon(b?.charging?'BatteryCharging':'BatteryMedium',40,86,27,b&&b.level<16?C.red:C.txt);u.text(b?b.level+'%':'',60,87,{size:16,color:C.sub});u.icon(bridge.online()?'Wifi':'WifiOff',120,86,23,C.txt);if(media.rec){u.c.beginPath();u.c.arc(150,86,7,0,7);u.c.fillStyle=C.red;u.c.fill();}
    u.me(186,62,25,C.green);
    const x0=240,cw=(W-x0-10)/BAR.length;BAR.forEach(([p,ic,l,c1,c2],i)=>{const cx=x0+cw*(i+.5),on=A.main.vis&&A.main.page===p,t=u.hit('b'+p,cx-cw/2+2,6,cw-4,112,{click:()=>A.toggle(p)});const up=t.h?4:0;
      if(c1){const c=u.c,g=c.createLinearGradient(0,24,0,88);g.addColorStop(0,c1);g.addColorStop(1,c2);u.rect(cx-32,24-up,64,64,16,g);if(t.h)u.rect(cx-31,25-up,62,62,15,null,'#fff',3);}else if(t.h||on)u.rect(cx-32,24-up,64,64,16,t.h?'#4a4f55':'#34373b');
      u.icon(ic,cx,56-up,34);if(p==='notificacoes'){const n=(S.unread||0)+A.sysNotifs().length;if(n){u.c.beginPath();u.c.arc(cx+20,34,12,0,7);u.c.fillStyle=C.red;u.c.fill();u.text(n>9?'9+':n,cx+20,35,{size:14,weight:700,align:'center'});}}
      if(t.h)u.text(l,cx,107,{size:14,weight:600,align:'center',max:cw+16});else if(on)u.rect(cx-13,101,26,5,3,'#fff');});}
}
export class Toast extends Panel{constructor(){super({w:640,h:108,width:.92,curve:2.1,radius:16,depth:.014,order:40});this.show(false);this.open=0;this.m={title:'',text:'',icon:'Bell'};}
  draw(u){u.rect(0,0,640,108,0,'#34373b');u.rect(18,20,68,68,14,'#1d1f21');u.icon(this.m.icon,52,54,34);u.text(this.m.title,106,38,{size:21,weight:650,max:515});u.text(this.m.text,106,71,{size:18,color:'#c9ccd1',max:515});}
  say(title,text='',icon='Bell'){this.m={title,text,icon};this.dirty=true;this.show(true);this.until=performance.now()+3200;}}
export class Dialog extends Panel{constructor(){super({w:680,h:330,width:1.12,curve:2,radius:22,order:50});this.show(false);this.open=0;this.d={title:'',text:'',b:[]};}
  ask(title,text,b){const n=b.length,col=n>3;this.size(680,col?200+n*62:310,1.12);this.d={title,text,b,col};this.ui.hov=null;this.dirty=true;this.show(true);}
  draw(u){const{title,text,b,col}=this.d,W=680;u.rect(0,0,W,this.h,0,'#2b2e32');u.text(title,36,54,{size:27,weight:700,max:W-72});u.para(text,36,100,W-72,{size:19,color:'#c4c8cd',lines:4});const n=b.length;
    b.forEach((q,i)=>{const cl=()=>{this.show(false);q.click?.();};if(col)u.button('d'+i,36,this.h-24-(n-i)*62,W-72,52,{...q,align:'left',click:cl});else{const bw=(W-72-14*(n-1))/n;u.button('d'+i,36+i*(bw+14),this.h-88,bw,58,{...q,click:cl});}});}}
const KEYS=[['1','2','3','4','5','6','7','8','9','0'],['q','w','e','r','t','y','u','i','o','p'],['a','s','d','f','g','h','j','k','l','ç'],['⇧','z','x','c','v','b','n','m','.','⌫'],['X','@','/',' ','-','OK']];
const ACC={a:'ãáâ',e:'éê',i:'í',o:'õóô',u:'ú',c:'ç'};
export class Keyboard extends Panel{constructor(A){super({w:960,h:480,width:1.26,curve:1.8,radius:22,depth:.016,order:30});this.A=A;this.show(false);this.open=0;this.v='';this.o={};}
  start(title,v,ok,o={}){this.o=o;this.title=title;v=o.value??v;this.v=v;this.ok=ok;this.up=!v&&!o.pass;this.ui.hov=null;this.dirty=true;this.show(true);}
  key(k){if(k==='⌫')this.v=this.v.slice(0,-1);else if(k==='⇧')this.up=!this.up;else if(k==='X')this.show(false);else if(k==='OK'){this.show(false);this.ok?.(this.v);this.A.redraw();}
    else if(this.v.length<(this.o.max||120)){this.v+=this.up?k.toUpperCase():k;this.up=false;}this.dirty=true;}
  draw(u){const W=960;u.rect(0,0,W,480,0,'#202225');u.text(this.title,28,28,{size:16,color:C.sub,weight:600});u.rect(24,44,W-48,54,10,'#111214',C.blue);const tw=u.text((this.o.pass?'•'.repeat(this.v.length):this.v)||'Digite aqui',44,72,{size:23,color:this.v?C.txt:C.dim,max:W-120});if(this.v)u.rect(48+tw,56,3,32,1,'#7ab4ff');
    // acentos da última vogal
    const last=this.v.slice(-1),ac=this.o.pass?null:ACC[last.toLowerCase()];
    KEYS.forEach((r,j)=>{const y=108+j*73,kw=88,gap=4;let x=22;r.forEach(k=>{const w=j===4?({X:120,' ':370,OK:180}[k]||78):kw,sp='⇧⌫XOK'.includes(k)&&k.length&&!/[a-z]/.test(k);const s=u.hit('k'+j+k,x,y,w,66,{click:()=>this.key(k)});u.rect(x,y,w,66,10,s.d?C.blue:s.h?'#5a6068':k==='OK'?C.blue:k==='⇧'&&this.up?C.blue:sp?'#2f3236':'#3b3f44');
      if(k==='⇧')u.icon('ArrowBigUp',x+w/2,y+33,30);else if(k==='⌫')u.icon('Delete',x+w/2,y+33,30);else if(k==='X')u.text('Fechar',x+w/2,y+34,{size:19,weight:600,align:'center'});else if(k===' ')u.text(ac?'':'espaço',x+w/2,y+34,{size:18,color:C.sub,align:'center'});else u.text(this.up&&j<4?k.toUpperCase():k,x+w/2,y+34,{size:26,weight:550,align:'center'});x+=w+gap;});});
    if(ac){let x=W-60-ac.length*58;for(const q of ac){const s=u.hit('ac'+q,x,47,52,48,{click:()=>{this.v=this.v.slice(0,-1)+(last===last.toUpperCase()?q.toUpperCase():q);this.dirty=true;}});u.rect(x,48,52,46,8,s.h?C.blueH:'#3b3f44');u.text(q,x+26,72,{size:23,align:'center'});x+=58;}}
  }}
