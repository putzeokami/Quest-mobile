import * as THREE from 'three';
import {bake} from './textures.js';
const C=h=>new THREE.Color(h);
// três horários do dia; o "por do sol" é o padrão das referências
export const MOODS={
  sunset:{name:'Pôr do sol',zen:C('#6f7fae'),mid:C('#e79aa0'),hor:C('#ffc37a'),glow:C('#fff0b0'),cl:C('#ffd9b8'),cd:C('#b9708e'),sun:[-.80,.24,-.62],sunCol:C('#ffb070'),sunI:4.2,hs:C('#e9a8b8'),hg:C('#5e3426'),hi:1.55,fog:C('#e0988a'),fogD:.0062,stars:0,exp:1,env:.55},
  morning:{name:'Manhã',zen:C('#3f86c9'),mid:C('#9ccbe6'),hor:C('#f3e3cc'),glow:C('#fff8df'),cl:C('#ffffff'),cd:C('#a9bfd6'),sun:[-.55,.62,-.45],sunCol:C('#fff0d8'),sunI:4.2,hs:C('#b9d9f2'),hg:C('#7a5a42'),hi:1.7,fog:C('#c9d8de'),fogD:.005,stars:0,exp:.95,env:.6},
  night:{name:'Noite estrelada',zen:C('#070b1e'),mid:C('#1b2450'),hor:C('#5b4a86'),glow:C('#c9d4ff'),cl:C('#5a5f98'),cd:C('#161a3a'),sun:[-.55,.55,-.6],sunCol:C('#a9bcff'),sunI:1.35,hs:C('#6272b8'),hg:C('#2a2030'),hi:1.0,fog:C('#3a3566'),fogD:.0075,stars:1,exp:1.05,env:.35},
};
const FRAG=`uniform vec3 zen,mid,hor,glow,cl,cd,sun;uniform float stars;
void main(){
 float az=vUv.x*6.2831853,el=mix(-.12,1.5708,vUv.y*vUv.y);
 vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));vec3 s=normalize(sun);
 float y=max(d.y,0.),sd=max(dot(d,s),0.);vec2 hs=normalize(s.xz),hd=normalize(d.xz+1e-5);float side=dot(hs,hd)*.5+.5;
 vec3 lowc=mix(mix(hor,mid,.62),hor,side*side);
 vec3 c=mix(lowc,mid,smoothstep(0.,.30,y+(1.-side)*.06));c=mix(c,zen,smoothstep(.16,.85,y));
 c+=glow*pow(sd,9.)*.30;c+=glow*pow(sd,70.)*.55;
 if(stars>.5){vec2 g=vec2(az*90./6.2832*4.,el*90.);vec2 i=floor(g),f=fract(g)-.5;float r=h1(i);float b=smoothstep(.12,.0,length(f-(h2(i+9.)-.5)*.6))*step(.86,r);c+=vec3(.8,.85,1.)*b*(r-.8)*5.*smoothstep(.02,.3,y);
   c+=vec3(.22,.18,.36)*pow(fbm(vec2(az*2.+el*3.,el*4.-az),99.),3.)*1.5*smoothstep(.1,.6,y);}
 // nuvens em duas camadas, projetadas num plano
 vec2 p=d.xz/(d.y+.20);
 float w=fbm(p*1.1+7.,999.);
 float a=fbm(p*vec2(1.5,2.6)+w*1.5,999.);float a2=fbm(p*vec2(1.5,2.6)+w*1.5+s.xz*.16,999.);
 float den=smoothstep(.47,.74,a)*smoothstep(.015,.14,y);
 float lit=clamp((a-a2)*4.5+.5,0.,1.);lit=mix(lit,1.,pow(sd,4.)*.6);
 vec3 cc=mix(cd,cl,lit);cc=mix(cc,glow,pow(sd,10.)*.5);cc=mix(cc,lowc,.35*(1.-smoothstep(.05,.4,y)));
 c=mix(c,cc,den*(stars>.5?.45:.88));
 float a3=fbm(p*vec2(3.2,8.)+w*2.+31.,999.);c=mix(c,mix(cl,glow,sd),smoothstep(.55,.85,a3)*.35*smoothstep(.03,.2,y)*(1.-stars*.7));
 float disk=smoothstep(.99915,.9996,dot(d,s));c=mix(c,mix(glow,vec3(1.),.5),disk);
 c=mix(c,lowc*.94,smoothstep(.02,-.05,d.y));
 gl_FragColor=vec4(c,1.);}`;
export class Sky{
  constructor(renderer,scene,w){
    this.r=renderer;this.scene=scene;this.w=w;this.rt=null;
    // cúpula com mais malha perto do horizonte
    const g=new THREE.SphereGeometry(400,64,32,0,Math.PI*2,0,Math.PI/2+.12),p=g.attributes.position,u=g.attributes.uv;
    for(let i=0;i<p.count;i++){const el=Math.asin(p.getY(i)/400);u.setY(i,Math.sqrt(Math.max(0,(el+.12)/(1.5708+.12))));}
    // u da SphereGeometry: x=-cos(phi), z=sin(phi) → az=PI-phi
    for(let i=0;i<p.count;i++)u.setX(i,.5-u.getX(i));
    this.mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,toneMapped:false,depthWrite:false}));
    this.mesh.renderOrder=-10;this.mesh.frustumCulled=false;scene.add(this.mesh);
    this.pm=new THREE.PMREMGenerator(renderer);
  }
  set(m){
    const u={};for(const k of['zen','mid','hor','glow','cl','cd'])u[k]={value:m[k]};u.sun={value:new THREE.Vector3(...m.sun).normalize()};u.stars={value:m.stars};
    const old=this.tex;this.tex=bake(this.r,FRAG,this.w,this.w/4,{uniforms:u});
    this.tex.wrapT=THREE.ClampToEdgeWrapping;
    this.mesh.material.map=this.tex;this.mesh.material.needsUpdate=true;old?.userData.rt.dispose();
    const s=new THREE.Scene(),d=this.mesh.clone();d.material=this.mesh.material;d.visible=true;s.add(d);
    const gr=new THREE.Mesh(new THREE.CircleGeometry(300,24),new THREE.MeshBasicMaterial({color:m.hg}));gr.rotation.x=-Math.PI/2;gr.position.y=-4;s.add(gr);
    const e=this.pm.fromScene(s,.02,.1,900);this.scene.environment=e.texture;this.scene.environmentIntensity=m.env;this.env?.dispose();this.env=e;
  }
}
