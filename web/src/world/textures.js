// Texturas procedurais: tudo é calculado na GPU na abertura, sem nenhum arquivo de imagem.
import * as THREE from 'three';
const LIB=`precision highp float;varying vec2 vUv;uniform vec2 res;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.7));}
float vn(vec2 p,vec2 P){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(h1(mod(i,P)),h1(mod(i+vec2(1,0),P)),f.x),mix(h1(mod(i+vec2(0,1),P)),h1(mod(i+vec2(1,1),P)),f.x),f.y);}
float fbm(vec2 p,vec2 P){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p,P);p*=2.;P*=2.;a*=.5;}return s/.984;}
float fbm(vec2 p,float P){return fbm(p,vec2(P));}
// voronoi periódico: x=distância à borda, y=id
vec2 voro(vec2 p,float P){vec2 n=floor(p),f=fract(p),mg,mr;float md=8.;float id=0.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j);vec2 o=h2(mod(n+g,P))*.8+.1;vec2 r=g+o-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;id=h1(mod(n+g,P)+3.1);}}
 md=8.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(i,j);vec2 o=h2(mod(n+g,P))*.8+.1;vec2 r=g+o-f;if(dot(mr-r,mr-r)>1e-5)md=min(md,dot(.5*(mr+r),normalize(r-mr)));}
 return vec2(md,id);}
`;
const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));const sc=new THREE.Scene();sc.add(quad);quad.frustumCulled=false;
export function bake(r,frag,w,h,{srgb=true,repeat=true,uniforms={},mip=true,target}={}){
  const rt=target||new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:mip,minFilter:mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,colorSpace:srgb?THREE.SRGBColorSpace:THREE.NoColorSpace});
  rt.texture.wrapS=rt.texture.wrapT=repeat?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;
  rt.texture.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy());
  const m=new THREE.ShaderMaterial({vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:LIB+frag,uniforms:{res:{value:new THREE.Vector2(w,h)},...uniforms},depthTest:false,depthWrite:false,toneMapped:false});
  quad.material=m;const old=r.getRenderTarget();r.setRenderTarget(rt);r.render(sc,cam);r.setRenderTarget(old);m.dispose();
  return Object.assign(rt.texture,{userData:{rt}});
}
// de um height() gera albedo e normal
function pair(r,size,height,albedo,k){
  const map=bake(r,`${height}\n${albedo}\nvoid main(){gl_FragColor=vec4(alb(vUv),1.);}`,size,size);
  const normalMap=bake(r,`${height}\nvoid main(){vec2 e=1./res;float a=height(vUv-vec2(e.x,0)),b=height(vUv+vec2(e.x,0)),c=height(vUv-vec2(0,e.y)),d=height(vUv+vec2(0,e.y));vec3 n=normalize(vec3((a-b)*${k.toFixed(1)}*res.x/1024.,(c-d)*${k.toFixed(1)}*res.x/1024.,1.));gl_FragColor=vec4(n*.5+.5,1.);}`,size,size,{srgb:false});
  return{map,normalMap};
}
export function makeTextures(r,size){
  const T={};
  T.rock=pair(r,size,`float height(vec2 u){float s=fbm(u*vec2(3.,9.)+fbm(u*4.,4.)*.7,vec2(3.,9.));float c=abs(fbm(u*vec2(12.,5.),vec2(12.,5.))-.5)*2.;float f=fbm(u*28.,28.);return s*.55+c*.5+f*.28;}`,
   `vec3 alb(vec2 u){float a=height(u);float b=fbm(u*vec2(2.,14.),vec2(2.,14.));float f=fbm(u*60.,60.);float cr=smoothstep(.0,.13,abs(fbm(u*vec2(12.,5.),vec2(12.,5.))-.5)*2.);
    return mix(vec3(.50),vec3(1.),clamp(a*.95,0.,1.))*mix(vec3(.88,.8,.78),vec3(1.05,1.,.96),b)*(.8+.35*f)*mix(.55,1.,cr);}`,14);
  // lajes irregulares de pedra do terraço
  T.slab=pair(r,size,`vec2 wv(vec2 u){return u+vec2(fbm(u*8.,8.),fbm(u*8.+3.,8.))*.035;}
   float height(vec2 u){vec2 v=voro(wv(u)*5.,5.);float j=smoothstep(.015,.075,v.x);return j*(.55+.12*v.y)+fbm(u*22.,22.)*.3+fbm(u*70.,70.)*.14;}`,
   `vec3 alb(vec2 u){vec2 v=voro(wv(u)*5.,5.);float j=smoothstep(.012,.07,v.x);float a=fbm(u*9.,9.),b=fbm(u*48.,48.);
    vec3 c=mix(vec3(.115,.078,.07),vec3(.245,.165,.135),a);c=mix(c,vec3(.19,.15,.15),v.y*.55);c*=.72+.55*b;float sp=smoothstep(.72,.8,vn(u*150.,vec2(150.)));c=mix(c,vec3(.36,.27,.22),sp*.4);return c*mix(.42,1.,j);}`,11);
  T.plaster=pair(r,size/2,`float height(vec2 u){return fbm(u*10.,10.)*.6+fbm(u*45.,45.)*.4;}`,`vec3 alb(vec2 u){float a=fbm(u*5.,5.);return vec3(.9,.84,.79)*(.82+.24*a)*(.93+.12*fbm(u*50.,50.));}`,5);
  T.sand=pair(r,size/2,`float height(vec2 u){float w=fbm(u*5.,5.);return .5+.3*sin((u.y*22.+w*3.)*6.2832)*.5+fbm(u*40.,40.)*.5;}`,`vec3 alb(vec2 u){return mix(vec3(.45,.24,.16),vec3(.62,.36,.24),fbm(u*6.,6.))*(.8+.35*fbm(u*50.,50.));}`,5);
  T.wood=pair(r,size/2,`float height(vec2 u){float g=fbm(u*vec2(24.,3.),vec2(24.,3.));return g+fbm(u*vec2(80.,8.),vec2(80.,8.))*.35;}`,`vec3 alb(vec2 u){return mix(vec3(.17,.09,.055),vec3(.40,.235,.14),height(u)*.8);}`,8);
  T.bark=pair(r,size/2,`float height(vec2 u){float y=u.y*4.;float k=fract(y+.12*sin(u.x*6.2832*2.));return smoothstep(0.,.25,k)*(1.-k*.75)+fbm(u*vec2(30.,20.),vec2(30.,20.))*.4;}`,`vec3 alb(vec2 u){return mix(vec3(.13,.08,.06),vec3(.47,.32,.22),clamp(height(u)*.85,0.,1.));}`,10);
  // disco central: trama granulada com sulcos concêntricos
  const D=`float gr(float r,float a,float w){return smoothstep(w,w*.35,abs(r-a));}
   float height(vec2 u){vec2 p=(u-.5)*2.;float r=length(p),a=atan(p.y,p.x);
    float t=vn(p*150.,vec2(999.))*.5+vn(p*vec2(300.,260.),vec2(999.))*.5;
    float ring=sin(r*420.)*.12; float g=max(max(gr(r,.93,.012),gr(r,.80,.02)),max(gr(r,.755,.008),gr(r,.60,.006)));
    float dash=smoothstep(.2,.0,abs(fract(a*28.6479)-.5)-.12)*smoothstep(.022,.016,abs(r-.865));
    return t*.55+ring-g*1.4-dash*.35;}`;
  const s2=size*2;
  T.disc=pair(r,s2,D,`vec3 alb(vec2 u){vec2 p=(u-.5)*2.;float r=length(p),a=atan(p.y,p.x);float t=vn(p*150.,vec2(999.))*.5+vn(p*vec2(300.,260.),vec2(999.))*.5;float m=fbm(p*6.+20.,999.);
    vec3 c=mix(vec3(.17,.10,.08),vec3(.30,.185,.145),t);c*=.78+.42*m;
    c=mix(c,vec3(.16,.085,.07)*(.6+.8*t),smoothstep(.775,.785,r)*smoothstep(.945,.935,r)*.62);
    float g=max(max(gr(r,.93,.012),gr(r,.80,.02)),max(gr(r,.755,.008),gr(r,.60,.006)));
    float dash=smoothstep(.2,.0,abs(fract(a*28.6479)-.5)-.12)*smoothstep(.022,.016,abs(r-.865));
    c=mix(c,vec3(.60,.38,.26)*(.6+.6*t),dash*.8);return c*(1.-.72*g);}`,9);
  return T;
}
