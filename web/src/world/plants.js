import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {rng,loft,paint,lerp} from '../core/util.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
// junta triângulos crus (posição, cor, peso do vento)
class Buf{constructor(){this.p=[];this.n=[];this.c=[];this.w=[];this.i=[];}
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('sway',new THREE.Float32BufferAttribute(this.w,1));g.setIndex(this.i);return g;}
  v(p,n,c,w){this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.c.push(c.r,c.g,c.b);this.w.push(w);return this.p.length/3-1;}
}
const cA=new THREE.Color('#2e4a16'),cB=new THREE.Color('#8f9e2c'),cC=new THREE.Color('#c9a642'),cD=new THREE.Color('#1d3a1c'),cE=new THREE.Color('#5f8a34');
// folha de palmeira: nervura curvada + folíolos dobrados em V
function frond(B,o,yaw,pitch,len,droop,R,leaf){
  const dir=V(Math.cos(yaw),0,Math.sin(yaw)),side=V(-dir.z,0,dir.x),pts=[];let p=o.clone(),a=pitch;const N=14,st=len/N;
  for(let i=0;i<=N;i++){pts.push({p:p.clone(),t:dir.clone().multiplyScalar(Math.cos(a)).add(V(0,Math.sin(a),0))});p.addScaledVector(pts[i].t,st);a-=droop/N*(1+i/N);}
  const at=t=>{const f=t*N,i=Math.min(N-1,f|0),k=f-i;return{p:pts[i].p.clone().lerp(pts[i+1].p,k),t:pts[i].t.clone().lerp(pts[i+1].t,k).normalize()};};
  const dry=R()<.13;const col=new THREE.Color(),col2=new THREE.Color();
  // nervura
  let prev=null;for(let i=0;i<=N;i++){const q=pts[i],up=V().crossVectors(side,q.t).normalize(),w=.035*(1-i/N)+.006,t=i/N;col.copy(cC).lerp(cB,.5);
    const a1=B.v(q.p.clone().addScaledVector(side,w),up,col,t*t),b1=B.v(q.p.clone().addScaledVector(side,-w),up,col,t*t);if(prev)B.i.push(prev[0],prev[1],a1,prev[1],b1,a1);prev=[a1,b1];}
  for(let i=0;i<leaf;i++)for(const s of[1,-1]){
    const t=.10+.9*(i+R()*.6)/leaf,q=at(Math.min(t,.999)),up=V().crossVectors(side,q.t).normalize();if(up.y<0)up.negate();
    const L=len*.30*Math.sin(Math.PI*(.13+.80*t))*(0.85+R()*.3),out=side.clone().multiplyScalar(s).addScaledVector(q.t,.55+.6*t).addScaledVector(up,.22-.55*R()*.6).normalize();
    const mid=q.p.clone().addScaledVector(out,L*.5),tip=q.p.clone().addScaledVector(out,L).add(V(0,-L*(.22+.25*R()),0)),wd=q.t.clone().multiplyScalar(L*.055+.008);
    const n=up.clone().multiplyScalar(.8).addScaledVector(side,-s*.45).normalize();
    col.copy(cA).lerp(cB,.25+.55*R());if(dry)col.lerp(cC,.7);col2.copy(col).lerp(cC,.35+.3*R());const w=t*t;
    const a0=B.v(q.p,n,col,w),m1=B.v(mid.clone().add(wd),n,col,w+.12),m2=B.v(mid.clone().sub(wd),n,col,w+.12),e=B.v(tip,n,col2,w+.3);
    B.i.push(a0,m1,m2,m1,e,m2);
  }
}
export function palm(seed,h,lean,q){
  const R=rng(seed),yaw=R()*6.28,d=V(Math.cos(yaw),0,Math.sin(yaw));
  const top=d.clone().multiplyScalar(lean).setY(h);
  const pts=[V(0,-.3,0),d.clone().multiplyScalar(lean*.12).setY(h*.25),d.clone().multiplyScalar(lean*.42).setY(h*.6),top];
  const trunk=loft(pts,t=>{const r=lerp(.20,.105,Math.pow(t,.6))+(t<.06?.09*(1-t/.06):0)+(t>.95?.05:0);return{x:r,y:r};},{steps:22,seg:10,uvLen:.9});
  const B=new Buf(),n=q>1?21:15,lf=q>1?34:22;
  for(let i=0;i<n;i++){const k=i/n;frond(B,top.clone().add(V(0,.05,0)),i*2.399+R()*.3,lerp(1.15,-.35,Math.pow(k,.8)),h*.10+2.25+R()*.5,lerp(1.5,1.35,k),R,lf);}
  const nuts=[];for(let i=0;i<5;i++){const s=new THREE.SphereGeometry(.10,8,6);s.translate(top.x+Math.cos(i*1.3)*.17,top.y-.08-R()*.08,top.z+Math.sin(i*1.3)*.17);paint(s,c=>c.set('#6b4a22'));nuts.push(s);}
  return{trunk,leaves:B.geo(),nuts:mergeGeometries(nuts)};
}
// folha larga (tipo bananeira)
function blade(B,o,yaw,pitch,len,width,droop,R,c1,c2){
  const dir=V(Math.cos(yaw),0,Math.sin(yaw)),side=V(-dir.z,0,dir.x);let p=o.clone(),a=pitch;const N=9,st=len/N;let pr=null;const col=new THREE.Color(),mx=R();
  for(let i=0;i<=N;i++){const t=i/N,tan=dir.clone().multiplyScalar(Math.cos(a)).add(V(0,Math.sin(a),0)),up=V().crossVectors(side,tan).normalize();if(up.y<0&&pitch<1.4)up.negate();
    const w=width*Math.pow(Math.sin(Math.PI*Math.min(1,.06+t*.94)),.65)*(t<.18?t/.18*.9+.1:1);
    col.copy(c1).lerp(c2,mx*.6+t*.35);const k=t*t;const e=.32*w;
    const nL=up.clone().addScaledVector(side,-.45).normalize(),nR=up.clone().addScaledVector(side,.45).normalize();
    const l=B.v(p.clone().addScaledVector(side,w).addScaledVector(up,e),nL,col,k),m=B.v(p.clone(),up,col.clone().lerp(cC,.35),k),r=B.v(p.clone().addScaledVector(side,-w).addScaledVector(up,e),nR,col,k);
    if(pr)B.i.push(pr[0],pr[1],l,pr[1],m,l,pr[1],pr[2],m,pr[2],r,m);pr=[l,m,r];p.addScaledVector(tan,st);a-=droop/N*(1+t);}
}
export function bush(seed,kind,scale){
  const R=rng(seed),B=new Buf(),n=kind==='agave'?26:kind==='fern'?24:13;
  for(let i=0;i<n;i++){const k=i/n,y=i*2.399+R()*.4;
    if(kind==='agave')blade(B,V(0,.05,0),y,lerp(1.35,.2,k),scale*(.75+R()*.2),.055*scale,.25,R,cD,new THREE.Color('#7f9c6e'));
    else if(kind==='fern')blade(B,V(0,.05,0),y,lerp(1.3,.45,k),scale*(.8+R()*.4),.06*scale,1.5,R,cA,cE);
    else blade(B,V(Math.cos(y)*.06,.05,Math.sin(y)*.06),y,lerp(1.45,.75,k),scale*(.9+R()*.5),.17*scale,1.35,R,cD,cE);}
  return B.geo();
}
export function leafMaterial(uTime,still){
  const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,emissive:'#3a3a08',emissiveIntensity:.22});
  if(still)return m; // sem vento no modo Leve
  m.onBeforeCompile=s=>{s.uniforms.uTime=uTime;
    s.vertexShader='attribute float sway;uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float ph=uTime*1.3+position.x*.7+position.z*.9;transformed.x+=sin(ph)*sway*.07;transformed.y+=sin(ph*1.7+1.)*sway*.05;transformed.z+=cos(ph*.8)*sway*.06;`);};
  return m;
}
