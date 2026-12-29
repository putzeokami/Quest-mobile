// Traduz joystick, botões e movimento da cabeça em toques na tela do jogo.
// Serve para qualquer jogo de celular: para ele, são só vários dedos na tela.
import {S,save} from '../core/state.js';
import {clamp} from '../core/util.js';
// [x, y, ligado] em fração da tela. As posições de fábrica batem com as do Roblox e de boa parte dos jogos
const base={stick:[.14,.70,1],look:[.62,.40,1],a:[.937,.873,1],b:[.80,.87,1],x:[.937,.62,1],y:[.82,.62,0],rt:[.67,.87,0],lt:[.09,.36,0],rg:[.90,.38,0],lg:[.24,.42,0]};
export const LABEL={stick:'ANDAR',look:'CÂMERA',a:'A',b:'B',x:'X',y:'Y',rt:'G.D',lt:'G.E',rg:'P.D',lg:'P.E'};
const PID={stick:20,look:21,a:22,b:23,x:24,y:25,rt:26,lt:27,rg:28,lg:29};
export const STICK=.15; // raio do analógico, em fração da altura
export class Mapper{
  constructor(src,key){this.src=src;this.key=key;this.asp=src.w/src.h;this.on={};this.v={x:0,y:0};this.lk={x:0,y:0,idle:0};this.reload();}
  reload(){this.m=Object.fromEntries(Object.entries({...base,...(S.maps?.[this.key]||{})}).map(([k,v])=>[k,[...v]]));}
  store(){S.maps={...S.maps,[this.key]:this.m};save();}
  reset(){this.release();const m={...S.maps};delete m[this.key];S.maps=m;save();this.reload();}
  send(k,t,x,y){this.src.pointer(t,clamp(x,.002,.998),clamp(y,.002,.998),PID[k]);}
  stick(x,y){this.v={x,y};}
  // quanto girar, em fração da altura da tela
  look(dx,dy){const i=S.ginv?-1:1;this.lk.x+=dx*i;this.lk.y+=dy*i;}
  btn(k,on){const p=this.m[k];if(!p||!!this.on[k]===on||on&&!p[2])return;this.on[k]=on;this.send(k,on?'down':'up',p[0],p[1]);}
  tap(k){this.btn(k,true);setTimeout(()=>this.btn(k,false),90);}
  update(dt){const{v,lk,on,m}=this,[cx,cy]=m.stick,l=Math.hypot(v.x,v.y);
    // analógico: encosta no centro e só depois arrasta, como um dedo faria
    if(l>.12&&m.stick[2]){if(!on.stick){on.stick=true;this.send('stick','down',cx,cy);}else{const k=Math.min(1,l)/l,x=cx+v.x*k*STICK/this.asp,y=cy+v.y*k*STICK;if(Math.abs(x-(this.lx??9))+Math.abs(y-(this.ly??9))>.0015){this.lx=x;this.ly=y;this.send('stick','move',x,y);}}}
    else if(on.stick){on.stick=false;this.lx=this.ly=null;this.send('stick','up',cx,cy);}
    // câmera: arrasta o dedo; perto da borda da área, solta e recomeça do meio
    if(!m.look[2]){lk.x=lk.y=0;return;}const[gx,gy]=m.look;
    if(Math.abs(lk.x)+Math.abs(lk.y)>.0008){lk.idle=0;if(!on.look){on.look=true;lk.px=gx;lk.py=gy;this.send('look','down',gx,gy);return;}
      const s=.09,dx=clamp(lk.x,-s,s),dy=clamp(lk.y,-s,s);lk.x-=dx;lk.y-=dy;if(Math.abs(lk.x)>.3)lk.x=0;if(Math.abs(lk.y)>.3)lk.y=0;
      const nx=lk.px+dx/this.asp,ny=lk.py+dy;if(Math.abs(nx-gx)>.18||Math.abs(ny-gy)>.27){this.send('look','up',lk.px,lk.py);on.look=false;lk.x+=dx;lk.y+=dy;}else{lk.px=nx;lk.py=ny;this.send('look','move',nx,ny);}}
    else if(on.look&&(lk.idle+=dt)>.16){on.look=false;this.send('look','up',lk.px,lk.py);}}
  release(){for(const k in this.on)if(this.on[k]){const p=k==='look'?[this.lk.px,this.lk.py]:this.m[k];this.send(k,'up',p[0],p[1]);}this.on={};this.v={x:0,y:0};this.lk.x=this.lk.y=0;this.lx=this.ly=null;}
}
// Jogos do próprio app: o analógico vai direto e o A toca onde o dedo esteve por último.
export class OwnGame{
  constructor(g){this.src=g;this.own=true;this.m={stick:[.12,.76,1],a:[.915,.80,1]};}
  stick(x,y){this.src.stick(x,y);} look(){} update(){} reload(){} release(){this.src.stick(0,0);}
  btn(k,on){if(k!=='a'&&k!=='rt'&&k!=='b')return;const g=this.src;g.pointer(on?'down':'up',(g.px??g.w/2)/g.w,(g.py??g.h/2)/g.h);} tap(k){this.btn(k,true);setTimeout(()=>this.btn(k,false),90);}
}
export const mapperFor=(src,info)=>src.cv?new OwnGame(src):new Mapper(src,info?.pkg||'web:'+(()=>{try{return new URL(src.url).hostname;}catch{return'site';}})());
