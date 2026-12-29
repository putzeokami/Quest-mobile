// Espaço escuro onde fica a tela de conta, antes do ambiente tropical.
import * as THREE from 'three';
export class Lobby{
  constructor(scene){this.g=new THREE.Group();scene.add(this.g);const M=o=>new THREE.MeshBasicMaterial({fog:false,toneMapped:false,depthWrite:false,...o});
    const sg=new THREE.SphereGeometry(60,32,20),p=sg.attributes.position,c=[],a=new THREE.Color('#05060c'),b=new THREE.Color('#2a2148'),d=new THREE.Color('#0a0b14'),o=new THREE.Color();for(let i=0;i<p.count;i++){const y=p.getY(i)/60;o.copy(y>0?a:d).lerp(b,Math.pow(Math.max(0,1-Math.abs(y+.02)*2.1),2.4)*(p.getZ(i)<0?1:.4));c.push(o.r,o.g,o.b);}
    sg.setAttribute('color',new THREE.Float32BufferAttribute(c,3));const dome=new THREE.Mesh(sg,M({vertexColors:true,side:THREE.BackSide}));dome.renderOrder=-9;this.g.add(dome);
    this.rings=[];for(let i=0;i<5;i++){const r=1.5+i*i*.42+i*.5,m=new THREE.Mesh(new THREE.RingGeometry(r,r+.012+i*.004,96),M({color:i%2?'#ff9d6e':'#8b7dff',transparent:true,opacity:.5/(1+i*.55)}));m.rotation.x=-Math.PI/2;m.position.set(0,.02,-1.1);this.rings.push(m);this.g.add(m);}
    const n=140,q=new Float32Array(n*3);for(let i=0;i<n;i++){const a=i*2.39996,r=3+(i*7919%100)/100*16;q.set([Math.cos(a)*r,.2+(i*104729%100)/100*7,Math.sin(a)*r-2],i*3);}const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(q,3));
    this.dots=new THREE.Points(pg,new THREE.PointsMaterial({size:.03,color:'#b9b4ff',transparent:true,opacity:.6,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));this.g.add(this.dots);this.g.visible=false;}
  update(t){if(!this.g.visible)return;this.dots.rotation.y=t*.02;this.rings.forEach((r,i)=>{r.scale.setScalar(1+.025*Math.sin(t*.8-i*.8));r.material.opacity=.5/(1+i*.55)*(.7+.3*Math.sin(t*1.2-i*.9));});}
}
