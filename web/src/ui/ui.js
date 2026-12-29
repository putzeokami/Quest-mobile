// Interface desenhada em canvas e projetada nos painéis 3D.
// Cada página é redesenhada só quando algo muda; os alvos de clique são registrados no próprio desenho.
import {icon} from './icons.js';
import {clamp} from '../core/util.js';
import {avatar} from './avatars.js';
import {S} from '../core/state.js';
export const C={bg:'#25272a',side:'#1a1b1d',strip:'#131416',card:'#34373b',card2:'#3f4348',hov:'#4a4f55',line:'rgba(255,255,255,.09)',txt:'#f4f5f6',sub:'#a9adb3',dim:'#7f848b',blue:'#1467e8',blueH:'#2f7df5',red:'#e2475a',green:'#3ec27a',amber:'#f0a63a'};
const F='Inter,Roboto,Arial,sans-serif';
export class UI{
  constructor(w,h,scale){this.cv=document.createElement('canvas');this.resize(w,h,scale);this.scrolls={};this.hov=null;this.down=null;this.hits=[];}
  // cada mão tem o próprio destaque; quem escreve em hov/down direto vale para as duas
  get hov(){return this.hh.right??this.hh.left;} set hov(v){this.hh={left:v,right:v};}
  get down(){return this.dd.right??this.dd.left;} set down(v){this.dd={left:v,right:v};}
  resize(w,h,scale){this.w=w;this.h=h;this.k=scale;this.cv.width=Math.round(w*scale);this.cv.height=Math.round(h*scale);this.c=this.cv.getContext('2d');}
  begin(){const c=this.c;c.setTransform(this.k,0,0,this.k,0,0);c.clearRect(0,0,this.w,this.h);this.hits=[];this.oy=0;this.clip=null;this.regions=[];c.textBaseline='middle';}
  rect(x,y,w,h,r=0,fill,stroke,lw=2){const c=this.c;c.beginPath();r?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}}
  text(s,x,y,{size=22,weight=400,color=C.txt,align='left',max=0,track=0}={}){const c=this.c;c.font=`${weight} ${size}px ${F}`;c.fillStyle=color;c.textAlign=align;s=String(s??'');if(max&&c.measureText(s).width>max){while(s.length>1&&c.measureText(s+'…').width>max)s=s.slice(0,-1);s=s.trimEnd()+'…';}c.fillText(s,x,y);return c.measureText(s).width;}
  para(s,x,y,w,{size=20,lh=1.4,lines=9,...o}={}){const c=this.c;c.font=`${o.weight||400} ${size}px ${F}`;let l='',n=0;const out=[];for(const word of String(s).split(' ')){if(c.measureText(l+word).width>w&&l){out.push(l.trim());l='';}l+=word+' ';}out.push(l.trim());for(const t of out.slice(0,lines)){this.text(n===lines-1&&out.length>lines?t+'…':t,x,y+n*size*lh,{size,...o,max:w+4});n++;}return n*size*lh;}
  icon(n,x,y,s=26,color=C.txt,w=2,fill){icon(this.c,n,x,y,s,color,w,fill);}
  // registra uma área clicável; devolve o estado dela
  hit(id,x,y,w,h,o={}){const H={id,x,y:y+this.oy,w,h,...o};if(this.clip){const a=this.clip,y0=Math.max(H.y,a.y),y1=Math.min(H.y+h,a.y+a.h);if(y1<=y0)return{};H.y=y0;H.h=y1-y0;H.oy=this.oy;}this.hits.push(H);const a=this.hh,b=this.dd;return{h:a.left===id||a.right===id,d:a.left===id&&b.left===id||a.right===id&&b.right===id};}
  card(id,x,y,w,h,{r=12,fill=C.card,click,sel,...o}={}){const s=click?this.hit(id,x,y,w,h,{click,...o}):{};this.rect(x,y,w,h,r,s.d?C.card2:s.h?C.hov:fill);if(sel||s.h)this.rect(x+1,y+1,w-2,h-2,r-1,null,sel?C.blueH:'rgba(255,255,255,.34)',2.5);return s;}
  button(id,x,y,w,h,{label,icon:ic,kind='grey',click,size=20,disabled,align}={}){
    const s=disabled?{}:this.hit(id,x,y,w,h,{click}),K={blue:[C.blue,C.blueH],grey:[C.card2,'#5a6068'],red:['#b9354a',C.red],ghost:['rgba(0,0,0,0)','rgba(255,255,255,.12)']}[kind];
    this.rect(x,y,w,h,Math.min(10,h/2),disabled?'#2c2e31':s.d?K[0]:s.h?K[1]:K[0]);const col=disabled?C.dim:C.txt;
    if(ic&&!label)return this.icon(ic,x+w/2,y+h/2,Math.min(28,h*.52),col);
    this.c.font=`600 ${size}px ${F}`;const tw=Math.min(this.c.measureText(label).width,w-(ic?56:20));let tx=x+(w-tw-(ic?size*1.6:0))/2;if(align==='left')tx=x+20;if(ic){this.icon(ic,tx+size*.6,y+h/2,size*1.2,col);tx+=size*1.6;}this.text(label,tx,y+h/2+1,{size,weight:600,color:col,max:w-(ic?56:20)});}
  toggle(id,x,y,on,click){const s=this.hit(id,x-8,y-8,80,52,{click});this.rect(x,y,64,36,18,on?(s.h?C.blueH:C.blue):s.h?'#666c74':'#54595f');this.c.beginPath();this.c.arc(x+(on?46:18),y+18,13,0,7);this.c.fillStyle='#fff';this.c.fill();}
  slider(id,x,y,w,v,change,{ic}={}){const set=(px)=>change(clamp((px-x-14)/(w-28),0,1));const s=this.hit(id,x-10,y-10,w+20,64,{drag:set});this.rect(x,y,w,44,22,s.h?'#484d53':'#3b3f44');const p=x+14+(w-28)*v;this.c.save();this.c.beginPath();this.c.roundRect(x,y,w,44,22);this.c.clip();this.rect(x,y,Math.min(w,p-x+22),44,22,s.h?C.blueH:C.blue);this.c.restore();this.c.beginPath();this.c.arc(clamp(p,x+22,x+w-22),y+22,17,0,7);this.c.fillStyle='#fff';this.c.fill();if(ic)this.icon(ic,x+28,y+22,22,p>x+50?'#fff':C.sub);}
  segment(id,x,y,w,opts,val,change){const n=opts.length,cw=w/n;this.rect(x,y,w,48,10,'#1d1f21');opts.forEach(([v,l],i)=>{const s=this.hit(id+i,x+i*cw,y,cw,48,{click:()=>change(v)});if(v===val||s.h)this.rect(x+i*cw+4,y+4,cw-8,40,8,v===val?C.blue:C.card2);this.text(l,x+(i+.5)*cw,y+25,{size:18,weight:600,align:'center',color:v===val?'#fff':C.sub,max:cw-12});});}
  // área rolável
  scroll(id,x,y,w,h,content,draw){const S=this.scrolls[id]??={v:0};S.max=Math.max(0,content-h);S.v=clamp(S.v,0,S.max);const c=this.c;c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(0,-S.v);const o=[this.oy,this.clip];this.oy=-S.v;this.clip={x,y,w,h};this.regions.push({x,y,w,h,S});draw(S.v,h);[this.oy,this.clip]=o;c.restore();
    if(S.max>1){const th=Math.max(50,h*h/content),ty=y+(h-th)*S.v/S.max;this.rect(x+w-7,ty,5,th,3,'rgba(255,255,255,.38)');}}
  region(x,y){return[...this.regions].reverse().find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h&&r.S.max>1);}
  at(x,y){for(let i=this.hits.length-1;i>=0;i--){const h=this.hits[i];if(x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h)return h;}return null;}
  avatar(name,x,y,r,dot){const c=this.c;let h=0;for(const q of name||'?')h=(h*31+q.charCodeAt(0))%360;const g=c.createLinearGradient(x-r,y-r,x+r,y+r);g.addColorStop(0,`hsl(${h} 62% 58%)`);g.addColorStop(1,`hsl(${(h+50)%360} 58% 38%)`);c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=g;c.fill();this.text((name||'?').trim()[0]?.toUpperCase()||'?',x,y+1,{size:r*.95,weight:650,align:'center'});if(dot){c.beginPath();c.arc(x+r*.72,y+r*.72,r*.27,0,7);c.fillStyle=dot;c.fill();}}
  me(x,y,r,dot){const c=this.c;avatar(c,S.avatar,x,y,r);if(dot){c.beginPath();c.arc(x+r*.72,y+r*.72,r*.27,0,7);c.fillStyle=dot;c.fill();}}
  cover(img,x,y,w,h,r=10){const c=this.c,iw=img.videoWidth||img.naturalWidth||img.width,ih=img.videoHeight||img.naturalHeight||img.height;if(!iw)return;const k=Math.max(w/iw,h/ih),sw=w/k,sh=h/k;c.save();c.beginPath();c.roundRect(x,y,w,h,r);c.clip();c.drawImage(img,(iw-sw)/2,(ih-sh)/2,sw,sh,x,y,w,h);c.restore();}
  // arte abstrata própria, usada em banners e cartões
  art(seed,x,y,w,h,r,hue,ic){const c=this.c;c.save();c.beginPath();c.roundRect(x,y,w,h,r);c.clip();const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,`hsl(${hue} 60% 46%)`);g.addColorStop(1,`hsl(${(hue+38)%360} 62% 24%)`);c.fillStyle=g;c.fillRect(x,y,w,h);
    let s=seed*97+13;const R=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<5;i++){const cx=x+R()*w,cy=y+R()*h,q=h*(.3+R()*.75);c.beginPath();c.arc(cx,cy,q,0,7);c.fillStyle=`hsla(${(hue+R()*70)%360} 78% ${50+R()*22}% / .16)`;c.fill();}
    for(let i=0;i<3;i++){c.beginPath();const yy=y+h*(.55+i*.16);c.moveTo(x,y+h);c.lineTo(x,yy);c.bezierCurveTo(x+w*.3,yy-h*.25*R(),x+w*.6,yy+h*.18*R(),x+w,yy-h*.22*R());c.lineTo(x+w,y+h);c.fillStyle=`hsla(${hue+20} 60% 12% / .22)`;c.fill();}
    if(ic)this.icon(ic,x+w-h*.32,y+h*.36,h*.36,'rgba(255,255,255,.9)',1.7);c.restore();}
}
