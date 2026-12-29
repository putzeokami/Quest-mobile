// Imagem de uma tela virtual do Android (site ou app). O celular codifica em H.264 por hardware
// e a cena decodifica com WebCodecs: fluido e nítido, sem passar pela internet.
import * as THREE from 'three';
import {bridge} from '../core/bridge.js';
const live=new Map();
bridge.on('screen',e=>live.get(e.id)?.event(e));
export class Remote{
  constructor(kind,target,w,h,fps,on){Object.assign(this,{kind,w,h,fps,on,ready:false,url:kind==='web'?target:'',title:'',progress:0});
    this.tex=new THREE.VideoFrameTexture();this.tex.colorSpace=THREE.SRGBColorSpace;this.tex.anisotropy=8;
    if(typeof VideoDecoder==='undefined'){this.error='Atualize o Android System WebView na Play Store para usar esta tela.';return;}
    this.id=bridge.screenOpen(kind,target,w,h,fps);if(!this.id){this.error='O celular não conseguiu criar a tela virtual.';return;}
    live.set(this.id,this);this.pull();}
  event(e){if(e.type==='page'){this.url=e.url;this.title=e.title||'';this.back=e.back;this.fwd=e.fwd;this.progress=e.progress;}if(e.type==='error')this.error=e.text;this.on?.(e,this);}
  async pull(){let n=0,bad=0;while(!this.closed){try{const r=await fetch(`https://vrhome.local/stream/${this.id}?n=${n++}`,{cache:'no-store'});if(!r.ok){if(r.status===404)break;throw 0;}const b=await r.arrayBuffer();bad=0;if(b.byteLength)this.feed(b);}catch(e){if(++bad>20)break;await new Promise(r=>setTimeout(r,60));}}}
  feed(b){const d=new DataView(b);let o=0;while(o+13<=b.byteLength){const n=d.getUint32(o),key=d.getUint8(o+4)===1,ts=Number(d.getBigInt64(o+5));o+=13;const data=new Uint8Array(b,o,n);o+=n;
      if(!this.dec||this.dec.state==='closed'){if(!key){bridge.screenKeyframe(this.id);continue;}this.open(data);}
      try{this.dec.decode(new EncodedVideoChunk({type:key?'key':'delta',timestamp:ts,data}));this.chunks=(this.chunks||0)+1;}catch(e){this.lastErr=String(e);this.drop();}}}
  open(k){let c='avc1.42E028';for(let i=0;i+8<k.length&&i<200;i++)if(k[i]===0&&k[i+1]===0&&k[i+2]===1&&(k[i+3]&31)===7){c='avc1.'+[4,5,6].map(j=>k[i+j].toString(16).padStart(2,'0')).join('');break;}
    this.codec=c;this.dec=new VideoDecoder({output:f=>{this.frames=(this.frames||0)+1;this.next?.close();this.next=f;},error:e=>{this.lastErr=e.message;this.drop();}});this.dec.configure({codec:c,optimizeForLatency:true});}
  drop(){try{this.dec?.close();}catch{}this.dec=null;if(!this.closed)bridge.screenKeyframe(this.id);}
  update(){if(!this.next)return;const f=this.next;this.next=null;this.tex.setFrame(f);this.old?.close();this.old=this.cur;this.cur=f;this.ready=true;this.fresh=true;}
  // f = número do dedo: vários podem tocar ao mesmo tempo
  pointer(t,x,y,f=0){bridge.screenTouch(this.id,f,{down:0,up:1,move:2}[t],x*this.w,y*this.h);}
  scroll(x,y,d){bridge.screenScroll(this.id,x*this.w,y*this.h,d);}
  nav(c,a){bridge.screenNav(this.id,c,a||'');} text(t,enter){bridge.screenText(this.id,t,!!enter);} key(k){bridge.screenKey(this.id,k);}
  pause(p){if(this.id&&this.paused!==p){this.paused=p;bridge.screenPause(this.id,p);}}
  close(){if(this.closed)return;this.closed=true;live.delete(this.id);if(this.id)bridge.screenClose(this.id);try{this.dec?.close();}catch{}for(const f of[this.next,this.cur,this.old])f?.close();this.next=this.cur=this.old=null;this.tex.dispose();}
}
