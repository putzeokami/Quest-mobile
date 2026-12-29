import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {rng,loft,paint,lerp,smooth,noise3,fbm3,wait,clamp} from '../core/util.js';
import {makeTextures} from './textures.js';
import {Sky,MOODS} from './sky.js';
import {palm,bush,leafMaterial} from './plants.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const PLATFORM_R=2.75, WALK_R=6.1;

// Formação rochosa: paredão em estratos com colunas de erosão
function mesa({x,z,r,h,seed,sx=1,sz=1,taper=.62,A=80,H=34,y0=-6}){
  const pos=[],uv=[],col=[],idx=[],c=new THREE.Color();
  const pal=['#a87560','#86594e','#c39a7c','#966656','#b98a70','#7a4f48'].map(q=>new THREE.Color(q));
  const s=seed*13.7;
  for(let j=0;j<=H;j++){const t=j/H;
    for(let i=0;i<=A;i++){const a=(i%A)/A*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);
      const top=.72+.5*fbm3(ca*1.5+s,sa*1.5,s,3)-.1*smooth(.55,.7,noise3(ca*2.7+s,sa*2.7,4));
      const y=y0+(h-y0)*t*top;
      const terr=t*4.2+noise3(ca*2+s,sa*2,9)*1.1,ft=terr-Math.floor(terr),step=(Math.floor(terr)+smooth(.72,1,ft))/4.2;
      let k=lerp(1.12,taper,Math.pow(step,1.15));
      const col1=Math.pow(Math.abs(noise3(ca*7+s,sa*7,t*1.2)-.5)*2,.7);
      k*=1+(fbm3(ca*2.3+s,t*1.3,sa*2.3,4)-.5)*.55-col1*.085+(noise3(ca*17+s,t*7,sa*17)-.5)*.055;
      if(t<.12)k*=1+(.12-t)*2.4;
      if(j===H)k*=.90;
      const R=r*k;pos.push(x+ca*R*sx,y,z+sa*R*sz);uv.push((i/A)*Math.round(r*.85),y*.125);
      const band=noise3(3,y*(26/h)+fbm3(ca*2+s,sa*2,t*2,2)*1.6,s)*pal.length,b=Math.min(pal.length-1,band|0);
      c.copy(pal[b]).lerp(pal[(b+1)%pal.length],smooth(.6,1,band-b));
      c.multiplyScalar(lerp(.62,1.12,smooth(0,.35,t))*(1-.28*(1-col1)*smooth(.1,.3,t)));col.push(c.r,c.g,c.b);
    }}
  const w=A+1;for(let j=0;j<H;j++)for(let i=0;i<A;i++){const a=j*w+i;idx.push(a,a+w,a+1,a+1,a+w,a+w+1);}
  // topo irregular
  let base=H*w;for(let k=1;k<=4;k++){const f=1-k/4;for(let i=0;i<=A;i++){const q=(H*w+i)*3,px=pos[q],py=pos[q+1],pz=pos[q+2];pos.push(lerp(x,px,f),py*(1)+(noise3(px*.3*f+k,pz*.3*f,s)-.35)*h*.06*(1-f*f),lerp(z,pz,f));uv.push(i/A*r*.4,k*.3);c.copy(pal[2]).multiplyScalar(1.05);col.push(c.r,c.g,c.b);}
    const nb=pos.length/3-w;for(let i=0;i<A;i++)idx.push(base+i,nb+i,base+i+1,base+i+1,nb+i,nb+i+1);base=nb;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  const N=g.attributes.normal;for(let j=0;j<=H;j++){const a=j*w,b=a+A;const nx=N.getX(a)+N.getX(b),ny=N.getY(a)+N.getY(b),nz=N.getZ(a)+N.getZ(b),l=Math.hypot(nx,ny,nz)||1;N.setXYZ(a,nx/l,ny/l,nz/l);N.setXYZ(b,nx/l,ny/l,nz/l);}
  return g;
}
// degrau em arco com quina arredondada
function arcStep(r0,r1,y0,y1,a0,a1,seg=72){
  const pr=[[r0,y0],[r0,y1-.05],[r0+.015,y1-.015],[r0+.05,y1],[r1,y1]],pos=[],uv=[],idx=[];
  for(let k=0;k<pr.length-1;k++){const s=pos.length/3;const dl=Math.hypot(pr[k+1][0]-pr[k][0],pr[k+1][1]-pr[k][1]);
    for(let i=0;i<=seg;i++){const a=lerp(a0,a1,i/seg);for(const m of[0,1]){const[r,y]=pr[k+m];pos.push(Math.cos(a)*r,y,Math.sin(a)*r);uv.push(a*r0*.28,(k>2?r:y*1+k)*.28);}}
    for(let i=0;i<seg;i++){const q=s+i*2;idx.push(q,q+2,q+1,q+1,q+2,q+3);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  return g;
}
export class Environment{
  constructor(renderer,scene,q){this.r=renderer;this.scene=scene;this.q=q;this.time={value:0};this.group=new THREE.Group();scene.add(this.group);}
  async build(progress){
    const{q,group:G}=this,hi=q.detail;
    progress(.05,'Gerando materiais');await wait();
    const T=this.T=makeTextures(this.r,hi>1?1024:512);
    progress(.2,'Pintando o céu');await wait();
    this.sky=new Sky(this.r,this.scene,hi>1?4096:2048);
    this.sun=new THREE.DirectionalLight('#fff',4);this.sun.castShadow=!!q.shadow;
    Object.assign(this.sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:5,far:75});this.sun.shadow.bias=-.0006;this.sun.shadow.normalBias=.035;
    this.sun.shadow.mapSize.setScalar(q.shadow||1024);this.sun.shadow.intensity=.92;
    this.scene.add(this.sun,this.sun.target);this.hemi=new THREE.HemisphereLight('#fff','#000',1);this.scene.add(this.hemi);
    // no Leve: material simples, sem relevo por pixel; o desenho das pedras continua na textura
    const std=(t,o={})=>{if(hi<2){const{roughness,metalness,normalScale,...p}=o;return new THREE.MeshLambertMaterial({map:t?.map,...p});}const m=new THREE.MeshStandardMaterial({map:t?.map,normalMap:t?.normalMap,roughness:.92,...o});return m;};
    const lam=(t,o={})=>{const{normalScale,...p}=o;return hi<2?new THREE.MeshLambertMaterial({map:t?.map,...p}):new THREE.MeshLambertMaterial({map:t?.map,normalMap:t?.normalMap,...o});};
    const add=(g,m,cast=true,recv=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=cast;o.receiveShadow=recv;G.add(o);return o;};

    progress(.3,'Esculpindo as montanhas');await wait();
    const near=[
      {x:31,z:-31,r:14,h:22,seed:1,sx:1.25,taper:.66},{x:20.5,z:-15.5,r:6.2,h:9.5,seed:21,sx:1.25,taper:.8},{x:9,z:-46,r:12,h:30,seed:2,taper:.6},{x:47,z:-6,r:15,h:20,seed:3,sz:1.3,taper:.74},
      {x:-7,z:-62,r:11,h:27,seed:4,taper:.58},{x:39,z:22,r:15,h:22,seed:9,taper:.7},{x:8,z:46,r:16,h:24,seed:10,sx:1.6,taper:.7},{x:-32,z:34,r:15,h:19,seed:11,taper:.66}];
    const far=[{x:-46,z:-92,r:13,h:22,seed:5,taper:.45},{x:-84,z:-78,r:15,h:17,seed:6,taper:.4},{x:-24,z:-118,r:19,h:36,seed:7,taper:.5},{x:-120,z:-40,r:22,h:20,seed:8,taper:.5},{x:-112,z:22,r:22,h:24,seed:12,taper:.5},{x:32,z:-110,r:26,h:44,seed:13,taper:.6},{x:-66,z:-140,r:22,h:30,seed:14,taper:.4}];
    const A=hi>1?110:64,H=hi>1?46:28,gs=[];
    for(const m of near){gs.push(mesa({...m,A,H}));await wait();}
    for(const m of far)gs.push(mesa({...m,A:56,H:22}));
    this.cliffs=add(mergeGeometries(gs),lam(T.rock,{vertexColors:true,normalScale:new THREE.Vector2(.95,.95)}),false,false);
    // pedras soltas em volta do terraço
    const R=rng(5),bs=[];
    for(let i=0;i<34;i++){const a=R()*6.283,rr=12.4+R()*8,s=.35+R()*1.3;if(a>2.6&&a<4.5&&R()<.55)continue;const g=new THREE.IcosahedronGeometry(1,hi>1?3:2),p=g.attributes.position;
      for(let k=0;k<p.count;k++){const x=p.getX(k),y=p.getY(k),z=p.getZ(k),n=.72+.6*fbm3(x*1.3+i*9,y*1.3,z*1.3,3);p.setXYZ(k,x*n*s*1.2,y*n*s*.8,z*n*s);}
      g.computeVertexNormals();paint(g,c=>c.set(i%3?'#a07866':'#85605a'));g.translate(Math.cos(a)*rr,-.75,Math.sin(a)*rr);bs.push(g);}
    // areia com dunas
    const sand=new THREE.PlaneGeometry(420,420,hi>1?110:70,hi>1?110:70);sand.rotateX(-Math.PI/2);{const p=sand.attributes.position,u=sand.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=Math.hypot(x,z),k=smooth(11,45,d);p.setY(i,-1.35-k*2.8+k*(fbm3(x*.035,1,z*.035,3)-.4)*6);u.setXY(i,x*.09,z*.09);}}
    sand.computeVertexNormals();add(sand,lam(T.sand),false,true);
    const bi=bs.map(g=>{g=g.index?g.toNonIndexed():g;return g;});add(mergeGeometries(bi),lam(T.rock,{vertexColors:true}),true,true);

    progress(.55,'Assentando o piso de pedra');await wait();
    const slab=std(T.slab,{roughness:.78,normalScale:new THREE.Vector2(1.1,1.1)});
    const fl=new THREE.CircleGeometry(11.4,72);fl.rotateX(-Math.PI/2);{const p=fl.attributes.position,u=fl.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)*.27,p.getZ(i)*.27);}
    add(fl,slab,false,true);
    const skirt=new THREE.CylinderGeometry(11.4,12.2,2.2,72,1,true);skirt.translate(0,-1.1,0);{const u=skirt.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*18,u.getY(i)*.6);}add(skirt,lam(T.rock,{color:'#9a6a55'}),false,true);
    // plataforma circular
    const disc=std(T.disc,{roughness:.95,normalScale:new THREE.Vector2(.9,.9)});
    const dg=new THREE.CircleGeometry(PLATFORM_R,96);dg.rotateX(-Math.PI/2);dg.translate(0,.09,0);add(dg,disc,false,true);
    const rim=new THREE.TorusGeometry(PLATFORM_R,.045,10,96);rim.rotateX(Math.PI/2);rim.translate(0,.045,0);
    const rim2=new THREE.CylinderGeometry(PLATFORM_R+.03,PLATFORM_R+.05,.09,96,1,true);rim2.translate(0,.045,0);
    add(mergeGeometries([rim,rim2]),std(T.wood,{color:'#7a4a38',roughness:.8}),false,true);
    // arquibancada em arco (direita e fundo)
    const st=[];for(let k=0;k<4;k++)st.push(arcStep(7+k*.95,7+(k+1)*.95+.02,k*.30,(k+1)*.30,-1.02,2.35));
    // laterais dos degraus
    add(mergeGeometries(st),std(T.slab,{color:'#e0bfae',roughness:.82}),true,true);
    const cheeks=[];for(const a of[-1.02,2.35])for(let k=0;k<4;k++){const b=new THREE.BoxGeometry(.97,.30*(k+1),.34);b.translate(7+k*.95+.48,.15*(k+1),a<0?-.15:.15);b.rotateY(-a);cheeks.push(b);}
    const plaster=std(T.plaster,{roughness:.86,color:'#e8d3c6'});add(mergeGeometries(cheeks),plaster);
    // mureta baixa do lado da paisagem
    const wall=[];{const N=5,a0=2.62,a1=5.0;for(let i=0;i<N;i++){const p=[];for(let j=0;j<=6;j++){const a=lerp(a0,a1,(i+.06+j/6*.88)/N);p.push(V(Math.cos(a)*10.9,.2,Math.sin(a)*10.9));}wall.push(loft(p,()=>({x:.24,y:.24,n:5}),{steps:12,seg:16,uvLen:.4}));}}
    add(mergeGeometries(wall),plaster);

    progress(.68,'Erguendo a estrutura');await wait();
    // costelas de reboco que cruzam por cima do terraço, ligadas por ripas de madeira
    const ribs=[],curves=[];
    for(const o of[0,1]){const f=o*2.1;const c=new THREE.CatmullRomCurve3([V(1.2+f*.5,-1,-10.9-f*.1),V(1.5+f*.6,3.1,-9.6),V(3.0+f*.7,6.6,-5.8),V(5.6+f*.55,8.0,-.4),V(8.6+f*.3,6.9,5.0),V(11+f*.1,3.0,9.4),V(12,-1,11.6)]);curves.push(c);
      ribs.push(loft(c,t=>{const k=Math.abs(t-.5)*2;return{x:lerp(.26,.62,k*k),y:lerp(.18,.42,k*k),n:3.2};},{steps:46,seg:22,uvLen:.35}));}
    add(mergeGeometries(ribs),plaster);
    const slats=[];for(let i=0;i<30;i++){const t=.17+i/29*.66,a=curves[0].getPointAt(t),b=curves[1].getPointAt(t),d=b.clone().sub(a);a.addScaledVector(d,-.28);b.addScaledVector(d,.28);const up=curves[0].getTangentAt(t);slats.push(loft([a,a.clone().lerp(b,.5),b],()=>({x:.075,y:.03,n:6}),{steps:2,seg:8,up,uvLen:.5}));}
    add(mergeGeometries(slats),std(T.wood,{roughness:.7}));
    // luminárias penduradas
    this.lamp=new THREE.MeshBasicMaterial({color:'#ffd9a0',toneMapped:false});const lg=[],lc=[];
    for(const[t,l]of[[.30,1.5],[.40,2.1],[.52,1.7],[.63,2.4]]){const p=curves[1].getPointAt(t);const s=new THREE.SphereGeometry(.13,14,10);s.scale(1,1.25,1);s.translate(p.x-.3,p.y-l,p.z);lg.push(s);const c=new THREE.CylinderGeometry(.008,.008,l-.1,5);c.translate(p.x-.3,p.y-l/2,p.z);lc.push(c);const cap=new THREE.CylinderGeometry(.05,.1,.09,12);cap.translate(p.x-.3,p.y-l+.17,p.z);lc.push(cap);}
    add(mergeGeometries(lg),this.lamp,false,false);add(mergeGeometries(lc),new THREE.MeshLambertMaterial({color:'#2a1c18'}),true,false);
    this.lounge(add,T,plaster);this.village(add,T);

    progress(.8,'Plantando as palmeiras');await wait();
    const leaf=leafMaterial(this.time,hi<2),trunks=[],lv=[],nuts=[];
    const P=[[-4.6,-8.2,6.4,1.5,21],[-6.6,-9.8,8.6,1.6,31],[-1.7,-10.4,7.4,1.0,33],[9.4,-8.4,7.8,1.4,44],[12.4,-5.0,9.4,1.5,57],[-11.6,-4.4,7.2,1.8,62],[-12.6,3.6,8.4,1.2,71],[-7.6,10.6,7.6,1.4,82],[14.2,5.4,9,1.4,95],[4.2,13.4,8.2,1.5,101]];
    for(const[x,z,h,l,s]of hi<2?P.filter((_,i)=>![1,4,8].includes(i)):P){const p=palm(s,h,l,hi);for(const g of[p.trunk,p.leaves,p.nuts])g.translate(x,-.2,z);trunks.push(p.trunk);lv.push(p.leaves);nuts.push(p.nuts);}
    const bu=[[-3.6,-9.4,'banana',1.5],[-5.4,-9.0,'agave',1.0],[-2.4,-9.9,'fern',.9],[7.2,-9.6,'banana',1.9],[8.8,-9.6,'fern',1.3],[10.3,-7.9,'banana',2.2],[11.2,-6.2,'agave',1.4],[12,-3.6,'banana',2],[12,-1.4,'fern',1.4],[12.2,1.4,'banana',2.1],[11.9,3.6,'agave',1.3],[-9.6,-6.8,'fern',1.1],[-11.8,-.6,'agave',1.2],[-10.6,6.6,'banana',1.8],[-8.8,8.6,'fern',1.3],[6,12.6,'banana',2.1],[2,12.8,'fern',1.4],[9.4,10.2,'agave',1.4]];
    (hi<2?bu.filter((_,i)=>i%3!==2):bu).forEach(([x,z,k,s],i)=>{const g=bush(i*7+3,k,s);const onStep=x>6.5&&Math.hypot(x,z)<11.4&&Math.atan2(z,x)>-1.0;g.translate(x,onStep?1.15:-.05,z);lv.push(g);});
    add(mergeGeometries(trunks),lam(T.bark));add(mergeGeometries(lv),leaf);add(mergeGeometries(nuts),new THREE.MeshLambertMaterial({vertexColors:true}));
    // poeira dourada no ar
    const n=90,pp=new Float32Array(n*3),rr=rng(8);for(let i=0;i<n;i++){const a=rr()*6.28,d=2+rr()*9;pp.set([Math.cos(a)*d,.3+rr()*4,Math.sin(a)*d],i*3);}
    const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));
    const cv=document.createElement('canvas');cv.width=cv.height=32;const x=cv.getContext('2d'),gr=x.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,32,32);
    this.dust=new THREE.Points(pg,new THREE.PointsMaterial({map:new THREE.CanvasTexture(cv),size:.035,transparent:true,opacity:.55,depthWrite:false,color:'#ffd8a0',blending:THREE.AdditiveBlending}));this.scene.add(this.dust);
    G.traverse(o=>{o.matrixAutoUpdate=false;o.updateMatrix();});
  }
  // sofá curvo com almofadas, mesa e braseiro
  lounge(add,T,plaster){
    const seat=[],back=[],cush=[],a0=-.78,a1=.12,arc=(r,y,p0=a0,p1=a1)=>{const p=[];for(let i=0;i<=8;i++){const a=lerp(p0,p1,i/8);p.push(V(Math.cos(a)*r,y,Math.sin(a)*r));}return p;};
    seat.push(loft(arc(8.55,.98),()=>({x:.52,y:.20,n:6}),{steps:26,seg:20,uvLen:.4}));back.push(loft(arc(9.02,1.42),t=>({x:.15,y:.34*(1-.35*Math.pow(Math.abs(t-.5)*2,4)),n:4}),{steps:26,seg:20,uvLen:.4}));
    add(mergeGeometries([...seat,...back]),plaster);
    const cc=['#4a3b42','#6d4b43','#3c3a48','#8a6350','#54444a'];
    for(let i=0;i<8;i++){const a=lerp(a0+.09,a1-.09,i/7),g=new RoundedBoxGeometry(.50,.46,.17,4,.075);g.rotateX(-.30);g.rotateY(Math.PI/2-a+(i%2?.14:-.1)+Math.PI);g.translate(Math.cos(a)*8.70,1.40,Math.sin(a)*8.70);paint(g,c=>c.set(cc[i%5]));cush.push(g);}
    const pad=loft(arc(8.48,1.20,a0+.03,a1-.03),()=>({x:.42,y:.065,n:5}),{steps:26,seg:18});paint(pad,c=>c.set('#5a4a4c'));pad.deleteAttribute('uv');cush.forEach(g=>g.deleteAttribute('uv'));
    add(mergeGeometries([pad,...cush.map(g=>g)].map(g=>g.index?g.toNonIndexed():g)),new THREE.MeshLambertMaterial({vertexColors:true}));
    // braseiro de pedra
    const bowl=new THREE.LatheGeometry([[0,.0],[.34,0],[.30,.10],[.46,.34],[.52,.42],[.47,.43],[.40,.34],[0,.30]].map(p=>new THREE.Vector2(...p)),32);bowl.translate(5.6,0,-3.9);add(bowl,new THREE.MeshStandardMaterial({color:'#4a3a36',roughness:.7}));
    const em=new THREE.CircleGeometry(.41,24);em.rotateX(-Math.PI/2);em.translate(5.6,.36,-3.9);
    this.ember=add(em,new THREE.MeshBasicMaterial({color:'#ff7a2a'}),false,false);
    this.flames=[];const cv=document.createElement('canvas');cv.width=64;cv.height=128;const x=cv.getContext('2d');const g=x.createRadialGradient(32,92,2,32,84,40);g.addColorStop(0,'rgba(255,244,190,1)');g.addColorStop(.3,'rgba(255,170,60,.85)');g.addColorStop(.7,'rgba(230,70,20,.28)');g.addColorStop(1,'rgba(200,40,0,0)');x.scale(1,1);x.beginPath();x.moveTo(32,2);x.bezierCurveTo(44,44,62,66,56,98);x.bezierCurveTo(50,128,14,128,8,98);x.bezierCurveTo(2,66,22,44,32,2);x.fillStyle=g;x.fill();
    const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;
    for(let i=0;i<5;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));s.center.set(.5,.1);s.position.set(5.6+(i-2)*.11,.36,-3.9+((i*7)%3-1)*.1);s.userData.o=i*1.7;this.scene.add(s);this.flames.push(s);}
  }
  // casas brancas em cúpula no alto do paredão
  village(add,T){
    const g=[],w=[];const R=rng(3);
    const rc=new THREE.Raycaster();this.cliffs.updateMatrixWorld();
    for(const[x,z,r,k]of[[19.6,-16.6,2.0,.55],[16.9,-15.6,1.25,.35],[22.6,-14.6,1.55,.5],[24.3,-16.8,1.8,.7],[18.6,-19,1.4,1.1],[20.6,-13.4,1.0,.2]]){
      rc.set(V(x,80,z),V(0,-1,0));const y=(rc.intersectObject(this.cliffs)[0]?.point.y??6)+k;
      const s=new THREE.SphereGeometry(r,28,14,0,6.283,0,1.571);s.scale(1.25,.86,1.1);s.translate(x,y,z);g.push(s);const c=new THREE.CylinderGeometry(r*1.25,r*1.3,2.6,28,1,true);c.scale(1,1,.88);c.translate(x,y-1.3,z);g.push(c);
      const d=V(-x,0,-z).normalize();for(let i=-1;i<2;i++){const e=new THREE.CapsuleGeometry(.16,.34,3,8);const a=Math.atan2(d.z,d.x)+i*.42;e.translate(x+Math.cos(a)*r*1.27,y-.55,z+Math.sin(a)*r*1.14);w.push(e);}}
    add(mergeGeometries(g),new THREE.MeshLambertMaterial({map:T.plaster.map,color:'#f4e2da'}),false,false);
    this.windows=add(mergeGeometries(w),new THREE.MeshBasicMaterial({color:'#5a3a34'}),false,false);
  }
  mood(k){
    const m=MOODS[k]||MOODS.sunset;this.cur=k;this.sky.set(m);const s=V(...m.sun).normalize();
    // no pôr do sol o sol desenhado fica baixo; a luz sobe um pouco pra sombra não esticar demais
    const l=s.clone();l.y=Math.max(l.y,.36);l.normalize();this.sun.position.copy(l).multiplyScalar(38);
    this.sun.color.copy(m.sunCol);this.sun.intensity=m.sunI;this.hemi.color.copy(m.hs);this.hemi.groundColor.copy(m.hg);this.hemi.intensity=m.hi;
    this.scene.fog=new THREE.FogExp2(m.fog,m.fogD);this.baseExp=m.exp;
    const n=k==='night';this.lamp.color.set(n?'#ffd596':'#ffe3b8');this.windows.material.color.set(n?'#ffc36a':k==='sunset'?'#c98a52':'#5d4740');this.dust.material.color.set(n?'#a8c0ff':'#ffd8a0');
    this.refreshShadows();
  }
  refreshShadows(){this.r.shadowMap.needsUpdate=true;}
  update(t){this.time.value=t;this.dust.rotation.y=t*.012;this.dust.position.y=Math.sin(t*.3)*.12;
    this.flames.forEach((f,i)=>{const o=f.userData.o,k=.75+.3*Math.sin(t*7+o)+.14*Math.sin(t*13.7+o*2);f.scale.set(.32+.05*Math.sin(t*9+o),.62*k,1);f.material.opacity=.65+.25*Math.sin(t*11+o);});}
}
