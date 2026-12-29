// Camada única entre a experiência e o aparelho.
// No APK usa a ponte Java (window.AndroidVR); no navegador usa só o que o navegador permite.
const N=window.AndroidVR||null;
const J=(f,d=null)=>{try{const r=f();return r?JSON.parse(r):d;}catch(e){console.warn(e);return d;}};
const openWeb=u=>{const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';document.body.append(a);a.click();a.remove();};
let bat=null;navigator.getBattery?.().then(b=>bat=b).catch(()=>{});
const cb=window.__vr={};
const b64=blob=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]||'');f.readAsDataURL(blob);});
export const bridge={
  native:!!N,
  on(name,fn){cb[name]=fn;},
  apps(){return N?J(()=>N.getApps(),[]):null;},
  iconUrl:p=>`https://vrhome.local/icon/${encodeURIComponent(p)}`,
  launch:p=>!!N?.launch(p),
  appInfo:p=>N?.appInfo(p), uninstall:p=>N?.uninstall(p),
  openUrl(u){N?N.openUrl(u):openWeb(u);},
  // telas virtuais que aparecem nos painéis
  screenOpen:(k,t,w,h,f)=>N?.screenOpen(k,t,w,h,f)||null, screenClose:i=>N?.screenClose(i), screenPause:(i,p)=>N?.screenPause(i,p), screenKeyframe:i=>N?.screenKeyframe(i),
  screenTouch:(i,f,a,x,y)=>N?.screenTouch(i,f,a,x,y), screenFull:(i,on,x=0,y=0,w=1,h=1)=>!!N?.screenFull(i,on,x,y,w,h), screenScroll:(i,x,y,d)=>N?.screenScroll(i,x,y,d), screenNav:(i,c,a)=>N?.screenNav(i,c,a), screenText:(i,t,e)=>N?.screenText(i,t,e), screenKey:(i,k)=>N?.screenKey(i,k),
  shizuku:()=>N?N.shizuku():'web', shizukuAsk:()=>N?.shizukuAsk(),
  battery(){if(N)return J(()=>N.battery(),null);return bat?{level:Math.round(bat.level*100),charging:bat.charging}:null;},
  online:()=>N?!!N.wifiOn():navigator.onLine,
  sys:()=>N?J(()=>N.sysInfo(),{}):{},
  notifAccess:()=>!!N?.notifAccess(), askNotif:()=>N?.openNotifAccess(),
  notifications:()=>N&&N.notifAccess()?J(()=>N.notifications(),[]):[],
  openNotif:k=>N?.openNotif(k), dismissNotif:k=>N?.dismissNotif(k),
  volume:()=>N?N.getVolume():null, setVolume:v=>N?.setVolume(v),
  brightness:()=>N?N.getBrightness():null, setBrightness:v=>N?.setBrightness(v),
  settings:k=>N?.openSettings(k),
  cast:()=>N?.openCast(),
  pickContact(){if(N){N.pickContact();return true;}
    if(navigator.contacts?.select){navigator.contacts.select(['name','tel'],{multiple:false}).then(r=>r[0]&&cb.contact?.({name:r[0].name?.[0]||'Contato',tel:r[0].tel?.[0]||''})).catch(()=>{});return true;}return false;},
  vibrate(ms){N?N.vibrate(ms):navigator.vibrate?.(ms);},
  exit(){N?.exit();},
  askMic:()=>N?.askMic(),
  // salva na galeria (APK) ou baixa o arquivo (navegador)
  async save(blob,name){
    if(!N){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2e4);return null;}
    const id=N.mediaBegin(name,blob.type);if(!id)return null;const S=768*1024;
    for(let o=0;o<blob.size;o+=S)if(!N.mediaChunk(id,await b64(blob.slice(o,o+S)))){N.mediaEnd(id,false);return null;}
    return N.mediaEnd(id,true)||null;
  },
  async share(item){
    if(N){if(!item.uri)return false;N.shareMedia(item.uri,item.type);return true;}
    const f=new File([item.blob],item.name,{type:item.type});
    if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});}catch(e){return e.name==='AbortError';}return true;}return false;
  },
  async shareText(t){if(N){N.shareText(t);return true;}if(navigator.share){try{await navigator.share({text:t});}catch{}return true;}try{await navigator.clipboard.writeText(t);return 'copy';}catch{return false;}},
};
