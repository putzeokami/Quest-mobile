// Controle de movimento em 3D, modelado por código.
// O corpo é um campo de distância (SDF) convertido em malha: empunhadura, cabeça e gatilho
// se fundem com transições suaves, como numa peça injetada de verdade.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {loft,lerp,smooth,damp} from '../core/util.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};
const smax=(a,b,k)=>-smin(-a,-b,k);
// tampo dos botões: centro e normal (inclinado pro polegar)
export const FACE=V(0,.0205,-.004), TILT=.20;
const FN=V(0,Math.cos(TILT),Math.sin(TILT)).normalize();
// empunhadura: elipse que muda de raio ao longo de uma linha curva
const KEY=[[.002,.008,.0205,.0225],[-.013,.030,.0188,.0212],[-.034,.050,.0176,.0206],[-.057,.067,.0174,.0200],[-.078,.080,.0162,.0180]];
const SP=(()=>{const o=[],cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);for(let i=0;i<=16;i++){const f=i/16*(KEY.length-1),k=Math.min(KEY.length-2,f|0),K=j=>KEY[Math.max(0,Math.min(KEY.length-1,j))];o.push([0,1,2,3].map(q=>cr(K(k-1)[q],K(k)[q],K(k+1)[q],K(k+2)[q],f-k)));}return o;})();
function handle(x,y,z){
  let bd=1e9,q=0;
  for(let i=0;i<SP.length-1;i++){const a=SP[i],b=SP[i+1],bx=b[0]-a[0],bz=b[1]-a[1],py=y-a[0],pz=z-a[1];
    const t=Math.max(0,Math.min(1,(py*bx+pz*bz)/(bx*bx+bz*bz))),l=Math.hypot(py-bx*t,pz-bz*t);
    const rx=lerp(a[2],b[2],t),ry=lerp(a[3],b[3],t),d=(Math.hypot(x/rx,l/ry)-1)*Math.min(rx,ry);if(d<bd)bd=d;}
  return bd;
}
// braços que sobem da cabeça e seguram o anel
function arm(x,y,z){x=Math.abs(x);const ax=.015,ay=.002,az=-.020,bx=.0262-ax,by=.0105-ay,bz=-.0290-az,px=x-ax,py=y-ay,pz=z-az;
  const t=Math.max(0,Math.min(1,(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz)));return Math.hypot(px-bx*t,py-by*t,(pz-bz*t)/1.9)-lerp(.0080,.0030,t);}
