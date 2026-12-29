// Entrada: toque na cena, botões na tela, teclado/mouse, controle Bluetooth e giroscópio.
import * as THREE from 'three';
import {S} from './state.js';
import {clamp} from './util.js';
import {WALK_R} from '../world/environment.js';
const $=s=>document.querySelector(s);
// nomes dos botões dentro de um jogo
const GK={left:{trigger:'lt',grip:'lg',x:'x',y:'y'},right:{trigger:'rt',grip:'rg',a:'a',b:'b'}};
export class Input{
  constructor(A){this.sent={};this.A=A;this.move={x:0,y:0};this.right={x:0,y:0};this.keys={};this.ptr=new Map();this.padPrev=[];this.touch();this.hud();this.keyboard();this.labels();
    this.hasGyro=false;const f=e=>{if(e.alpha!=null){this.hasGyro=true;removeEventListener('deviceorientation',f);}};addEventListener('deviceorientation',f);}
  H(s){return this.A.hands[s].inp;}
  // ----- botões do controle: um caminho só, venha do toque, do teclado ou do Bluetooth -----
  btn(side,name,on){const A=this.A,h=this.H(side);if(!!h[name]===on)return;h[name]=on;A.wake=.6;const st=A.stage;if(on&&st!=='home'&&!(st==='login'&&['trigger','a','b'].includes(name)))return;
    // com um jogo recebendo os controles, o botão vai para ele
    const gk=GK[side][name],id=side+name;if(on){const c=gk&&A.pads(side,name);if(c){this.sent[id]=c;c.btn(gk,true);A.buzz(8);return;}}else if(this.sent[id]){this.sent[id].btn(gk,false);this.sent[id]=null;return;}if(A.full&&name!=='home')return;
    if(name==='trigger'||name==='a'){on?A.press(side):A.release(side);return;}
    if(name==='grip'){if(on){A.use(side);A.grabStart();}else if(A.grabbing?.side===side)A.grabbing=null;return;}
    if(!on)return;A.buzz(8);
    ({b:()=>A.back(),x:()=>A.toggle('meusapps'),y:()=>A.toggle('rapido'),menu:()=>A.toggle('config'),home:()=>A.home(),stick:()=>A.recenter()})[name]?.();}
  labels(){const l=S.stick==='look'||this.A.vr;$('#bLook').classList.toggle('on',l);$('#sR em').textContent=l?'VISÃO':'PONTEIRO';}
  hud(){const A=this.A;
    const hold=(sel,down,up)=>{const e=$(sel);const u=ev=>{if(e._id!==ev.pointerId)return;e._id=null;e.classList.remove('dn');up?.();};e.addEventListener('pointerdown',ev=>{ev.preventDefault();e._id=ev.pointerId;try{e.setPointerCapture(ev.pointerId);}catch{}e.classList.add('dn');down();});e.addEventListener('pointerup',u);e.addEventListener('pointercancel',u);};
    const B=(sel,s,n)=>hold(sel,()=>this.btn(s,n,true),()=>this.btn(s,n,false));
    B('#bLT','left','trigger');B('#bLG','left','grip');B('#bX','left','x');B('#bY','left','y');B('#bRT','right','trigger');B('#bRG','right','grip');B('#bA','right','a');B('#bB','right','b');
    hold('#bTP',()=>{this.tp=true;},()=>{this.tp=false;A.endTeleport();});
    hold('#bLook',()=>A.set('stick',S.stick==='look'?'aim':'look'));
    const tap=(s,f)=>$(s).addEventListener('click',f);tap('#bHome',()=>{this.btn('right','home',true);setTimeout(()=>this.btn('right','home',false),130);});tap('#bHands',()=>A.set('hands',!S.hands));$('#bHands').classList.toggle('on',S.hands);tap('#bRec',()=>A.recenter());tap('#bVR',()=>A.toggleVR());tap('#bMenu',()=>A.toggle('rapido'));tap('#bFold',()=>document.body.classList.toggle('fold'));tap('#exitVR',()=>A.inside?A.leaveInside():A.stopVR());tap('#vHome',()=>A.home());tap('#vGyro',()=>A.toggleGyro());tap('#rec',()=>A.record());tap('#reload',()=>location.reload());
    $('#fps').hidden=!S.fps;
    this.stick('#sL',(x,y)=>{this.move={x,y};const h=this.H('left');h.sx=x;h.sy=y;});this.stick('#sR',(x,y)=>{this.right={x,y};const h=this.H('right');h.sx=x;h.sy=y;});}
  stick(sel,f){const e=$(sel),k=e.querySelector('i');let id=null;const mv=ev=>{const r=e.getBoundingClientRect(),R=r.width/2;let x=(ev.clientX-r.left-R)/(R*.72),y=(ev.clientY-r.top-R)/(R*.72);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}k.style.transform=`translate(calc(-50% + ${x*R*.6}px),calc(-50% + ${y*R*.6}px))`;const q=l<.12?0:1;f(x*q,y*q);};
    e.addEventListener('pointerdown',ev=>{ev.preventDefault();id=ev.pointerId;try{e.setPointerCapture(id);}catch{}e.classList.add('dn');mv(ev);});e.addEventListener('pointermove',ev=>ev.pointerId===id&&mv(ev));const up=ev=>{if(ev.pointerId!==id)return;id=null;e.classList.remove('dn');k.style.transform='';f(0,0);};e.addEventListener('pointerup',up);e.addEventListener('pointercancel',up);}
  // no modo sem óculos a tela tem duas metades, uma por olho
  half(e,side){const w=innerWidth/2,x=(e.clientX-(side==='left'?0:w))/w*2-1;return[clamp(x,-1,1),1-e.clientY/innerHeight*2];}
  ndc(e){return[e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2];}
  // ----- toque direto na cena -----
  touch(){const A=this.A,c=$('#gl');
    c.addEventListener('pointerdown',e=>{e.preventDefault();const home=A.stage==='home';if(!home&&A.stage!=='login')return;const[x,y]=this.ndc(e);this.ptr.set(e.pointerId,{x,y,px:e.clientX,py:e.clientY,mode:null});const p=this.ptr.get(e.pointerId);
      if(A.vr==='dual'){const side=e.clientX<innerWidth/2?'left':'right';if([...this.ptr.values()].some(q=>q!==p&&q.side===side&&q.mode))return;p.side=side;this.point(p,side,...this.half(e,side));if(!p.mode)p.mode='look';return;}
      // segundo dedo em um app ou jogo aberto no painel: os dois dedos entram nele
      if(this.ptr.size===2&&home){const q=[...this.ptr.values()][0],sd=A.active==='left'?'right':'left';if(q.mode==='ui'&&q.side===A.active&&A.pressed?.acts?.[q.side]?.raw){const h=A.cast3(x,y,sd),hp=h?.object.userData.panel;if(hp?.acts&&h.uv&&hp.ui.at(...hp.xy(h.uv))?.raw){this.point(p,sd,x,y);if(p.mode)return;}}}
      if(this.ptr.size>1&&!home)return;if(this.ptr.size===2){const[a,b]=[...this.ptr.values()];for(const q of[a,b]){if(q.mode==='ui'){const k=A.presses[q.side]?.acts?.[q.side];if(k)k.moved=true;A.hands[q.side].inp.trigger=false;A.release(q.side);}q.mode='pinch';}this.pin={d:Math.hypot(a.px-b.px,a.py-b.py),z:A.zoom};return;}
      if(A.vr){p.mode='vr';if(A.inside&&!A.dlg.vis&&!A.kbP.vis)this.hold={p,t:0};else A.press('right');return;}
      // toque em um botão do próprio controle 3D
      A.ray.setFromCamera({x,y},A.cam);if(home&&S.hands&&!A.kbP.vis&&!A.dlg.vis)for(const s of['left','right']){const o=A.hands[s].obj,h=A.ray.intersectObjects(o.userData.hot,false)[0];if(h){const n=h.object.userData.btn;p.mode='btn';p.b=[s,n];const old={...A.hand.aim};this.btn(s,n,true);if(n!=='trigger')Object.assign(A.hand.aim,old);return;}}
      this.point(p,A.active,x,y);if(!p.mode)p.mode=home?'look':null;});
    c.addEventListener('pointermove',e=>{const p=this.ptr.get(e.pointerId),[x,y]=this.ndc(e);if(!p){if(e.pointerType==='mouse'&&!A.vr)A.aim(x,y);return;}
      const dx=e.clientX-p.px,dy=e.clientY-p.py;p.px=e.clientX;p.py=e.clientY;
      if(p.mode==='pinch'&&this.ptr.size===2){const[a,b]=[...this.ptr.values()];A.zoom=clamp(this.pin.z*Math.hypot(a.px-b.px,a.py-b.py)/Math.max(20,this.pin.d),.85,2.2);A.applyFov();return;}
      if(p.mode==='ui')A.aim(...(A.vr==='dual'?this.half(e,p.side):[x,y]),p.side);else if(p.mode==='look'||p.mode==='vr'&&!this.gyroOn){const k=A.cam.fov*Math.PI/180/innerHeight*S.sens*1.15,v=S.invert?-1:1;A.yaw-=dx*k*v;if(!this.gyroOn)A.pitch=clamp(A.pitch-dy*k*v,-1.35,1.35);}});
    const up=e=>{const p=this.ptr.get(e.pointerId);if(!p)return;this.ptr.delete(e.pointerId);if(p.mode==='ui'){A.hands[p.side].inp.trigger=false;A.release(p.side);}else if(p.mode==='vr'){if(this.hold?.p===p){if(this.hold.t<.35)A.inside?.map.tap('a');this.hold=null;}else A.release('right');}else if(p.mode==='btn')this.btn(...p.b,false);};
    c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);c.addEventListener('contextmenu',e=>e.preventDefault());
    c.addEventListener('wheel',e=>{const h=A.hover,p=h?.object.userData.panel;if(p?.scrollBy(h.uv,e.deltaY));},{passive:true});}
  // dedo encosta em algo: a mão daquele lado mira ali e aperta o gatilho
  point(p,side,x,y){const A=this.A,h=A.cast3(x,y,side);if(!h)return;A.aim(x,y,side);A.hovers[side]=h;const hp=h.object.userData.panel;for(const q of A.panels)q.hover?.(q===hp?h.uv:null,side);p.mode='ui';p.side=side;A.hands[side].inp.trigger=true;A.press(side,A.vr!=='dual'&&side!==A.active);}
  keyboard(){const m={Enter:['right','trigger'],Escape:['right','b'],KeyX:['left','x'],KeyY:['left','y'],KeyH:['right','home'],KeyM:['left','menu'],KeyG:['right','grip']};
    addEventListener('keydown',e=>{const A=this.A;if(A.kbP?.vis){if(e.key==='Backspace')A.kbP.key('⌫');else if(e.key==='Enter')A.kbP.key('OK');else if(e.key==='Escape')A.kbP.key('X');else if(e.key.length===1){A.kbP.up=false;A.kbP.key(e.key);}e.preventDefault();return;}this.keys[e.code]=true;if(m[e.code]&&!e.repeat)this.btn(...m[e.code],true);});
    addEventListener('keyup',e=>{this.keys[e.code]=false;if(m[e.code])this.btn(...m[e.code],false);});}
  // ----- giroscópio (3DoF) -----
  async gyro(on){if(!on){this.gyroOn=false;removeEventListener('deviceorientation',this._g);if(this.q){const e=new THREE.Euler().setFromQuaternion(this.A.cam.quaternion,'YXZ');this.A.yaw=e.y;this.A.pitch=e.x;}this.q=null;return true;}
    try{if(typeof DeviceOrientationEvent==='undefined')return false;// alguns navegadores pedem permissão; a prova final é o evento chegar ou não
      await DeviceOrientationEvent.requestPermission?.();}catch(e){console.info('sensor',e.message);}
    const eu=new THREE.Euler(),q0=new THREE.Quaternion(),q1=new THREE.Quaternion(-Math.SQRT1_2,0,0,Math.SQRT1_2),z=new THREE.Vector3(0,0,1),R=Math.PI/180;let first=true;removeEventListener('deviceorientation',this._g);
    return new Promise(res=>{const t=setTimeout(()=>{if(first){removeEventListener('deviceorientation',this._g);res(false);}},2500);
      this._g=e=>{if(e.alpha==null)return;const o=(screen.orientation?.angle??window.orientation??0)*R;eu.set(e.beta*R,e.alpha*R,-e.gamma*R,'YXZ');const q=new THREE.Quaternion().setFromEuler(eu).multiply(q1).multiply(q0.setFromAxisAngle(z,-o));
        if(first){first=false;clearTimeout(t);const y=new THREE.Euler().setFromQuaternion(q,'YXZ').y;this.A.yaw=this.A.yaw-y;this.q=q.clone();this.gyroOn=true;res(true);}else if(this.q)this.tq=q;};addEventListener('deviceorientation',this._g);});}
  // ----- controle Bluetooth -----
  pad(dt){const g=[...(navigator.getGamepads?.()||[])].find(p=>p&&p.connected&&p.axes.length>=2);if(!g){this.padName=null;this.pm=this.pr=null;return;}this.padName=g.id.slice(0,40);const d=v=>Math.abs(v||0)<.14?0:v;this.pm={x:d(g.axes[0]),y:d(g.axes[1])};this.pr={x:d(g.axes[2]),y:d(g.axes[3])};
    const M=[['right','a'],['right','b'],['left','x'],['left','y'],['left','grip'],['right','grip'],['left','trigger'],['right','trigger'],['left','menu'],['right','home'],null,['right','stick']];g.buttons.forEach((b,i)=>{const p=b.pressed||b.value>.45;if(M[i]&&p!==!!this.padPrev[i]){this.padPrev[i]=p;this.btn(...M[i],p);}});}
  update(dt){const A=this.A,K=this.keys;this.pad(dt);this.moving=false;if(A.stage!=='home'){if(A.stage==='login'&&this.pr){A.aim(A.hand.aim.x+this.pr.x*dt*.9,A.hand.aim.y-this.pr.y*dt*1.4);}return;}if(this.q&&this.tq)this.q.slerp(this.tq,1-Math.exp(-38*dt));
    const m=this.pm&&(this.pm.x||this.pm.y)?this.pm:this.move,r=this.pr&&(this.pr.x||this.pr.y)?this.pr:this.right;
    let x=m.x+(K.KeyD?1:0)-(K.KeyA?1:0),y=m.y+(K.KeyS?1:0)-(K.KeyW?1:0);this.moving=Math.hypot(x,y)>.05;
    if(this.hold){this.hold.t+=dt;if(!A.inside)this.hold=null;else if(this.hold.t>.35){x=0;y=-1;}}
    const c=A.ctl;if(this.last!==c){this.last?.release();this.last=c;}if(c){c.stick(x,y);c.update(dt);this.moving=false;}
    const g=!c&&A.playing();if(g){g.stick(x,y);this.moving=false;}
    if(this.moving){const yaw=A.headYaw(),s=Math.sin(yaw),c=Math.cos(yaw),v=1.9*dt;const p=A.player;p.x+=(x*c+y*s)*v;p.z+=(y*c-x*s)*v;const l=Math.hypot(p.x,p.z);if(l>WALK_R){p.x*=WALK_R/l;p.z*=WALK_R/l;}}
    let rx=r.x+(K.ArrowRight?1:0)-(K.ArrowLeft?1:0),ry=r.y+(K.ArrowDown?1:0)-(K.ArrowUp?1:0);if(!rx&&!ry)return;if(c){c.look(rx*dt*.95*S.sens,ry*dt*.7*S.sens);return;}
    const look=S.stick==='look'||A.vr;
    if(A.grabbing){A.grabbing.d=clamp(A.grabbing.d-ry*dt*1.6,1,4);}
    // apontando pra uma lista: o analógico no modo visão rola a página
    const h=A.hover,hp=h?.object.userData.panel;if(look){if(Math.abs(ry)>Math.abs(rx)&&hp?.scrollBy(h.uv,ry*900*dt))return;A.yaw-=rx*dt*1.9*S.sens;if(!this.gyroOn)A.pitch=clamp(A.pitch-ry*dt*1.3*S.sens,-1.35,1.35);return;}
    // no modo ponteiro o analógico só move o ponteiro: a visão nunca gira junto
    const a=A.hand.aim,k=dt*1.15*S.sens;A.aim(a.x+rx*k*.8,a.y-ry*k*1.35);}
}
