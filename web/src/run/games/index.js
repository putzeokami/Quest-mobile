import {Game,W,H} from './base.js';
import {sfx} from '../../core/audio.js';
const R=(a,b)=>a+Math.random()*(b-a);
// ---------- Torre do Deserto: empilhar blocos ----------
class Torre extends Game{
  reset(){this.b=[{x:W/2,w:340}];this.cam=0;this.sp=330;this.n={x:140,w:340,d:1};this.fall=[];this.combo=0;}
  tap(){const l=this.b.at(-1),n=this.n,d=n.x-l.x,o=l.w-Math.abs(d);const y=this.y(this.b.length);if(o<=0){this.fall.push({x:n.x,w:n.w,y,v:0,h:this.hue(this.b.length)});return this.over();}
    if(Math.abs(d)<9){n.x=l.x;this.combo++;this.burst(n.x,y+22,'#ffe9a8',18);sfx.note();if(this.combo%4===0)n.w=Math.min(340,n.w+30);this.b.push({x:l.x,w:n.w});}
    else{this.combo=0;const cut=Math.abs(d);this.fall.push({x:n.x+Math.sign(d)*(o/2),w:cut,y,v:0,h:this.hue(this.b.length)});this.b.push({x:(n.x+l.x)/2,w:o});sfx.down();}
    this.score++;this.sp=Math.min(900,330+this.score*13);const L=this.b.at(-1);this.n={w:L.w,d:this.score%2?-1:1,x:this.score%2?W-120:120};}
  y(i){return H-90-i*44+this.cam;} hue(i){return(18+i*9)%360;}
  step(dt){const n=this.n;n.x+=n.d*this.sp*dt;if(n.x>W-n.w/2+60)n.d=-1;if(n.x<n.w/2-60)n.d=1;const c=Math.max(0,(this.b.length-7)*44);this.cam+=(c-this.cam)*Math.min(1,dt*6);}
  paint(c){this.sky(`hsl(${250+this.score} 45% 30%)`,'#f2a468');c.fillStyle='rgba(255,240,200,.8)';c.beginPath();c.arc(980,300+this.cam*.12,84,0,7);c.fill();c.fillStyle='#7c4148';for(const[x,w,h]of[[80,260,190],[360,180,130],[860,240,170],[1130,300,240]]){c.beginPath();c.moveTo(x-w/2,H+this.cam*.3);c.lineTo(x-w*.32,H-h+this.cam*.3);c.lineTo(x+w*.3,H-h*1.06+this.cam*.3);c.lineTo(x+w/2,H+this.cam*.3);c.fill();}
    const B=(x,w,y,h)=>{c.fillStyle=`hsl(${h} 66% 60%)`;c.fillRect(x-w/2,y,w,44);c.fillStyle=`hsl(${h} 72% 72%)`;c.fillRect(x-w/2,y,w,9);c.fillStyle=`hsl(${h} 56% 42%)`;c.fillRect(x+w/2-10,y,10,44);};c.fillStyle='#5a2f38';c.fillRect(W/2-230,this.y(0)+44,460,200+this.cam);
    this.b.forEach((q,i)=>{const y=this.y(i);if(y<H+50)B(q.x,q.w,y,this.hue(i));});if(this.state==='play')B(this.n.x,this.n.w,this.y(this.b.length),this.hue(this.b.length));for(const f of this.fall){f.v+=26;f.y+=f.v*.016;B(f.x,f.w,f.y,f.h);}this.fall=this.fall.filter(f=>f.y<H+60);if(this.combo>1&&this.state==='play')this.txt(`Perfeito x${this.combo}`,W/2,120,30,'#ffe9a8',700);}
}
// ---------- Cobrinha Neon ----------
const G=40,CX=W/G,CY=H/G;
class Cobra extends Game{
  reset(){this.s=[[8,9],[7,9],[6,9]];this.d=[1,0];this.q=[];this.k=0;this.rate=.135;this.food();}
  food(){do this.f=[1+Math.random()*(CX-2)|0,3+Math.random()*(CY-4)|0];while(this.s.some(p=>p[0]===this.f[0]&&p[1]===this.f[1]));}
  turn(x,y){const l=this.q.at(-1)||this.d;if((l[0]&&x)||(l[1]&&y)||this.q.length>2)return;this.q.push([x,y]);}
  drag(x,y){const a=x-this.dx,b=y-this.dy;if(Math.hypot(a,b)<46)return;Math.abs(a)>Math.abs(b)?this.turn(Math.sign(a),0):this.turn(0,Math.sign(b));this.dx=x;this.dy=y;}
  step(dt){const x=this.sx||0,y=this.sy||0;if(Math.hypot(x,y)>.5)Math.abs(x)>Math.abs(y)?this.turn(Math.sign(x),0):this.turn(0,Math.sign(y));this.k+=dt;if(this.k<this.rate)return;this.k=0;if(this.q.length)this.d=this.q.shift();const h=[(this.s[0][0]+this.d[0]+CX)%CX,(this.s[0][1]+this.d[1]+CY)%CY];if(this.s.slice(0,-1).some(p=>p[0]===h[0]&&p[1]===h[1])){this.burst(h[0]*G+20,h[1]*G+20,'#7dffd6',30);return this.over();}this.s.unshift(h);if(h[0]===this.f[0]&&h[1]===this.f[1]){this.score++;this.rate=Math.max(.06,this.rate-.0025);this.burst(h[0]*G+20,h[1]*G+20,'#ff7ab8');sfx.note();this.food();}else this.s.pop();}
  paint(c){this.sky('#0c0f24','#1a1036');c.strokeStyle='rgba(130,120,255,.10)';c.lineWidth=1;c.beginPath();for(let x=0;x<=W;x+=G){c.moveTo(x,0);c.lineTo(x,H);}for(let y=0;y<=H;y+=G){c.moveTo(0,y);c.lineTo(W,y);}c.stroke();const r=13+3*Math.sin(this.t*6);c.shadowBlur=24;c.shadowColor=c.fillStyle='#ff5fa8';c.beginPath();c.arc(this.f[0]*G+20,this.f[1]*G+20,r,0,7);c.fill();c.shadowColor='#3dffc4';this.s.forEach((p,i)=>{c.shadowBlur=i?0:22;c.fillStyle=`hsl(${160+i*3} 90% ${64-Math.min(26,i)}%)`;c.beginPath();c.roundRect(p[0]*G+3,p[1]*G+3,34,34,i?9:14);c.fill();});c.shadowBlur=0;const h=this.s[0];c.fillStyle='#06251d';for(const e of[-7,7]){c.beginPath();c.arc(h[0]*G+20+this.d[0]*7+(this.d[1]?e:0),h[1]*G+20+this.d[1]*7+(this.d[0]?e:0),4,0,7);c.fill();}}
}
// ---------- Quebra-blocos ----------
class Quebra extends Game{
  reset(){this.lv=0;this.life=3;this.x=W/2;this.next();}
  next(){this.lv++;this.bk=[];const rows=Math.min(7,3+this.lv);for(let j=0;j<rows;j++)for(let i=0;i<11;i++){if(this.lv>1&&(i*7+j*5+this.lv)%6===0)continue;this.bk.push({x:62+i*105,y:112+j*40,h:(j===0&&this.lv>1)?2:1,c:(j*34+this.lv*40)%360});}this.serve();}
  serve(){this.b={x:this.x,y:600,vx:0,vy:0,on:true};} tap(x){this.x=x;if(this.b.on){this.b.on=false;const v=460+this.lv*35,a=R(-.5,.5);this.b.vx=Math.sin(a)*v;this.b.vy=-Math.cos(a)*v;}} drag(x){this.x=x;}
  step(dt){this.x+=(this.sx||0)*1000*dt;this.x=Math.max(90,Math.min(W-90,this.x));const b=this.b;if(b.on){b.x=this.x;b.y=618;return;}for(let k=0;k<3;k++){const d=dt/3;b.x+=b.vx*d;b.y+=b.vy*d;if(b.x<13){b.x=13;b.vx=Math.abs(b.vx);}if(b.x>W-13){b.x=W-13;b.vx=-Math.abs(b.vx);}if(b.y<13){b.y=13;b.vy=Math.abs(b.vy);}
      if(b.vy>0&&b.y>632&&b.y<664&&Math.abs(b.x-this.x)<100){const v=Math.min(980,Math.hypot(b.vx,b.vy)*1.018),a=(b.x-this.x)/100*1.05;b.vx=Math.sin(a)*v;b.vy=-Math.cos(a)*v;sfx.down();}
      const h=this.bk.find(q=>b.x>q.x-11&&b.x<q.x+110&&b.y>q.y-11&&b.y<q.y+43);if(h){const px=Math.min(Math.abs(b.x-h.x),Math.abs(b.x-h.x-99)),py=Math.min(Math.abs(b.y-h.y),Math.abs(b.y-h.y-32));px<py?b.vx=Math.abs(b.vx)*(b.x<h.x+50?-1:1):b.vy=Math.abs(b.vy)*(b.y<h.y+16?-1:1);if(--h.h<=0){this.bk.splice(this.bk.indexOf(h),1);this.score+=10;this.burst(h.x+50,h.y+16,`hsl(${h.c} 80% 65%)`,10);}sfx.hover();if(!this.bk.length){sfx.enter();return this.next();}}
      if(b.y>H+30){if(--this.life<=0)return this.over();sfx.back();return this.serve();}}}
  paint(c){this.sky('#141a35','#3b1f4d');for(const q of this.bk){c.fillStyle=q.h>1?'#c7ccd6':`hsl(${q.c} 72% 60%)`;c.beginPath();c.roundRect(q.x,q.y,99,32,7);c.fill();c.fillStyle='rgba(255,255,255,.28)';c.fillRect(q.x+7,q.y+4,85,5);}c.fillStyle='#e9eefc';c.beginPath();c.roundRect(this.x-90,640,180,22,11);c.fill();c.fillStyle='#4d8dff';c.beginPath();c.roundRect(this.x-34,644,68,14,7);c.fill();c.shadowBlur=20;c.shadowColor='#ffd98a';c.fillStyle='#fff3d0';c.beginPath();c.arc(this.b.x,this.b.y,12,0,7);c.fill();c.shadowBlur=0;for(let i=0;i<this.life;i++){c.fillStyle='#ff6b7d';c.beginPath();c.arc(42+i*34,44,11,0,7);c.fill();}this.txt('Fase '+this.lv,170,46,24,'rgba(255,255,255,.75)',600,'left');if(this.b.on&&this.state==='play')this.txt('Toque para lançar',W/2,480,30,'rgba(255,255,255,.8)');}
}
// ---------- Corrida nas Dunas ----------
class Dunas extends Game{
  reset(){this.x=0;this.y=0;this.v=0;this.sp=430;this.ob=[];this.gap=700;this.jumps=0;this.coins=[];}
  tap(){if(this.jumps<2){this.v=this.jumps?-720:-840;this.jumps++;sfx.up();this.burst(250,this.gy(250)+this.y,'#f3c48d',7,120);}}
  gy(sx){const q=(this.x+sx)*.0042;return 545+Math.sin(q)*26+Math.sin(q*2.3)*12;}
  step(dt){if((this.sy||0)<-.6&&!this.hold){this.hold=true;this.tap();}if((this.sy||0)>-.3)this.hold=false;this.sp=Math.min(980,this.sp+dt*11);this.x+=this.sp*dt;this.v+=2250*dt;this.y+=this.v*dt;if(this.y>=0){this.y=0;this.v=0;this.jumps=0;}
    this.gap-=this.sp*dt;if(this.gap<0){const k=Math.random();this.ob.push({x:this.x+W+60,w:k<.5?46:k<.8?84:62,h:k<.5?R(70,104):k<.8?56:128,k:k<.8?(k<.5?0:1):0});if(Math.random()<.6)for(let i=0;i<3;i++)this.coins.push({x:this.x+W+250+i*56,y:R(120,150)});this.gap=R(430,820)+this.sp*.32;}
    for(const o of this.ob){const s=o.x-this.x;if(s<286&&s+o.w>222&&-this.y<o.h-12){this.burst(250,this.gy(250)+this.y-40,'#ff9a5c',32);return this.over();}if(!o.p&&s+o.w<222){o.p=1;this.score++;}}this.ob=this.ob.filter(o=>o.x>this.x-120);
    this.coins=this.coins.filter(q=>{const s=q.x-this.x;if(Math.abs(s-252)<44&&Math.abs(q.y-(40-this.y))<62){this.score+=2;this.burst(s,this.gy(s)-q.y,'#ffe27a',8,150);sfx.note();return false;}return s>-60;});}
  paint(c){this.sky('#7a6bb0','#ffb072');c.fillStyle='rgba(255,243,205,.92)';c.beginPath();c.arc(930,250,78,0,7);c.fill();const M=(sp,base,col,amp,fr)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,H);for(let i=0;i<=W;i+=16){const q=(this.x*sp+i)*fr;c.lineTo(i,base-Math.abs(Math.sin(q)*amp)-Math.sin(q*2.7)*amp*.24);}c.lineTo(W,H);c.fill();};M(.08,500,'#a85f74',170,.0042);M(.2,530,'#8a4658',100,.0066);
    c.fillStyle='#d98f5e';c.beginPath();c.moveTo(0,H);for(let i=0;i<=W+16;i+=16)c.lineTo(i,this.gy(i));c.lineTo(W,H);c.fill();c.strokeStyle='#f6c792';c.lineWidth=6;c.beginPath();for(let i=0;i<=W+16;i+=16)i?c.lineTo(i,this.gy(i)):c.moveTo(i,this.gy(i));c.stroke();
    for(const o of this.ob){const s=o.x-this.x,g=this.gy(s+o.w/2)+6;if(o.k){c.fillStyle='#6b3b3a';c.beginPath();c.moveTo(s,g);c.lineTo(s+16,g-o.h);c.lineTo(s+o.w-20,g-o.h+6);c.lineTo(s+o.w,g);c.fill();c.fillStyle='#8d5248';c.fillRect(s+20,g-o.h+8,o.w-46,7);}else{c.strokeStyle='#2f7a4d';c.lineCap='round';c.lineWidth=24;c.beginPath();c.moveTo(s+o.w/2,g);c.lineTo(s+o.w/2,g-o.h+12);c.stroke();c.lineWidth=13;c.beginPath();c.moveTo(s+o.w/2,g-o.h*.38);c.lineTo(s+2,g-o.h*.42);c.lineTo(s+2,g-o.h*.70);c.moveTo(s+o.w/2,g-o.h*.5);c.lineTo(s+o.w-2,g-o.h*.54);c.lineTo(s+o.w-2,g-o.h*.78);c.stroke();c.lineCap='butt';}}
    for(const q of this.coins){const s=q.x-this.x,k=Math.abs(Math.cos(this.t*5+q.x));c.fillStyle='#ffd95e';c.beginPath();c.ellipse(s,this.gy(s)-q.y,17*k+2,17,0,0,7);c.fill();}
    if(this.state!=='over'){const g=this.gy(250)+this.y,r=this.y<0?0:Math.sin(this.t*18);c.save();c.translate(250,g);c.strokeStyle='#2b2140';c.lineWidth=11;c.lineCap='round';for(const s of[-1,1]){c.beginPath();c.moveTo(0,-34);c.lineTo(s*r*18+(this.y<0?s*12:0),-3);c.stroke();}c.fillStyle='#4d6bff';c.beginPath();c.roundRect(-19,-76,38,48,13);c.fill();c.fillStyle='#e8b08a';c.beginPath();c.arc(4,-91,21,0,7);c.fill();c.fillStyle='#f4f5f8';c.beginPath();c.roundRect(0,-103,30,17,6);c.fill();c.fillStyle='#1c2030';c.beginPath();c.roundRect(9,-100,20,11,4);c.fill();c.fillStyle='#ff6a4d';c.beginPath();c.moveTo(-14,-74);c.lineTo(-52-r*6,-66);c.lineTo(-46,-52);c.lineTo(-14,-60);c.fill();c.restore();}}
}
export const GAMES=[
  {id:'torre',cls:Torre,name:'Torre do Deserto',how:'Toque na hora certa para empilhar os blocos',desc:'Empilhe os blocos o mais reto que der. Acertar em cheio várias vezes seguidas faz o bloco crescer de volta.',icon:'Library',hue:22},
  {id:'dunas',cls:Dunas,name:'Corrida nas Dunas',how:'Toque para pular. Toque de novo no ar para pular duas vezes',desc:'Corra pelo deserto, pule cactos e pedras e pegue as moedas. A velocidade só aumenta.',icon:'Navigation',hue:38},
  {id:'quebra',cls:Quebra,name:'Quebra-Blocos',how:'Arraste para mover a barra. Toque para lançar a bola',desc:'O clássico de quebrar tudo, com fases que vão ficando mais cheias e mais rápidas.',icon:'LayoutGrid',hue:250},
  {id:'cobra',cls:Cobra,name:'Cobrinha Neon',how:'Arraste ou use o analógico esquerdo para virar',desc:'Coma as bolinhas, cresça e não morda o próprio rabo. As bordas dão a volta.',icon:'Sparkles',hue:165},
];
