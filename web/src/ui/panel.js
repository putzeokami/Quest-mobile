// Painel flutuante: malha curva com espessura, cantos arredondados e a interface como textura.
import * as THREE from 'three';
import {UI} from './ui.js';
import {damp} from '../core/util.js';
import {toUI} from '../vr/pipe.js';
const M=(o)=>new THREE.MeshBasicMaterial({toneMapped:false,fog:false,transparent:true,...o});
function outline(w,h,r,n=8){const p=[],W=w/2,H=h/2;for(const[cx,cy,a]of[[W-r,H-r,0],[-W+r,H-r,1],[-W+r,-H+r,2],[W-r,-H+r,3]])for(let i=0;i<=n;i++){const t=(a+i/n)*Math.PI/2;p.push([cx+Math.cos(t)*r,cy+Math.sin(t)*r]);}
  const o=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],k=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.09));for(let j=0;j<k;j++)o.push([a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k]);}return o;}
let shadowTex;
function glowTex(){if(shadowTex)return shadowTex;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,128,128);x.filter='blur(6px)';x.fillStyle='#fff';x.beginPath();x.roundRect(14,14,100,100,8);x.fill();return shadowTex=new THREE.CanvasTexture(c);}
export class Panel{
  // width em metros; w/h em unidades de desenho; curve = raio da curvatura
  constructor(o){Object.assign(this,{curve:2.4,depth:.022,res:1.25,radius:22,opacity:.975},o);this.g=new THREE.Group();this.g.userData.panel=this;this.open=1;this.acts={};this.vis=true;this.ui=new UI(this.w,this.h,this.res);this.build();this.dirty=true;}
  bend(x,y,z=0){const R=this.curve,a=x/R;return[Math.sin(a)*(R-z),y,R-Math.cos(a)*(R-z)];}
  build(){
    this.g.clear();this.tex?.dispose();const W=this.width,H=W*this.h/this.w,r=this.radius/this.w*W,seg=Math.max(12,Math.round(W*22));this.H=H;
    this.tex=new THREE.CanvasTexture(this.ui.cv);this.tex.colorSpace=THREE.SRGBColorSpace;this.tex.anisotropy=8;this.tex.generateMipmaps=true;this.tex.minFilter=THREE.LinearMipmapLinearFilter;
    const bendG=(g,z)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const q=this.bend(p.getX(i),p.getY(i),z);p.setXYZ(i,...q);}g.computeVertexNormals();return g;};
    const front=new THREE.Mesh(bendG(new THREE.PlaneGeometry(W,H,seg,1),.001),M({map:this.tex,opacity:this.opacity,alphaTest:.01}));front.renderOrder=this.order+2;
    // amostra um nível mais fino da textura: letras nítidas em vez de borradas
    front.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','diffuseColor*=texture2D(map,vMapUv,-.8);');};this.face=front;front.userData.panel=this;
    // costas e borda, com brilho suave na aresta de cima
    const pts=outline(W-.002,H-.002,r),d=this.depth,pos=[],col=[],idx=[],n=pts.length;
    pts.forEach(([x,y])=>{const k=.12+.42*Math.pow(Math.max(0,y/H+.5),2);for(const[z,s]of[[0,1],[-d*.5,.75],[-d,.35]]){pos.push(...this.bend(x*(z===-d?.994:1),y*(z===-d?.994:1),z));col.push(k*s,k*s,k*s*1.06);}});
    for(let i=0;i<n;i++){const a=i*3,b=((i+1)%n)*3;for(const q of[0,1])idx.push(a+q,a+q+1,b+q,b+q,a+q+1,b+q+1);}
    const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));e.setAttribute('color',new THREE.Float32BufferAttribute(col,3));e.setIndex(idx);
    const edge=new THREE.Mesh(e,M({vertexColors:true,side:THREE.DoubleSide,opacity:.98}));edge.renderOrder=this.order+1;
    const back=new THREE.Mesh(bendG(new THREE.PlaneGeometry(W*.994,H*.994,seg,1),-d),M({color:'#101113',alphaMap:this.mask(),side:THREE.BackSide,opacity:.98}));back.renderOrder=this.order;
    // halo escuro que descola o painel do fundo
    const halo=new THREE.Mesh(bendG(new THREE.PlaneGeometry(W*1.28,H*1.28,seg,1),-d-.03),M({color:'#000',alphaMap:glowTex(),opacity:.38,depthWrite:false}));halo.renderOrder=this.order-1;
    this.g.add(halo,back,edge,front);
    if(this.grab){const L=Math.min(.34,W*.16),b=new THREE.CapsuleGeometry(.0085,L,4,10);b.rotateZ(Math.PI/2);this.bar=new THREE.Mesh(b,M({color:'#fff',opacity:.85}));this.bar.position.set(0,-H/2-.045,.012);this.bar.renderOrder=this.order+2;
      const ht=new THREE.Mesh(new THREE.PlaneGeometry(L+.16,.085),new THREE.MeshBasicMaterial({visible:false}));ht.position.copy(this.bar.position);ht.userData.grab=this;this.grabHit=ht;this.g.add(this.bar,ht);}
    if(this.screen){this.screen.key=null;}toUI(this.g);
  }
  mask(){const c=document.createElement('canvas');c.width=256;c.height=Math.max(16,Math.round(256*this.h/this.w));const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.fillStyle='#fff';x.beginPath();x.roundRect(0,0,c.width,c.height,this.radius*256/this.w);x.fill();return new THREE.CanvasTexture(c);}
  size(w,h,width){if(w===this.w&&h===this.h)return;this.w=w;this.h=h;this.width=width;this.ui.resize(w,h,this.res);this.build();this.dirty=true;}
  show(v){if(v&&!this.vis){this.open=0;}this.vis=v;}
  update(dt){
    this.open=damp(this.open,this.vis?1:0,this.speed||16,dt);if(!this.vis&&this.open<.02)this.open=0;this.g.visible=this.open>.01;
    if(this.g.visible){const k=.9+.1*this.open;this.g.scale.set(k,k*(.6+.4*this.open),k);this.face.material.opacity=this.opacity*this.open;}
    if(this.dirty&&this.g.visible){this.dirty=false;this.drew=true;this.ui.begin();const c=this.ui.c;c.save();c.beginPath();c.roundRect(0,0,this.w,this.h,this.radius);c.clip();this.draw(this.ui);c.restore();
      const g=c.createLinearGradient(0,0,0,this.h);g.addColorStop(0,'rgba(255,255,255,.30)');g.addColorStop(.2,'rgba(255,255,255,.08)');g.addColorStop(1,'rgba(255,255,255,.04)');c.strokeStyle=g;c.lineWidth=2;c.beginPath();c.roundRect(1,1,this.w-2,this.h-2,this.radius);c.stroke();
      this.tex.needsUpdate=true;}
  }
  // eventos do ponteiro, em uv
  xy(uv){return[uv.x*this.w,(1-uv.y)*this.h];}
  // k = qual mão. As duas podem usar o mesmo painel ao mesmo tempo
  hover(uv,k='right'){const u=this.ui;let id=null;if(uv){const[x,y]=this.xy(uv);id=u.at(x,y)?.id??null;}if(id!==u.hh[k]){u.hh[k]=id;this.dirty=true;return id!==null;}return false;}
  press(uv,k='right'){const[x,y]=this.xy(uv),h=this.ui.at(x,y),n=k==='left'?1:0;this.ui.dd[k]=h?.id;if(h?.raw){this.acts[k]={h,x,y,raw:true};h.raw('down',x,y,n);return false;}this.acts[k]={h,x,y,y0:y,moved:false,reg:h?.drag?null:this.ui.region(x,y)};if(h?.drag){h.drag(x);}this.dirty=true;return!!h;}
  drag(uv,k='right'){const a=this.acts[k];if(!a||!uv)return;const[x,y]=this.xy(uv);if(a.raw){if(Math.abs(x-a.x)+Math.abs(y-a.y)<.4)return;a.x=x;a.y=y;a.h.raw('move',x,y,k==='left'?1:0);return;}if(a.h?.drag){a.h.drag(x);this.dirty=true;return;}
    if(!a.moved&&Math.hypot(x-a.x,y-a.y0)>22){a.moved=true;this.ui.dd[k]=null;}if(a.moved&&a.reg){a.reg.S.v=Math.max(0,Math.min(a.reg.S.max,a.reg.S.v-(y-a.y)));this.dirty=true;}a.y=y;}
  release(k='right'){const a=this.acts[k];this.acts[k]=null;if(a?.raw){a.h.raw('up',a.x,a.y,k==='left'?1:0);return false;}this.ui.dd[k]=null;this.dirty=true;if(a&&!a.moved&&a.h?.click){a.h.click();return true;}return false;}
  scrollBy(uv,d){const[x,y]=this.xy(uv),q=this.ui.at(x,y);if(q?.wheel){q.wheel(x,y,d);return true;}const r=this.ui.region(x,y);if(r){r.S.v=Math.max(0,Math.min(r.S.max,r.S.v+d));this.dirty=true;return true;}return false;}
}
