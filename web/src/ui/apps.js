// Aplicativos REAIS do aparelho (só no APK) e atalhos web criados pela pessoa.
import {bridge} from '../core/bridge.js';
import {S,save} from '../core/state.js';
import {C} from './ui.js';
export const apps={list:null,icons:{},changed:null,
  refresh(){const l=bridge.apps();this.list=l?l.sort((a,b)=>a.label.localeCompare(b.label,'pt')):null;},
  icon(p){let i=this.icons[p];if(!i){i=this.icons[p]={im:new Image()};i.im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=6;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i.im,0,0,6,6);i.blur=c;try{const d=x.getImageData(0,0,6,6).data;let r=0,g=0,b=0,n=0;for(let k=0;k<d.length;k+=4)if(d[k+3]>120){r+=d[k];g+=d[k+1];b+=d[k+2];n++;}i.col=n?`rgb(${r/n*.62|0},${g/n*.62|0},${b/n*.62|0})`:C.card;}catch{i.col=C.card;}i.ok=true;apps.changed?.();};i.im.src=bridge.iconUrl(p);}return i;},
  find(p){return this.list?.find(a=>a.pkg===p);},
  launch(p){S.recent=[p,...S.recent.filter(x=>x!==p)].slice(0,12);save();return bridge.launch(p);},
  fav(p){S.fav=S.fav.includes(p)?S.fav.filter(x=>x!==p):[p,...S.fav];save();},
};
// cartão de aplicativo: fundo feito com a cor do próprio ícone
export function appTile(u,a,x,y,w,h,click,more){
  const i=apps.icon(a.pkg),c=u.c,s=u.hit('app'+a.pkg+x,x,y,w,h,{click});
  c.save();c.beginPath();c.roundRect(x,y,w,h,12);c.clip();c.fillStyle=i.col||C.card;c.fillRect(x,y,w,h);if(i.blur){c.globalAlpha=.55;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(i.blur,0,0,6,6,x-w*.1,y-w*.35,w*1.2,w*1.2);c.globalAlpha=1;}
  const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'rgba(0,0,0,.05)');g.addColorStop(1,'rgba(0,0,0,.38)');c.fillStyle=g;c.fillRect(x,y,w,h);c.restore();
  const q=h*.56,ix=x+18,iy=y+(h-q)/2;if(i.ok){c.save();c.beginPath();c.roundRect(ix,iy,q,q,q*.24);c.clip();c.drawImage(i.im,ix,iy,q,q);c.restore();}else u.rect(ix,iy,q,q,q*.24,'rgba(255,255,255,.14)');
  u.text(a.label,ix+q+16,y+h/2+1,{size:21,weight:600,max:w-q-(more?92:46)});
  if(s.h)u.rect(x+1.5,y+1.5,w-3,h-3,11,null,'rgba(255,255,255,.75)',3);
  if(more){const t=u.hit('more'+a.pkg+x,x+w-48,y,48,h,{click:more});u.rect(x+w-42,y+h/2-20,34,40,8,t.h?'rgba(255,255,255,.28)':'rgba(0,0,0,.18)');for(const d of[-9,0,9]){c.beginPath();c.arc(x+w-25,y+h/2+d,2.6,0,7);c.fillStyle='#fff';c.fill();}}
}
export function webTile(u,s,x,y,w,h,click,del){let q=0;for(const k of s.url)q=(q*31+k.charCodeAt(0))%360;const t=u.hit('web'+s.url,x,y,w,h,{click});u.art(q+1,x,y,w,h,12,q);u.icon('Globe',x+40,y+h/2,34);u.text(s.name,x+72,y+h/2-10,{size:21,weight:600,max:w-(del?130:88)});u.text(s.url.replace(/^https?:\/\/(www\.)?/,''),x+72,y+h/2+17,{size:15,color:'rgba(255,255,255,.75)',max:w-(del?130:88)});if(t.h)u.rect(x+1.5,y+1.5,w-3,h-3,11,null,'rgba(255,255,255,.75)',3);if(del)u.button('wd'+s.url,x+w-50,y+h/2-20,40,40,{icon:'Trash2',kind:'ghost',click:del});}
