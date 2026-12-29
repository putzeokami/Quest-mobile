// Estado salvo no aparelho. Cada conta local tem os próprios ajustes, pessoas, sites e favoritos.
const BASE='vrhome.v1',LAST='vrhome.last';
const def=()=>({name:'Jogador',avatar:0,mood:'sunset',quality:'auto',shadows:true,fps:false,gyro:false,sens:1,haptics:true,sound:true,ambient:false,volume:.7,bright:1,dist:1,hands:true,stick:'aim',mic:false,invert:false,hi:{},
  ipd:.063,lens:true,dwell:false,depth:.6,gsize:1,turn:1,ginv:false,maps:{},over:{},fav:[],recent:[],people:[],web:[],log:[],unread:0,seen:false});
export const S=def();
const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'null');}catch{return null;}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}};
let acc=null,t;
const key=id=>BASE+'.'+id;
// antes do login valem só os ajustes de imagem da última conta usada
{const l=get(LAST);const d=(l&&get(key(l)))||get(BASE);if(d?.quality)S.quality=d.quality;if(d?.mood)S.mood=d.mood;}
export const save=()=>{clearTimeout(t);t=setTimeout(flush,250);};
export const flush=()=>{clearTimeout(t);if(acc)put(key(acc),S);};
addEventListener('pagehide',flush);
export function useAccount(a,fresh){
  flush();for(const k of Object.keys(S))delete S[k];
  let d=get(key(a.id));if(!d&&fresh){d=get(BASE);if(d){try{localStorage.removeItem(BASE);}catch{}}} // aproveita os dados da versão sem contas
  Object.assign(S,def(),d||{},{name:a.name,avatar:a.avatar});acc=a.id;put(LAST,a.id);flush();
}
export const leaveAccount=()=>{flush();acc=null;};
export const dropState=id=>{if(acc===id)acc=null;clearTimeout(t);try{localStorage.removeItem(key(id));}catch{}};
export const lastAccount=()=>get(LAST);
const subs=new Set();export const onChange=f=>subs.add(f);
export function set(k,v){S[k]=v;save();subs.forEach(f=>f(k,v));}
// avisos da própria experiência (os do Android vêm pela ponte)
export function log(title,text,icon='Bell'){S.log.unshift({title,text,icon,t:Date.now(),id:Math.random().toString(36).slice(2)});S.log.length=Math.min(S.log.length,40);S.unread=(S.unread||0)+1;save();subs.forEach(f=>f('log'));}
