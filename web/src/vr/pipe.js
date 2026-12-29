// Desenho em duas camadas: o cenário em resolução ajustável e a interface sempre na resolução nativa da tela.
// Assim o texto fica nítido mesmo quando o celular precisa aliviar o cenário.
import * as THREE from 'three';
export const UI_LAYER=3;
export const toUI=o=>{o.traverse(q=>q.layers.set(UI_LAYER));return o;};
const target=(w,h,n)=>{const t=new THREE.WebGLRenderTarget(w,h,{samples:n,colorSpace:THREE.SRGBColorSpace,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});t.texture.internalFormat='RGBA8';t.isXRRenderTarget=true;return t;}; // aplica tom e sRGB como se fosse a tela
const quad=(frag,u)=>{const m=new THREE.ShaderMaterial({uniforms:u,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:frag,depthTest:false,depthWrite:false,toneMapped:false,fog:false});const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);q.frustumCulled=false;return q;};
export class Pipe{
  constructor(r,scene,aa=[4,4]){this.r=r;this.aa=aa;this.world=this.full=null;this.oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    // o cenário entra como fundo da camada da interface, com um leve realce de nitidez
    const b=quad('uniform sampler2D t;uniform vec2 px,sz;uniform float k,dim;void main(){vec2 v=gl_FragCoord.xy/sz;vec3 c=texture2D(t,v).rgb;vec3 a=texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb;gl_FragColor=vec4(clamp(c+(c-a*.25)*k,0.,1.)*dim,1.);}',{t:{value:null},px:{value:new THREE.Vector2()},sz:{value:new THREE.Vector2()},k:{value:.28},dim:{value:1}});
    b.renderOrder=-1000;b.layers.set(UI_LAYER);scene.add(b);this.m=b.material;
    this.end=new THREE.Scene();this.endQ=quad('uniform sampler2D t;uniform vec2 sz;void main(){gl_FragColor=vec4(texture2D(t,gl_FragCoord.xy/sz).rgb,1.);}',{t:{value:null},sz:{value:new THREE.Vector2()}});this.end.add(this.endQ);}
  fit(k,w,h){const t=this[k];if(!t||t.width!==w||t.height!==h){t?.dispose();this[k]=target(w,h,this.aa[k==='world'?0:1]);this.made=k;}return this[k];}
  pass(t,scene,views,layer){const W=t.width,H=t.height;for(const v of views){v.cam.layers.set(layer);t.viewport.set(v.x*W,0,v.w*W,H);t.scissor.set(v.x*W,0,v.w*W,H);t.scissorTest=views.length>1;this.r.setRenderTarget(t);this.r.render(scene,v.cam);}}
  // Quando um site aberto no painel usa WebGL, alguns celulares misturam o recorte de tela dele com o nosso.
  // Por isso nada é desenhado direto na tela: só a imagem pronta, com o recorte reaplicado na marra.
  sync(){const g=this.r.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight;g.enable(g.SCISSOR_TEST);g.scissor(0,0,w-1,h-1);g.scissor(0,0,w,h);g.disable(g.SCISSOR_TEST);}
  // views: [{cam,x,w}] em fração da tela; lens: malha opcional que recebe a imagem pronta
  render(scene,views,scale,lens,fresh=true){const r=this.r,s=r.getSize(new THREE.Vector2()),d=r.getDrawingBufferSize(new THREE.Vector2()),W=Math.max(2,Math.round(s.x*scale)),H=Math.max(2,Math.round(s.y*scale));
    this.made=null;const w=this.fit('world',W,H);if(this.made==='world')fresh=true;const f=this.fit('full',d.x,d.y),u=this.m.uniforms;if(fresh)this.pass(w,scene,views,0);
    u.t.value=w.texture;u.px.value.set(1/W,1/H);u.sz.value.copy(d);this.pass(f,scene,views,UI_LAYER);
    r.setRenderTarget(null);r.setViewport(0,0,s.x,s.y);this.sync();if(lens){lens.m.uniforms.t.value=f.texture;r.render(lens.sc,this.oc);}else{const e=this.endQ.material.uniforms;e.t.value=f.texture;e.sz.value.copy(d);r.render(this.end,this.oc);}}
}
