import * as THREE from 'three';
import {sfx} from '../../core/audio.js';
export const W=1280,H=720;
// Base dos jogos próprios: rodam offline, dentro do painel, em 1280×720.
export class Game{
  constructor(info,best,onBest){this.info=info;this.w=W;this.h=H;this.best=best||0;this.onBest=onBest;this.cv=document.createElement('canvas');this.cv.width=W;this.cv.height=H;this.c=this.cv.getContext('2d');this.tex=new THREE.CanvasTexture(this.cv);this.tex.colorSpace=THREE.SRGBColorSpace;this.tex.generateMipmaps=false;this.tex.minFilter=THREE.LinearFilter;this.tex.anisotropy=8;this.ready=true;this.state='menu';this.t=0;this.score=0;this.parts=[];this.reset();}
  reset(){} step(){} paint(){} tap(){}
  start(){this.score=0;this.parts=[];this.reset();this.state='play';sfx.up();}
  over(){if(this.state!=='play')return;this.state='over';this.wait=.5;sfx.back();if(this.score>this.best){this.best=this.score;this.record=true;this.onBest(this.score);}else this.record=false;}
  pointer(t,x,y){this.px=x*W;this.py=y*H;if(t==='down'){if(this.state!=='play'){if(!(this.wait>0))this.start();return;}this.dx=this.px;this.dy=this.py;this.tap(this.px,this.py);}else if(t==='move')this.drag?.(this.px,this.py);else this.lift?.(this.px,this.py);}
  stick(x,y){this.sx=x;this.sy=y;}
  pause(p){this.paused=p;}
  update(dt){if(this.paused)return;this.t+=dt;if(this.wait>0)this.wait-=dt;if(this.state==='play')this.step(dt);for(const p of this.parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.l-=dt;}this.parts=this.parts.filter(p=>p.l>0);
    const c=this.c;c.setTransform(1,0,0,1,0,0);this.paint(c);for(const p of this.parts){c.globalAlpha=Math.min(1,p.l*2);c.fillStyle=p.c;c.fillRect(p.x-p.s/2,p.y-p.s/2,p.s,p.s);}c.globalAlpha=1;
    this.txt(String(this.score),W/2,64,58,'#fff',800);this.txt('Recorde '+this.best,W-36,46,24,'rgba(255,255,255,.75)',600,'right');
    if(this.state!=='play'){c.fillStyle='rgba(8,8,18,.62)';c.fillRect(0,0,W,H);this.txt(this.state==='menu'?this.info.name:this.record?'Novo recorde!':'Fim de jogo',W/2,H/2-90,80,'#fff',800);this.txt(this.state==='menu'?this.info.how:`Você fez ${this.score}`,W/2,H/2-6,31,'rgba(255,255,255,.88)',500);const k=1+.03*Math.sin(this.t*5);c.save();c.translate(W/2,H/2+94);c.scale(k,k);c.fillStyle='#1467e8';c.beginPath();c.roundRect(-150,-38,300,76,38);c.fill();this.txt(this.state==='menu'?'Jogar':'De novo',0,2,34,'#fff',700);c.restore();}
    this.tex.needsUpdate=true;}
  txt(s,x,y,z,col='#fff',w=600,al='center'){const c=this.c;c.font=`${w} ${z}px Inter,Arial`;c.textAlign=al;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y);}
  burst(x,y,col,n=14,v=260){for(let i=0;i<n;i++){const a=Math.random()*6.28,q=v*(.3+Math.random());this.parts.push({x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q-90,g:640,l:.4+Math.random()*.5,s:5+Math.random()*9,c:col});}}
  sky(a,b){const g=this.c.createLinearGradient(0,0,0,H);g.addColorStop(0,a);g.addColorStop(1,b);this.c.fillStyle=g;this.c.fillRect(0,0,W,H);}
  close(){this.tex.dispose();}
}
