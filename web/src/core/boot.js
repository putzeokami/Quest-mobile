// Sequência de abertura: preto → animação → logo. Só usa transform e opacity,
// que o celular anima fora da thread principal: não trava enquanto o cenário é montado.
import {sfx} from './audio.js';
const $=s=>document.querySelector(s),W=ms=>new Promise(r=>setTimeout(r,ms));
export class Boot{
  constructor(){this.e=$('#boot');const d=$('#sparks');let h='';for(let i=0;i<54;i++){const a=i*2.39996,r=34+((i*37)%60),s=2+((i*7)%4),t=(i%18)*.11;h+=`<b style="--x:${(Math.cos(a)*r).toFixed(1)}vmax;--y:${(Math.sin(a)*r*.62).toFixed(1)}vmax;--s:${s}px;--t:${t.toFixed(2)}s"></b>`;}d.innerHTML=h;}
  // 1. tela preta
  async black(){await W(1100);}
  // 2. animação: anéis e pontos de luz se alinham; repete enquanto o cenário não termina
  anim(){this.e.classList.add('anim');this.t0=performance.now();}
  async ready(work){await work;const el=performance.now()-this.t0;await W(Math.max(0,4200-el));}
  // 3. logo: entra, fica e sai
  async logo(){this.e.classList.add('logo');sfx.boot();await W(3300);this.e.classList.add('out');await W(1000);}
  async done(){this.e.classList.add('off');await W(900);this.e.hidden=true;}
}
