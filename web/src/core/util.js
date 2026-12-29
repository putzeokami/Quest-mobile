import * as THREE from 'three';
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export const damp=(a,b,l,dt)=>lerp(a,b,1-Math.exp(-l*dt));
export const wait=()=>new Promise(r=>setTimeout(r,0));

// gerador pseudoaleatório com semente, pra cena sair sempre igual
export function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

const h3=(x,y,z)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,2147483647-1274126177);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
export function noise3(x,y,z){
  const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z);let u=x-xi,v=y-yi,w=z-zi;
  u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
  const L=lerp;
  return L(L(L(h3(xi,yi,zi),h3(xi+1,yi,zi),u),L(h3(xi,yi+1,zi),h3(xi+1,yi+1,zi),u),v),
           L(L(h3(xi,yi,zi+1),h3(xi+1,yi,zi+1),u),L(h3(xi,yi+1,zi+1),h3(xi+1,yi+1,zi+1),u),v),w);
}
export function fbm3(x,y,z,o=4){let a=.5,s=0,t=0;for(let i=0;i<o;i++){s+=a*noise3(x,y,z);t+=a;x*=2.03;y*=2.03;z*=2.03;a*=.5;}return s/t;}

// loft: varre uma seção superelíptica ao longo de um caminho
export function loft(points,section,{steps=40,seg=20,up=new THREE.Vector3(0,1,0),closed=false,caps=true,uvLen=1}={}){
  const curve=points instanceof THREE.Curve?points:new THREE.CatmullRomCurve3(points,closed);
  const pos=[],uv=[],idx=[],P=new THREE.Vector3(),T=new THREE.Vector3(),X=new THREE.Vector3(),Y=new THREE.Vector3();
  const len=curve.getLength();
  for(let i=0;i<=steps;i++){
    const t=i/steps;curve.getPointAt(closed?t%1:t,P);curve.getTangentAt(closed?t%1:t,T);
    X.crossVectors(up,T);if(X.lengthSq()<1e-6)X.set(1,0,0);X.normalize();Y.crossVectors(T,X).normalize();
    const s=section(t);const n=s.n||2;
    for(let j=0;j<=seg;j++){
      const a=j/seg*Math.PI*2,c=Math.cos(a),q=Math.sin(a);
      const cx=Math.sign(c)*Math.pow(Math.abs(c),2/n)*s.x,cy=Math.sign(q)*Math.pow(Math.abs(q),2/n)*s.y;
      pos.push(P.x+X.x*cx+Y.x*cy,P.y+X.y*cx+Y.y*cy,P.z+X.z*cx+Y.z*cy);
      uv.push(j/seg,t*len*uvLen);
    }
  }
  const w=seg+1;
  for(let i=0;i<steps;i++)for(let j=0;j<seg;j++){const a=i*w+j,b=a+1,c=a+w,d=c+1;idx.push(a,b,c,b,d,c);}
  if(caps&&!closed)for(const e of[0,steps]){
    curve.getPointAt(e/steps,P);const c=pos.length/3;pos.push(P.x,P.y,P.z);uv.push(.5,.5);
    for(let j=0;j<seg;j++){const a=e*w+j;e?idx.push(a,a+1,c):idx.push(a+1,a,c);}
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  // costura suave no fechamento do perfil
  const N=g.attributes.normal;
  for(let i=0;i<=steps;i++){const a=i*w,b=a+seg;const x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l);}
  if(closed)for(let j=0;j<w;j++){const a=j,b=steps*w+j;const x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l);}
  return g;
}
export function paint(g,fn){
  const p=g.attributes.position,c=new Float32Array(p.count*3),o=new THREE.Color();
  for(let i=0;i<p.count;i++){fn(o,p.getX(i),p.getY(i),p.getZ(i),i);c[i*3]=o.r;c[i*3+1]=o.g;c[i*3+2]=o.b;}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;
}
