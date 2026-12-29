// Modo VR Box: dois olhos lado a lado e pré-distorção de barril em malha (barata pra GPU de celular).
import * as THREE from 'three';
export class Stereo{
  constructor(r){this.r=r;this.cam=new THREE.StereoCamera();this.sc=new THREE.Scene();this.oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);const G=[];const pos=[],uv=[],idx=[],N=28;
    for(const e of[0,1]){const b=pos.length/3;for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=i/N*2-1,y=j/N*2-1,r2=x*x+y*y,k=1.0/(1+.17*r2+.06*r2*r2);pos.push((x*k*1.2)*.5+(e?.5:-.5),y*k*1.2,0);uv.push((i/N+e)*.5,j/N);}
      for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=b+j*(N+1)+i;idx.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
    this.m=new THREE.ShaderMaterial({uniforms:{t:{value:null}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 v;void main(){vec2 e=vec2(fract(v.x*2.),v.y);float k=smoothstep(0.,.03,e.x)*smoothstep(1.,.97,e.x)*smoothstep(0.,.03,e.y)*smoothstep(1.,.97,e.y);gl_FragColor=vec4(texture2D(t,v).rgb*k,1.);}',depthTest:false,depthWrite:false,toneMapped:false});
    const q=new THREE.Mesh(g,this.m);q.frustumCulled=false;this.sc.add(q);}
  render(scene,camera,ipd,lens){const r=this.r,s=r.getSize(new THREE.Vector2()),w=s.x/2,h=s.y;camera.updateMatrixWorld();this.cam.eyeSep=ipd;this.cam.aspect=.5;this.cam.update(camera);
    r.setScissorTest(true);for(const[c,x]of[[this.cam.cameraL,0],[this.cam.cameraR,w]]){r.setScissor(x,0,w,h);r.setViewport(x,0,w,h);r.render(scene,c);}r.setScissorTest(false);r.setViewport(0,0,s.x,h);
    if(lens){const d=r.getDrawingBufferSize(new THREE.Vector2());if(!this.t||this.t.image.width!==d.x||this.t.image.height!==d.y){this.t?.dispose();this.t=new THREE.FramebufferTexture(d.x,d.y);this.t.minFilter=this.t.magFilter=THREE.LinearFilter;}
      r.copyFramebufferToTexture(this.t);this.m.uniforms.t.value=this.t;r.render(this.sc,this.oc);}}
}
