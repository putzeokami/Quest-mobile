// Mãos: posiciona os controles diante da câmera, mira no alvo, desenha o laser e o arco de salto.
import * as THREE from 'three';
import {createController} from './model.js';
import {damp} from '../core/util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export class Hand{
  constructor(side,scene,detail){this.side=side;this.m=side==='left'?-1:1;this.obj=createController(side,detail);this.obj.scale.setScalar(1.12);scene.add(this.obj);this.inp={};this.aim={x:this.m*.18,y:.05};this.q=new THREE.Quaternion();this.pos=V();this.first=true;this.kick=0;
    const g=new THREE.CylinderGeometry(.0011,.0022,1,8,1,true);g.rotateX(-Math.PI/2);g.translate(0,0,-.5);const n=g.attributes.position.count,c=new Float32Array(n*4);for(let i=0;i<n;i++){const k=-g.attributes.position.getZ(i);c.set([1,1,1,k<.5?.85:.25],i*4);}g.setAttribute('color',new THREE.BufferAttribute(c,4));
    this.laser=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,toneMapped:false,fog:false}));this.laser.renderOrder=60;this.laser.frustumCulled=false;scene.add(this.laser);
    this.dot=new THREE.Group();const a=new THREE.Mesh(new THREE.CircleGeometry(.0085,24),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,depthTest:false,toneMapped:false,fog:false})),b=new THREE.Mesh(new THREE.RingGeometry(.0085,.0115,24),new THREE.MeshBasicMaterial({color:'#000',transparent:true,opacity:.4,depthTest:false,toneMapped:false,fog:false}));a.renderOrder=62;b.renderOrder=61;this.dot.add(a,b);this.ring=a;scene.add(this.dot);}
  update(dt,t,cam,target,hit,active,visible,vr,moving,low,calm){
    const h=Math.tan(cam.fov*Math.PI/360)*.52,hw=h*cam.aspect,m=this.m;
    const bx=vr?.17:Math.min(.292,hw*.50),by=vr?-.235:-h*.84;
    this.lo=damp(this.lo||0,low?1:0,10,dt);const bob=(calm?0:Math.sin(t*1.4+m)*.0016)+(moving?Math.sin(t*9+m)*.004:0);this.kick=damp(this.kick,this.inp.trigger?1:0,20,dt);
    const local=V(m*bx*(1+this.lo*.42)+this.aim.x*.03*(active?1:0),by+bob-this.lo*.05-(1-(this.rise??1))*.34+this.aim.y*.02,-.52+this.kick*.006);cam.localToWorld(local);
    const tgt=active?target:cam.localToWorld(V(m*.30,-.05,-2.2));
    const M=new THREE.Matrix4().lookAt(local,tgt,V(0,1,0)),q=new THREE.Quaternion().setFromRotationMatrix(M);q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),-m*.10));
    if(this.first){this.q.copy(q);this.first=false;}this.q.slerp(q,1-Math.exp(-(active?26:9)*dt));this.obj.position.copy(local);this.obj.quaternion.copy(this.q);this.obj.visible=visible;this.obj.updateMatrixWorld(true);this.obj.userData.animate(this.inp,dt);
    const mz=this.muzzle=this.obj.localToWorld(this.obj.userData.muzzle.clone());
    this.laser.visible=visible&&active;this.dot.visible=active&&!!hit;
    if(active){const d=target.distanceTo(mz);this.laser.position.copy(mz);this.laser.lookAt(target);this.laser.rotateY(Math.PI);this.laser.scale.set(1,1,hit?d:Math.min(d,1.1));if(hit){this.dot.position.copy(target);if(hit.normal)this.dot.lookAt(target.clone().add(hit.normal));else this.dot.lookAt(cam.getWorldPosition(V()));const s=(this.inp.trigger?.72:1)*target.distanceTo(cam.getWorldPosition(V()))/2;this.dot.scale.setScalar(s);}}
  }
}
export class Teleport{
  constructor(scene,limit){this.limit=limit;this.g=new THREE.Group();scene.add(this.g);this.N=26;this.line=new THREE.InstancedMesh(new THREE.SphereGeometry(.014,8,6),new THREE.MeshBasicMaterial({color:'#fff',toneMapped:false,transparent:true,opacity:.9}),this.N);this.line.frustumCulled=false;this.g.add(this.line);
    this.mark=new THREE.Group();for(const[a,b,o]of[[.26,.30,.95],[0,.24,.25]]){const r=new THREE.Mesh(new THREE.RingGeometry(a,b,40),new THREE.MeshBasicMaterial({color:'#5aa8ff',transparent:true,opacity:o,toneMapped:false,depthWrite:false,side:2}));r.rotation.x=-Math.PI/2;this.mark.add(r);}this.g.add(this.mark);this.g.visible=false;}
  update(on,from,dir,t){this.g.visible=on;if(!on)return;const v=dir.clone().multiplyScalar(5.2);v.y+=1.6;const p=from.clone(),M=new THREE.Matrix4();let end=null;const pts=[p.clone()];for(let i=0;i<120&&!end;i++){v.y-=9.8*.02;p.addScaledVector(v,.02);if(p.y<.1){p.y=.1;end=p.clone();}pts.push(p.clone());}
    end??=p;this.ok=end.y<.2&&Math.hypot(end.x,end.z)<this.limit;for(let i=0;i<this.N;i++){const f=((i+t*3%1)/this.N)*(pts.length-1),k=Math.min(pts.length-2,f|0);M.makeTranslation(pts[k].clone().lerp(pts[k+1],f-k));this.line.setMatrixAt(i,M);}this.line.instanceMatrix.needsUpdate=true;const col=this.ok?'#5aa8ff':'#ff5a5a';this.line.material.color.set(this.ok?'#fff':col);this.mark.children.forEach(m=>m.material.color.set(col));this.mark.position.copy(end).y=.115;this.mark.scale.setScalar(1+.05*Math.sin(t*5));this.end=end;}
}
