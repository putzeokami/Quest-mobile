// Vídeo do celular ou das capturas, tocando dentro do painel.
import * as THREE from 'three';
export class Movie{
  constructor(blob,name,on){this.name=name;this.on=on;this.w=1280;this.h=720;this.ready=false;this.u=URL.createObjectURL(blob);const v=this.v=document.createElement('video');v.playsInline=true;v.src=this.u;v.onloadedmetadata=()=>{if(!v.videoWidth){this.error='Este arquivo não tem imagem que o celular saiba abrir.';}else{this.w=v.videoWidth;this.h=v.videoHeight;}on();};v.onloadeddata=()=>{this.tex=new THREE.VideoTexture(v);this.tex.colorSpace=THREE.SRGBColorSpace;this.tex.anisotropy=8;this.ready=true;on();};v.onplay=v.onpause=v.onended=on;v.onerror=()=>{this.error='O celular não conseguiu abrir este vídeo.';on();};v.play().catch(()=>on());}
  toggle(){this.v.paused?this.v.play().catch(()=>{}):this.v.pause();} pointer(t){if(t==='up')this.toggle();} pause(p){if(p)this.v.pause();}
  close(){this.v.pause();this.v.removeAttribute('src');this.v.load();URL.revokeObjectURL(this.u);this.tex?.dispose();}
}
