// Fotos e vídeos: ficam guardados no IndexedDB e, no APK, também vão pra galeria.
import {bridge} from './bridge.js';
const open=()=>new Promise((r,j)=>{const q=indexedDB.open('vrhome-media',1);q.onupgradeneeded=()=>q.result.createObjectStore('m',{keyPath:'id'});q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error);});
const tx=async(m,f)=>{const d=await open();return new Promise((r,j)=>{const t=d.transaction('m',m),q=f(t.objectStore('m'));t.oncomplete=()=>r(q?.result);t.onerror=()=>j(t.error);});};
export const media={items:[],acc:null,ready:false,rec:null,
  async load(){try{const a=await tx('readonly',s=>s.getAll());this.items=a.filter(i=>!i.acc||i.acc===this.acc).sort((x,y)=>y.t-x.t);for(const i of this.items)this.thumb(i);}catch(e){console.warn('mídia',e);}this.ready=true;},
  thumb(i){const im=new Image();im.onload=()=>{i.img=im;this.changed?.();};im.src=i.thumb;},
  async add(blob,kind,thumb,secs){const t=Date.now(),d=new Date(t),p=n=>String(n).padStart(2,'0');
    const ext=kind==='photo'?'png':blob.type.includes('mp4')?'mp4':'webm';
    const it={id:t,acc:this.acc,t,kind,blob,type:blob.type.split(';')[0],thumb,secs,name:`VRHome_${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.${ext}`};
    if(bridge.native)it.uri=await bridge.save(new Blob([blob],{type:it.type}),it.name);
    try{await tx('readwrite',s=>s.put({...it}));}catch(e){console.warn(e);}
    this.items.unshift(it);this.thumb(it);this.changed?.();return it;},
  async remove(it){this.items=this.items.filter(x=>x!==it);try{await tx('readwrite',s=>s.delete(it.id));}catch{}this.changed?.();},
  async wipe(acc){try{for(const i of await tx('readonly',s=>s.getAll()))if(i.acc===acc)await tx('readwrite',s=>s.delete(i.id));}catch(e){console.warn(e);}},
  canRecord:()=>typeof MediaRecorder!=='undefined'&&!!HTMLCanvasElement.prototype.captureStream,
  async start(canvas,mic,thumb){
    const st=canvas.captureStream(30);let ms=null;
    if(mic)try{ms=await navigator.mediaDevices.getUserMedia({audio:true});ms.getAudioTracks().forEach(t=>st.addTrack(t));}catch(e){this.micFail=true;}
    const type=['video/mp4;codecs=avc1','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
    const r=new MediaRecorder(st,{mimeType:type,videoBitsPerSecond:9e6}),ch=[];const t0=Date.now();
    r.ondataavailable=e=>e.data.size&&ch.push(e.data);
    const done=new Promise(res=>r.onstop=async()=>{st.getTracks().forEach(t=>t.stop());ms?.getTracks().forEach(t=>t.stop());const s=(Date.now()-t0)/1000;this.rec=null;res(ch.length?await this.add(new Blob(ch,{type:r.mimeType||type}),'video',thumb,s):null);});
    r.start(500);this.rec={r,t0,done};
  },
  stop(){if(!this.rec)return null;const d=this.rec.done;this.rec.r.stop();return d;},
};
