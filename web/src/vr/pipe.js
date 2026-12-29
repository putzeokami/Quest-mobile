// Desenho em duas camadas: o cenário em resolução ajustável e a interface sempre na resolução nativa da tela.
// Assim o texto fica nítido mesmo quando o celular precisa aliviar o cenário.
import * as THREE from 'three';
export const UI_LAYER=3;
export const toUI=o=>{o.traverse(q=>q.layers.set(UI_LAYER));return o;};
export class Pipe{
  constructor(r){this.r=r;this.rt=null;this.sc=new THREE.Scene();this.oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    this.m=new THREE.ShaderMaterial({uniforms:{t:{value:null},px:{value:new THREE.Vector2()},k:{value:.28},dim:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'uniform sampler2D t;uniform vec2 px;uniform float k,dim;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb;vec3 a=texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb;gl_FragColor=vec4(clamp(c+(c-a*.25)*k,0.,1.)*dim,1.);}',depthTest:false,depthWrite:false,toneMapped:false});
    const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.m);q.frustumCulled=false;this.sc.add(q);}
  // Quando um site aberto no painel usa WebGL, alguns celulares misturam o recorte de tela dele com o nosso
  // e a cena fica preta. Trocar o estado de propósito obriga o aparelho a aplicar o valor certo.
  sync(){const g=this.r.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight;g.enable(g.SCISSOR_TEST);g.scissor(0,0,w-1,h-1);g.scissor(0,0,w,h);g.disable(g.SCISSOR_TEST);}
  // views: [{cam,x,y,w,h}] em fração da tela
  render(scene,views,scale){this.sync();const r=this.r,s=r.getSize(new THREE.Vector2()),W=Math.max(2,Math.round(s.x*scale)),H=Math.max(2,Math.round(s.y*scale));
    if(!this.rt||this.rt.width!==W||this.rt.height!==H){this.rt?.dispose();const t=this.rt=new THREE.WebGLRenderTarget(W,H,{samples:4,colorSpace:THREE.SRGBColorSpace,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});t.texture.internalFormat='RGBA8';t.isXRRenderTarget=true;} // aplica tom e sRGB como se fosse a tela
    const t=this.rt;for(const v of views){v.cam.layers.set(0);t.viewport.set(v.x*W,0,v.w*W,H);t.scissor.set(v.x*W,0,v.w*W,H);t.scissorTest=views.length>1;r.setRenderTarget(t);r.render(scene,v.cam);}
    r.setRenderTarget(null);this.m.uniforms.t.value=t.texture;this.m.uniforms.px.value.set(1/W,1/H);r.setViewport(0,0,s.x,s.y);r.render(this.sc,this.oc);
    r.autoClear=false;r.clearDepth();if(views.length>1)r.setScissorTest(true);for(const v of views){v.cam.layers.set(UI_LAYER);r.setViewport(v.x*s.x,0,v.w*s.x,s.y);if(views.length>1)r.setScissor(v.x*s.x,0,v.w*s.x,s.y);r.render(scene,v.cam);}
    r.setScissorTest(false);r.setViewport(0,0,s.x,s.y);r.autoClear=true;this.sync();}
}
