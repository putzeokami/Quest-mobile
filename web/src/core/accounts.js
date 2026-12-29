// Contas locais e fictícias: ficam só neste aparelho, sem servidor nenhum.
// A senha é opcional e nunca é guardada em texto: só o resumo SHA-256 com sal, repetido várias vezes.
import {dropState} from './state.js';
const KEY='vrhome.accounts',ROUNDS=6000;
let mem=null;
const read=()=>{if(mem)return mem;try{mem=JSON.parse(localStorage.getItem(KEY)||'[]');}catch{mem=[];}return mem;};
const write=()=>{try{localStorage.setItem(KEY,JSON.stringify(mem));return true;}catch{return false;}};
const K=[],H0=[];{let n=2,c=0;const f=x=>((x-Math.floor(x))*4294967296)|0;while(c<64){let p=true;for(let i=2;i*i<=n;i++)if(n%i===0){p=false;break;}if(p){if(c<8)H0[c]=f(Math.sqrt(n));K[c++]=f(Math.cbrt(n));}n++;}}
export function sha256(bytes){
  const l=bytes.length,n=((l+8>>6)+1)*64,b=new Uint8Array(n),H=H0.slice(),w=new Int32Array(64),r=(x,k)=>x>>>k|x<<32-k;b.set(bytes);b[l]=128;const d=new DataView(b.buffer);d.setUint32(n-4,l*8);d.setUint32(n-8,l/536870912|0);
  for(let o=0;o<n;o+=64){for(let i=0;i<16;i++)w[i]=d.getInt32(o+i*4);for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2];w[i]=w[i-16]+(r(x,7)^r(x,18)^x>>>3)+w[i-7]+(r(y,17)^r(y,19)^y>>>10)|0;}
    let[a,q,c,e,f,g,h,j]=H;for(let i=0;i<64;i++){const t1=j+(r(f,6)^r(f,11)^r(f,25))+(f&g^~f&h)+K[i]+w[i]|0,t2=(r(a,2)^r(a,13)^r(a,22))+(a&q^a&c^q&c)|0;j=h;h=g;g=f;f=e+t1|0;e=c;c=q;q=a;a=t1+t2|0;}
    [a,q,c,e,f,g,h,j].forEach((v,i)=>H[i]=H[i]+v|0);}
  const o=new Uint8Array(32),v=new DataView(o.buffer);H.forEach((x,i)=>v.setInt32(i*4,x));return o;}
const hex=u=>[...u].map(x=>x.toString(16).padStart(2,'0')).join('');
function digest(pass,salt){const s=new TextEncoder().encode(salt+pass);let h=sha256(s);for(let i=0;i<ROUNDS;i++){const b=new Uint8Array(32+s.length);b.set(h);b.set(s,32);h=sha256(b);}return hex(h);}
const rnd=()=>hex(crypto.getRandomValues(new Uint8Array(12)));
const norm=s=>s.trim().toLowerCase();
export const accounts={
  all:()=>[...read()].sort((a,b)=>b.last-a.last),
  problem(name,except){const n=name.trim();if(n.length<2)return'O nome precisa ter pelo menos 2 letras.';if(n.length>20)return'O nome pode ter no máximo 20 letras.';if(read().some(a=>a.id!==except&&norm(a.name)===norm(n)))return'Já existe uma conta com esse nome aqui.';return null;},
  create(name,avatar,pass){const a={id:rnd(),name:name.trim(),avatar,created:Date.now(),last:Date.now()};if(pass){a.salt=rnd();a.hash=digest(pass,a.salt);}read().push(a);return write()?a:(mem.pop(),null);},
  check:(a,pass)=>!a.hash||digest(pass,a.salt)===a.hash,
  touch(a){a.last=Date.now();write();},
  update(id,o){const a=read().find(q=>q.id===id);if(a){Object.assign(a,o);write();}return a;},
  password(id,pass){const a=read().find(q=>q.id===id);if(!a)return;if(pass){a.salt=rnd();a.hash=digest(pass,a.salt);}else{delete a.salt;delete a.hash;}write();},
  remove(id){mem=read().filter(a=>a.id!==id);write();dropState(id);},
};
