// Tela viva colada em uma área do painel: navegador, app, jogo ou vídeo.
import * as THREE from 'three';
import {UI_LAYER} from '../vr/pipe.js';
export class Screen{
  constructor(panel){this.p=panel;this.m=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({toneMapped:false,fog:false}));this.m.renderOrder=panel.order+3;this.m.visible=false;this.m.layers.set(UI_LAYER);this.m.frustumCulled=false;}
  set(rect,src){this.src=src||null;if(!rect||!src){this.m.visible=false;this.key=null;return;}
    // cabe inteiro na área, sem esticar
    const a=src.w/src.h;let{x,y,w,h}=rect;if(w/h>a){const n=h*a;x+=(w-n)/2;w=n;}else{const n=w/a;y+=(h-n)/2;h=n;}this.fit={x,y,w,h};
    const P=this.p,key=[x,y,w,h,P.w,P.h,P.width].map(v=>v.toFixed(1)).join();if(key!==this.key){this.key=key;const S=P.width/P.w,g=new THREE.PlaneGeometry(w*S,h*S,Math.max(8,Math.round(w*S*22)),1),q=g.attributes.position,cx=(x+w/2-P.w/2)*S,cy=(P.h/2-y-h/2)*S;for(let i=0;i<q.count;i++)q.setXYZ(i,...P.bend(q.getX(i)+cx,q.getY(i)+cy,.0035));this.m.geometry.dispose();this.m.geometry=g;}
    if(this.m.parent!==P.g)P.g.add(this.m);}
  update(dt){const s=this.src;if(!s)return;s.update?.(dt);if(s.tex&&this.m.material.map!==s.tex){this.m.material.map=s.tex;this.m.material.needsUpdate=true;}this.m.visible=!!s.tex&&s.ready!==false&&this.p.open>.9;}
}
