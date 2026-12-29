// Tela cheia: o jogo, o site ou o vídeo ocupa o celular inteiro. A cena 3D para de desenhar, então sobra força para o jogo.
// Apps e sites aparecem direto do Android, sem passar pela cena: nitidez total e sem atraso de vídeo.
import {S,save} from '../core/state.js';
import {bridge} from '../core/bridge.js';
import {clamp} from '../core/util.js';
import {LABEL,STICK,mapperFor} from './mapper.js';
const $=s=>document.querySelector(s);
export class Play{
  constructor(A,src,info){this.A=A;this.src=src;this.info=info;this.map=mapperFor(src,info);this.st={x:0,y:0};this.fingers=new Map();
    const key=this.key=this.map.key||'jogo';this.movie=!!src.v;this.over=!this.movie&&(S.over?.[key]??!(src.kind==='web'&&!info?.game));
    $('#pv').replaceChildren(...(src.cv||src.v?[src.cv||src.v]:[]));document.documentElement.classList.add('play');document.documentElement.classList.toggle('live',!!src.kind);$('#play').hidden=false;$('#play').classList.remove('open');$('#pm').hidden=true;$('#pk').hidden=true;
    $('#pn2').replaceChildren(...[['Sair da tela cheia',()=>A.leaveFull()],...(this.movie?[]:[['pOver',()=>this.setOver(!this.over)]]),...(this.map.own||this.movie?[]:[['Ajustar botões',()=>this.setEdit(true)]]),...(src.kind?[['Voltar',()=>src.key('back')],['Escrever',()=>this.ask('Escrever',{},v=>src.text(v,false))]]:[])].map(([t,f])=>{const b=document.createElement('button');if(t==='pOver')b.id=t;else b.textContent=t;b.onclick=()=>{f();if(t!=='pOver')$('#play').classList.remove('open');};return b;}));
    this.fit();if(src.kind&&!bridge.screenFull(src.id,true,...this.frac))this.say('Não consegui abrir em tela cheia.');this.draw();
    if(!S.fullSeen&&!this.movie){S.fullSeen=true;save();this.say(this.map.own?'Toque em ☰ no alto para sair.':'Toque em ☰ no alto para sair ou ajustar os botões.',5000);}}
  fit(){const W=innerWidth,H=innerHeight,a=this.src.w/this.src.h;let w=W,h=W/a;if(h>H){h=H;w=H*a;}this.r={x:(W-w)/2,y:(H-h)/2,w,h};this.frac=[this.r.x/W,this.r.y/H,w/W,h/H];const v=$('#pv').style;v.left=this.r.x+'px';v.top=this.r.y+'px';v.width=w+'px';v.height=h+'px';}
  resize(){this.fit();if(this.src.kind)bridge.screenFull(this.src.id,true,...this.frac);this.draw();}
  say(t,ms=3200){const e=$('#pm');e.textContent=t;e.hidden=false;clearTimeout(this._m);this._m=setTimeout(()=>{e.hidden=true;},ms);}
  // campo de texto simples, com o teclado do celular
  ask(label,o,ok){const f=$('#pk'),i=f.querySelector('input');i.type=o.pass?'password':'text';i.placeholder=label;i.value=o.value||'';f.hidden=false;f.onsubmit=e=>{e.preventDefault();f.hidden=true;i.blur();ok(i.value);};f.querySelector('.no').onclick=()=>{f.hidden=true;i.blur();};i.focus();}
  setOver(on){this.over=on;this.map.release();S.over={...S.over,[this.key]:on};save();this.draw();}
  setEdit(on){this.edit=on;this.map.release();if(!on)this.map.store();this.draw();}
  // os botões ficam desenhados exatamente onde vão tocar no jogo
  draw(){const B=$('#pb'),m=this.map.m,R=this.r;$('#play').classList.toggle('edit',!!this.edit);const o=$('#pOver');if(o)o.textContent=this.over?'Esconder joystick':'Mostrar joystick';B.replaceChildren();if(!this.over&&!this.edit)return;
    for(const k in m){const p=m[k];if(!this.edit&&(k==='look'||!p[2]))continue;const e=document.createElement('div'),st=k==='stick';e.className=(st?'stick':'pbtn')+(p[2]?'':' off')+(k==='look'?' look':'');e.dataset.k=k;if(st)e.innerHTML='<i></i><em>ANDAR</em>';else e.textContent=LABEL[k];if(st)e.style.width=e.style.height=STICK*2.5*R.h+'px';e.style.left=R.x+p[0]*R.w+'px';e.style.top=R.y+p[1]*R.h+'px';this.edit?this.movable(e,k,p):st?this.stick(e):this.button(e,k);B.append(e);}}
  movable(e,k,p){let s=null;const R=this.r;e.onpointerdown=ev=>{ev.preventDefault();e.setPointerCapture(ev.pointerId);s={x:ev.clientX,y:ev.clientY,a:p[0],b:p[1],mv:false};};
    e.onpointermove=ev=>{if(!s)return;const dx=ev.clientX-s.x,dy=ev.clientY-s.y;if(Math.hypot(dx,dy)>8)s.mv=true;if(!s.mv)return;p[0]=clamp(s.a+dx/R.w,.03,.97);p[1]=clamp(s.b+dy/R.h,.05,.95);e.style.left=R.x+p[0]*R.w+'px';e.style.top=R.y+p[1]*R.h+'px';};
    e.onpointerup=()=>{if(s&&!s.mv){p[2]=p[2]?0:1;e.classList.toggle('off',!p[2]);}s=null;};}
  button(e,k){e.onpointerdown=ev=>{ev.preventDefault();e.setPointerCapture(ev.pointerId);e.classList.add('dn');this.map.btn(k,true);};e.onpointerup=e.onpointercancel=()=>{e.classList.remove('dn');this.map.btn(k,false);};}
  stick(e){const i=e.firstChild;let id=null;const mv=ev=>{const r=e.getBoundingClientRect(),q=STICK*this.r.h;let x=(ev.clientX-r.left-r.width/2)/q,y=(ev.clientY-r.top-r.height/2)/q;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}i.style.transform=`translate(calc(-50% + ${x*q*.8}px),calc(-50% + ${y*q*.8}px))`;this.st=l<.12?{x:0,y:0}:{x,y};};
    e.onpointerdown=ev=>{ev.preventDefault();id=ev.pointerId;e.setPointerCapture(id);mv(ev);};e.onpointermove=ev=>ev.pointerId===id&&mv(ev);e.onpointerup=e.onpointercancel=ev=>{if(ev.pointerId!==id)return;id=null;i.style.transform='';this.st={x:0,y:0};};}
  // dedos direto no jogo, até dez ao mesmo tempo
  touch(t,ev){if(this.edit)return;const R=this.r,x=(ev.clientX-R.x)/R.w,y=(ev.clientY-R.y)/R.h;let n=this.fingers.get(ev.pointerId);if(t==='down'){$('#play').classList.remove('open');if(x<0||y<0||x>1||y>1)return;n=0;while([...this.fingers.values()].includes(n))n++;this.fingers.set(ev.pointerId,n);}else if(n==null)return;if(t==='up')this.fingers.delete(ev.pointerId);this.src.pointer(t,clamp(x,.001,.999),clamp(y,.001,.999),n);}
  update(dt){const I=this.A.input,K=I.keys;I.pad(dt);const p=I.pm&&(I.pm.x||I.pm.y)?I.pm:this.st,x=p.x+(K.KeyD?1:0)-(K.KeyA?1:0),y=p.y+(K.KeyS?1:0)-(K.KeyW?1:0);this.map.stick(x,y);const r=I.pr;if(r&&(r.x||r.y))this.map.look(r.x*dt*.95*S.sens,r.y*dt*.7*S.sens);this.map.update(dt);if(this.src.cv)this.src.update(dt);}
  close(){this.map.release();for(const n of this.fingers.values())this.src.pointer('up',.5,.5,n);this.fingers.clear();if(this.src.kind)bridge.screenFull(this.src.id,false);clearTimeout(this._m);document.documentElement.classList.remove('play','live');$('#play').hidden=true;$('#pv').replaceChildren();}
}
export function playTouch(A){const t=$('#pt'),f=n=>e=>{e.preventDefault();A.full?.touch(n,e);};t.addEventListener('pointerdown',e=>{try{t.setPointerCapture(e.pointerId);}catch{}f('down')(e);});t.addEventListener('pointermove',f('move'));t.addEventListener('pointerup',f('up'));t.addEventListener('pointercancel',f('up'));t.addEventListener('wheel',e=>{const p=A.full;if(p?.src.scroll)p.src.scroll((e.clientX-p.r.x)/p.r.w,(e.clientY-p.r.y)/p.r.h,e.deltaY);},{passive:true});
  $('#pMenu').addEventListener('click',()=>$('#play').classList.toggle('open'));$('#pDone').addEventListener('click',()=>A.full?.setEdit(false));$('#pReset').addEventListener('click',()=>{A.full?.map.reset();A.full?.draw();});}
