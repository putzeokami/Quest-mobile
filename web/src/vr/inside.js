// "Entrar no jogo" no VR Box: o jogo enche a visão, a cabeça gira a câmera dele e uma leve curva dá sensação de profundidade.
// O jogo continua sendo o mesmo de celular: a imagem de cada olho vem da mesma tela, só que projetada em uma superfície funda.
import * as THREE from 'three';
import {S} from '../core/state.js';
import {clamp} from '../core/util.js';
import {UI_LAYER} from './pipe.js';
import {mapperFor} from '../run/mapper.js';
const NX=28,NY=18;
export class Inside{
  constructor(A,src,info){this.A=A;this.src=src;this.map=src.ctl||mapperFor(src,info);this.ui={hh:{},dd:{},hov:null};this.vis=true;this.g=new THREE.Group();
    this.face=new THREE.Mesh(new THREE.PlaneGeometry(1,1,NX,NY),new THREE.MeshBasicMaterial({color:'#000',toneMapped:false,fog:false,depthTest:false,depthWrite:false}));this.face.renderOrder=-5;this.face.frustumCulled=false;this.face.layers.set(UI_LAYER);this.face.userData.panel=this;this.g.add(this.face);A.scene.add(this.g);}
  // cada ponto fica na mesma direção para a cabeça, mas o chão vem mais para perto que o alto: isso é que cria a diferença entre os olhos
  shape(){const c=this.A.cam,k=[c.fov,c.aspect,S.gsize,S.depth,this.src.w,this.src.h].join();if(k===this.k)return;this.k=k;const t=Math.tan(c.fov*Math.PI/360),asp=this.src.w/this.src.h,f=this.A.vr==='box'?.84:.96;let tx=t*c.aspect*.5*f,ty=tx/asp;if(ty>t*f){ty=t*f;tx=ty*asp;}tx*=S.gsize;ty*=S.gsize;
    const p=this.face.geometry.attributes.position;for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){const u=i/NX*2-1,v=1-j/NY*2,b=(1-v)/2,r=2.6*(1-S.depth*(.42*b**1.4+.10*u*u));p.setXYZ(j*(NX+1)+i,u*tx*r,v*ty*r,-r);}p.needsUpdate=true;this.face.geometry.computeBoundingSphere();}
  hover(){return false;}
  press(uv,k){this.src.pointer('down',clamp(uv.x,.001,.999),clamp(1-uv.y,.001,.999),k==='left'?1:0);(this.at??={})[k]=uv.clone();return false;}
  drag(uv,k){if(!uv||!this.at?.[k])return;this.at[k].copy(uv);this.src.pointer('move',clamp(uv.x,.001,.999),clamp(1-uv.y,.001,.999),k==='left'?1:0);}
  release(k){const a=this.at?.[k];if(a){this.at[k]=null;this.src.pointer('up',a.x,1-a.y,k==='left'?1:0);}return false;}
  scrollBy(){return false;}
  update(dt){const A=this.A,c=A.cam;this.shape();this.g.position.copy(c.position);this.g.quaternion.copy(c.quaternion);this.g.updateMatrixWorld(true);if(!A.wins.some(w=>w.screen.src===this.src))this.src.update?.(dt);const t=this.src.tex,m=this.face.material;if(t&&m.map!==t){m.map=t;m.color.set('#fff');m.needsUpdate=true;}
    // cabeça: vira para um lado, a câmera do jogo vira junto
    const e=new THREE.Euler().setFromQuaternion(c.quaternion,'YXZ'),o=this.e;if(!o)this.e=e;else{let y=e.y-o.y;if(y>Math.PI)y-=2*Math.PI;if(y<-Math.PI)y+=2*Math.PI;const x=e.x-o.x;if(Math.abs(y)+Math.abs(x)>.0012){this.e=e;if(S.turn>.05&&Math.abs(y)<.6)this.map.look(-y*.32*S.turn,-x*.30*S.turn);}}}
  close(){if(!this.src.ctl)this.map.release();else this.src.ctl.release();for(const k of['left','right'])this.release(k);this.g.removeFromParent();this.face.geometry.dispose();this.face.material.dispose();}
}