function body(x,y,z){
  // cabeça: elipsoide achatado sob o tampo
  const hx=x/.0345,hy=(y-.004)/.0235,hz=(z+.004)/.0385,h=(Math.hypot(hx,hy,hz)-1)*.0245;
  let d=smin(handle(x,y,z),h,.020);
  // nariz que abriga o gatilho
  const nx=x/.0155,ny=(y+.006)/.0145,nz=(z+.026)/.022;d=smin(d,(Math.hypot(nx,ny,nz)-1)*.0145,.014);
  d=smin(d,arm(x,y,z),.012);
  // corte plano do tampo
  const p=(x-FACE.x)*FN.x+(y-FACE.y)*FN.y+(z-FACE.z)*FN.z;if(Math.abs(x)<.034)d=smax(d,p-Math.max(0,Math.abs(x)-.0295)*4,.003);
  // rebaixo onde o tampo preto encaixa
  const lx=x/.0285,lz=((z-FACE.z)*FN.y-(y-FACE.y)*FN.z)/.0315,disc=(Math.hypot(lx,lz)-1)*.028;
  d=smax(d,-Math.max(disc,-(p+.0022)),.0012);
  // encaixe do botão de pegada
  return d;
}
function surfaceNets(f,min,max,c){
  const nx=Math.ceil((max[0]-min[0])/c)+1,ny=Math.ceil((max[1]-min[1])/c)+1,nz=Math.ceil((max[2]-min[2])/c)+1;
  const val=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)val[id(i,j,k)]=f(min[0]+i*c,min[1]+j*c,min[2]+k*c);
  const pos=[],vid=new Int32Array(nx*ny*nz).fill(-1),idx=[];
  const E=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const v=[];let m=0;for(let q=0;q<8;q++){v[q]=val[id(i+(q&1),j+(q>>1&1),k+(q>>2&1))];if(v[q]<0)m++;}
    if(!m||m===8)continue;let x=0,y=0,z=0,n=0;
    for(const[a,b]of E)if(v[a]<0!==v[b]<0){const t=v[a]/(v[a]-v[b]);x+=(a&1)+t*((b&1)-(a&1));y+=(a>>1&1)+t*((b>>1&1)-(a>>1&1));z+=(a>>2&1)+t*((b>>2&1)-(a>>2&1));n++;}
    vid[id(i,j,k)]=pos.length/3;pos.push(min[0]+(i+x/n)*c,min[1]+(j+y/n)*c,min[2]+(k+z/n)*c);
  }
  const quad=(a,b,c2,d,fl)=>{if(a<0||b<0||c2<0||d<0)return;fl?idx.push(a,c2,b,a,d,c2):idx.push(a,b,c2,a,c2,d);};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=val[id(i,j,k)]<0;
    if(s!==val[id(i+1,j,k)]<0)quad(vid[id(i,j-1,k-1)],vid[id(i,j,k-1)],vid[id(i,j,k)],vid[id(i,j-1,k)],!s);
    if(s!==val[id(i,j+1,k)]<0)quad(vid[id(i-1,j,k-1)],vid[id(i-1,j,k)],vid[id(i,j,k)],vid[id(i,j,k-1)],!s);
    if(s!==val[id(i,j,k+1)]<0)quad(vid[id(i-1,j-1,k)],vid[id(i,j-1,k)],vid[id(i,j,k)],vid[id(i-1,j,k)],!s);}
  const nor=[],e=.0006;
  for(let q=0;q<pos.length;q+=3){const[x,y,z]=[pos[q],pos[q+1],pos[q+2]];const a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),d=f(x,y,z+e)-f(x,y,z-e),l=Math.hypot(a,b,d)||1;nor.push(a/l,b/l,d/l);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(idx);return g;
}
function glyph(draw,round=true){
  const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.fillStyle='#18191b';x.fillRect(0,0,96,96);x.strokeStyle=x.fillStyle='#d9dadc';x.lineWidth=6;x.lineCap='round';x.lineJoin='round';x.font='600 50px Inter,Arial';x.textAlign='center';x.textBaseline='middle';draw(x);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
// no modo Leve, o mesmo material sem a camada de verniz
function LiteMat({clearcoat,clearcoatRoughness,...o}){return new THREE.MeshStandardMaterial(o);}
let shared;
export function createController(side,detail=2){
  const L=side==='left',root=new THREE.Group(),m=L?-1:1;
  shared??={
    body:surfaceNets(body,[-.054,-.102,-.056],[.054,.034,.104],detail>1?.0021:.003),
    shell:new(detail>1?THREE.MeshPhysicalMaterial:LiteMat)({color:'#dbe3e6',emissive:'#8fa0a6',emissiveIntensity:.13,roughness:.40,clearcoat:.25,clearcoatRoughness:.45}),
    black:new(detail>1?THREE.MeshPhysicalMaterial:LiteMat)({color:'#0c0d0f',roughness:.28,clearcoat:.7,clearcoatRoughness:.22}),
    rubber:new THREE.MeshStandardMaterial({color:'#17181a',roughness:.78}),
    grey:new THREE.MeshStandardMaterial({color:'#c9c8c6',roughness:.5}),
  };
  const S=shared,add=(g,mat,p=root)=>{const o=new THREE.Mesh(g,mat);p.add(o);return o;};
  add(S.body,S.shell);
  const parts={},hot=[];const reg=(o,name)=>{o.userData.btn=name;hot.push(o);return o;};
  // tampo preto, no plano inclinado
  const face=new THREE.Group();face.position.copy(FACE);face.rotation.x=TILT;root.add(face);
  const pg=new THREE.LatheGeometry([[0,.0004],[.020,.0003],[.0262,-.0002],[.0278,-.0011],[.0281,-.0028]].map(p=>new THREE.Vector2(...p)).reverse(),56);pg.scale(1,1,1.105);add(pg,S.black,face);
  // analógico: base, haste e topo côncavo recartilhado
  const stick=new THREE.Group();stick.position.set(m*.0118,.0004,.0015);face.add(stick);parts.stick=stick;
  const well=add(new THREE.TorusGeometry(.0088,.0010,10,40),S.black,face);well.rotation.x=Math.PI/2;well.position.copy(stick.position);
  const inner=add(new THREE.CircleGeometry(.0085,32),new THREE.MeshBasicMaterial({color:'#050506'}),face);inner.rotation.x=-Math.PI/2;inner.position.copy(stick.position).y+=.0003;
  const lv=a=>a.map(p=>new THREE.Vector2(...p));
  add(new THREE.LatheGeometry(lv([[.0072,0],[.0066,.0022],[.0045,.0038],[.0034,.0052],[.0034,.0082]]),32),S.rubber,stick);
  const cap=reg(add(new THREE.LatheGeometry(lv([[.0034,.0078],[.0072,.0084],[.0083,.0095],[.0083,.0106],[.0076,.0113],[.0060,.0110],[0,.0100]]),40),S.rubber,stick),'stick');
  const kn=new THREE.TorusGeometry(.0083,.00045,6,48);kn.rotateX(Math.PI/2);kn.translate(0,.01005,0);add(kn,S.grey,stick).material=S.rubber;
  // botões
  const btn=(name,x,z,r,tex,h=.0021)=>{const g=new THREE.Group();g.position.set(x,0,z);face.add(g);
    add(new THREE.LatheGeometry(lv([[r,-.001],[r,h-.0006],[r-.0005,h-.0001],[r-.0012,h],[0,h+.00015]]),32),S.black,g);
    const c=reg(add(new THREE.CircleGeometry(r-.0008,32),new THREE.MeshStandardMaterial({map:tex,roughness:.35,emissive:'#4a90ff',emissiveIntensity:0}),g),name);c.rotation.x=-Math.PI/2;c.position.y=h+.0003;
    const rg=add(new THREE.RingGeometry(r+.0001,r+.0009,32),new THREE.MeshBasicMaterial({color:'#000'}),face);rg.rotation.x=-Math.PI/2;rg.position.set(x,.00055,z);
    parts[name]={g,c};};
  const T=s=>glyph(x=>x.fillText(s,48,51));
  btn(L?'x':'a',-m*.0085,.0068,.0050,T(L?'X':'A'));btn(L?'y':'b',-m*.0115,-.0078,.0050,T(L?'Y':'B'));
  if(L)btn('menu',m*.0040,.0190,.0033,glyph(x=>{for(const y of[34,48,62]){x.beginPath();x.moveTo(28,y);x.lineTo(68,y);x.stroke();}}),.0011);
  else btn('home',m*.0040,.0190,.0033,glyph(x=>{x.beginPath();x.moveTo(27,50);x.lineTo(48,29);x.lineTo(69,50);x.moveTo(34,46);x.lineTo(34,68);x.lineTo(62,68);x.lineTo(62,46);x.stroke();}),.0011);
  // gatilho do indicador
  const tr=new THREE.Group();tr.position.set(0,-.001,-.040);root.add(tr);parts.trigger=tr;
  reg(add(loft([V(0,.004,.006),V(0,.000,-.005),V(0,-.009,-.0095),V(0,-.019,-.0075),V(0,-.0245,-.0035)],t=>({y:lerp(.0098,.0080,t)*(t>.9?1-(t-.9)*4:1),x:lerp(.0070,.0036,t)*(t>.9?1-(t-.9)*4:1),n:3}),{steps:26,seg:22,up:V(1,0,0)}).rotateZ(0),S.shell,tr),'trigger');
  // botão de pegada na lateral interna
  const gp=new THREE.Group();gp.position.set(-m*.0178,-.024,.036);gp.rotation.set(.72,0,0);root.add(gp);parts.grip=gp;
  reg(add(new RoundedBoxGeometry(.0100,.0145,.027,5,.0045),S.grey,gp),'grip');
  // anel de rastreamento: faixa contínua, presa na frente da cabeça; sobe para trás, por cima do polegar
  const ring=new THREE.Group();ring.position.set(0,.0455,-.0025);ring.rotation.x=-.84;root.add(ring);
  const R1=.0500,R2=.0530;
  const curve=new class extends THREE.Curve{getPoint(t,o=V()){const a=t*Math.PI*2;return o.set(Math.sin(a)*R1,0,Math.cos(a)*R2);}}();
  const w=t=>{const f=.5+.5*Math.cos(t*Math.PI*2);return lerp(.0062,.0128,smooth(.05,.75,f));};
  add(loft(curve,t=>({x:.0031,y:w(t),n:4.5}),{steps:detail>1?120:64,seg:detail>1?28:16,closed:true}),S.shell,ring);
  // filete luminoso próprio deste projeto, na borda interna do anel
  parts.glow=add(loft(new class extends THREE.Curve{getPoint(t,o=V()){const a=(-.33+t*.66)*Math.PI*2;return o.set(Math.sin(a)*(R1-.0030),0,Math.cos(a)*(R2-.0030));}}(),()=>({x:.0006,y:.0007}),{steps:70,seg:8}),new THREE.MeshBasicMaterial({color:L?'#37d6c4':'#ff9a4a',toneMapped:false}),ring);
  // costura do corpo
  root.userData={parts,hot,side,muzzle:V(0,-.004,-.058)};
  root.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});
  const st={trigger:0,grip:0,sx:0,sy:0,b:{}};
  root.userData.animate=(inp,dt)=>{
    st.trigger=damp(st.trigger,inp.trigger?1:0,24,dt);st.grip=damp(st.grip,inp.grip?1:0,24,dt);st.sx=damp(st.sx,inp.sx||0,18,dt);st.sy=damp(st.sy,inp.sy||0,18,dt);
    tr.rotation.x=-st.trigger*.30;tr.position.z=-.040+st.trigger*.003;gp.position.x=-m*(.0178-st.grip*.0026);
    stick.rotation.set(st.sy*.42,0,-st.sx*.42);stick.position.y=.0004-(inp.stick?.0012:0);
    for(const k of L?['x','y','menu']:['a','b','home']){st.b[k]=damp(st.b[k]||0,inp[k]?1:0,26,dt);const p=parts[k];p.g.position.y=-st.b[k]*.0013;p.c.material.emissiveIntensity=st.b[k]*1.4;}
  };
  return root;
}
