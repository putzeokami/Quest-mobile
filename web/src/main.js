import * as THREE from 'three';
import {Environment,WALK_R} from './world/environment.js';
import {MOODS} from './world/sky.js';
import {Hand,Teleport} from './controllers/rig.js';
import {Win,Bar,Toast,Dialog,Keyboard,PAGES} from './ui/shell.js';
import {Stereo} from './vr/stereo.js';
import {Pipe,toUI,UI_LAYER} from './vr/pipe.js';
import {Remote} from './run/remote.js';
import {Play,playTouch} from './run/play.js';
import {Inside} from './vr/inside.js';
import {mapperFor} from './run/mapper.js';
import {Movie} from './run/video.js';
import {GAMES} from './run/games/index.js';
import {Input} from './core/input.js';
import {S,set,save,log,onChange,useAccount,leaveAccount,lastAccount} from './core/state.js';
import {accounts} from './core/accounts.js';
import {Boot} from './core/boot.js';
import {Lobby} from './world/lobby.js';
import {Login} from './ui/login.js';
import {bridge} from './core/bridge.js';
import {media} from './core/media.js';
import {apps} from './ui/apps.js';
import {sfx,ambient,setVol} from './core/audio.js';
import {clamp,damp} from './core/util.js';
const $=s=>document.querySelector(s),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const EYE=1.65;
const fail=(t,d)=>{$('#fail').hidden=false;$('#fail b').textContent=t;$('#fail p').textContent=d||'';$('#boot').hidden=true;};
window.addEventListener('error',e=>{if(!window.__ready)fail('Não consegui abrir a cena 3D',e.message);});
window.addEventListener('unhandledrejection',e=>{if(!window.__ready)fail('Não consegui abrir a cena 3D',String(e.reason?.message||e.reason));});

class App{
  async boot(){
    const B=this.B=new Boot();await B.black();B.anim();await new Promise(r=>setTimeout(r,700));
    await B.ready(this.build());await B.logo();this.showLogin();window.__ready=true;this.run();await B.done();
  }
  async build(){
    const cv=$('#gl');let r;try{r=this.r=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance',stencil:false});}catch(e){fail('Este aparelho não abriu o WebGL 2','Atualize o Chrome e o Android System WebView na Play Store e tente de novo.');return new Promise(()=>{});}
    r.toneMapping=THREE.ACESFilmicToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.shadowMap.autoUpdate=false;
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('A placa de vídeo reiniciou','Toque em Recarregar para voltar.');});
    const mem=navigator.deviceMemory||4,weak=mem<=3||(navigator.hardwareConcurrency||8)<=4;
    const lv=S.quality==='auto'?(weak?'low':'mid'):S.quality;// every: de quantos em quantos quadros o cenário parado é redesenhado (0 = só quando a visão mexe)
    this.Q={low:{detail:1,shadow:0,dpr:.9,ui:2,aa:[0,2],every:0},mid:{detail:2,shadow:1536,dpr:1.5,ui:2.6,aa:[2,4],every:4},high:{detail:2,shadow:2048,dpr:2.5,ui:3,aa:[4,4],every:1}}[lv];this.lite=lv==='low';
    // interface sempre nativa; só o cenário (ws) varia
    this.dpr=Math.min(devicePixelRatio||1,this.Q.ui);this.ws=Math.min(this.dpr,lv==='mid'?1.3:this.Q.dpr);
    this.scene=new THREE.Scene();this.pipe=new Pipe(r,this.scene,this.Q.aa);this.cam=new THREE.PerspectiveCamera(58,1,.04,900);this.cam.rotation.order='YXZ';this.player=V(0,EYE,.9);this.yaw=0;this.pitch=-.055;this.zoom=1;this.scene.add(this.cam);
    this.resize();addEventListener('resize',()=>this.resize());
    const prog=p=>{$('#boot em').style.transform=`scaleX(${p})`;};
    this.env=new Environment(r,this.scene,this.Q);await this.env.build(prog);this.env.mood(S.mood);
    prog(.9,'Montando os controles');await new Promise(r=>setTimeout(r));
    try{await document.fonts.load('600 20px Inter');}catch{}
    this.hands={right:new Hand('right',this.scene,this.Q.detail),left:new Hand('left',this.scene,this.Q.detail)};this.active='right';
    this.tp=new Teleport(this.scene,WALK_R);this.stereo=new Stereo(r);this.ray=new THREE.Raycaster();this.ray.layers.enableAll();for(const l of[this.env.sun,this.env.hemi])l.layers.enable(UI_LAYER);for(const k in this.hands){const h=this.hands[k];for(const o of[h.obj,h.laser,h.dot])toUI(o);}toUI(this.tp.g);
    this.ui=new THREE.Group();this.scene.add(this.ui);
    this.main=new Win(this,{});this.side=new Win(this,{width:2.0,side:true,order:4});this.side.show(false);this.side.open=0;this.bar=new Bar(this);this.toastP=new Toast();this.dlg=new Dialog();this.kbP=new Keyboard(this);this.login=new Login(this);this.lobby=new Lobby(this.scene);
    this.panels=[this.dlg,this.kbP,this.login,this.bar,this.main,this.side,this.toastP];for(const p of this.panels)this.ui.add(p.g);
    media.changed=()=>this.redraw();apps.changed=()=>this.redraw();apps.refresh();this.pollNotifs();
    bridge.on('contact',p=>this.savePerson(p.name,p.tel));bridge.on('back',()=>this.back());bridge.on('resume',()=>{apps.refresh();this.pollNotifs(true);this.redraw();});bridge.on('shizuku',()=>{if(this.stage==='home'&&bridge.shizuku()==='ok'){this.toast('Shizuku liberado','Seus apps agora abrem no painel.','Check');const a=this.want;this.want=null;if(a)this.openApp(a);}this.redraw();});bridge.on('notif',()=>{this.pollNotifs();this.redraw();});
    onChange((k,v)=>this.changed(k,v));
    this.input=new Input(this);playTouch(this);this.t=0;this.stage='boot';this.place();
    // desenha os dois espaços uma vez, escondidos atrás da abertura, pra não engasgar depois
    prog(.96);await new Promise(r=>setTimeout(r));this.frame(.016);await new Promise(r=>setTimeout(r));this.world(false);this.frame(.016);prog(1);
  }
  run(){let last=performance.now();this.fps=60;this.acc_={n:0,t:0};this.r.setAnimationLoop(n=>{if(n-last<14.2)return;/* telas de 90 e 120 Hz: 60 quadros bastam e esquentam menos */const dt=Math.min(.05,(n-last)/1000);if(this.full){last=n;this.full.update(dt);return;}this.meter(n-last);last=n;this.frame(dt);});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&media.rec)this.record();});
    setInterval(()=>{const k=[new Date().getMinutes(),bridge.battery()?.level,bridge.online(),!!media.rec].join();if(k!==this._bk){this._bk=k;this.bar.dirty=true;}if(this.main.page==='rapido'&&this.main.vis&&(this._rk=!this._rk)||media.rec)this.main.dirty=true;},2000);}
  // ---------- conta local e entrada ----------
  world(on){const e=this.env;this.wd=true;e.group.visible=e.sky.mesh.visible=on;e.dust.visible=on&&!this.lite;for(const f of e.flames)f.visible=on;this.lobby.g.visible=!on;}
  showLogin(){this.stage='login';this.world(false);this.player.set(0,EYE,.9);this.yaw=0;this.pitch=-.03;this.zoom=1;this.applyFov();this.cam.rotation.set(this.pitch,0,0,'YXZ');for(const p of[this.main,this.side,this.bar,this.toastP,this.dlg,this.kbP]){p.show(false);p.open=0;}for(const k in this.hands){this.hands[k].rise=0;this.hands[k].first=true;}$('#hud').hidden=true;this.place();this.login.speed=5;this.login.open=0;this.login.start();}
  async enter(a,fresh){
    if(this.stage!=='login')return;this.stage='enter';accounts.touch(a);this.acc=a;useAccount(a,fresh);media.acc=a.id;media.items=[];media.load().then(()=>this.redraw());sfx.enter();
    const W=ms=>new Promise(r=>setTimeout(r,ms)),F=$('#fade');this.login.speed=7;this.login.show(false);this.kbP.show(false);F.classList.add('slow');await W(350);F.classList.add('on');await W(950);
    // com a tela escura: troca o espaço escuro pelo terraço e aplica os ajustes da conta
    if(this.env.cur!==S.mood)this.env.mood(S.mood);for(const k of['shadows','fps','hands','volume','ambient'])this.changed(k,S[k]);this.input.labels();this.login.open=0;this.world(true);this.fly={t:0,d:4.2,to:{x:0,y:EYE,z:.9,p:-.055},from:{x:-1.6,y:4.4,z:9.4,p:-.26,yaw:-.20}};this.place();this.main.hist=[];this.main.st={};this.main.sec={};this.main.go('home',null,true);this.redraw();
    await W(120);F.classList.remove('on');
  }
  // fim do voo: Home, barra, controles e laser, um depois do outro
  async arrive(){this.stage='reveal';const W=ms=>new Promise(r=>setTimeout(r,ms));this.recenterQuiet();this.main.speed=3.2;this.main.show(true);this.main.open=0;sfx.open();await W(900);this.bar.speed=4.5;this.bar.show(true);this.bar.open=0;await W(650);this.rising=true;this.aim(.1,.1);await W(750);const h=$('#hud');h.hidden=false;h.classList.remove('in');void h.offsetWidth;h.classList.add('in');this.stage='home';this.main.speed=this.bar.speed=0;
    if(S.gyro){const ok=await this.input.gyro(true);if(!ok)set('gyro',false);}
    if(!S.seen){S.seen=true;log('Bem-vindo ao Quest Mobile','Abra o Menu rápido para mudar ambiente, brilho e VR Box.','Sparkles');await W(900);if(this.stage==='home'&&this.main.page==='home'&&!this.dlg.vis&&!this.kbP.vis)this.dlg.ask(`Oi, ${S.name}!`,'É sua primeira vez aqui. Quer ver rapidinho como usar os controles?',[{label:'Agora não'},{label:'Ver como usar',kind:'blue',click:()=>this.go('ajuda')}]);}}
  recenterQuiet(){this.cam.rotation.set(this.pitch,this.yaw,0,'YXZ');this.cam.updateMatrixWorld();this.place();}
  async logout(){if(this.stage!=='home')return;if(media.rec)await this.record();this.leaveFull();if(this.vr)await this.stopVR();this.stage='leave';for(const w of this.wins){w.browser?.close();w.job?.close();w.browser=w.job=null;}this.leaveCinema();this.movie?.close();this.movie=null;this.input.gyro(false);ambient(false);const F=$('#fade');F.classList.add('slow','on');$('#hud').hidden=true;await new Promise(r=>setTimeout(r,1000));this.viewMedia(null);leaveAccount();this.acc=null;media.items=[];this.rising=false;this.showLogin();F.classList.remove('on');}
  dropAccount(id){accounts.remove(id);media.wipe(id);}
  deleteAccount(){this.ask('Excluir esta conta?',`Apaga os ajustes, pessoas, sites e capturas de ${S.name} guardados no app. Não dá para desfazer.${bridge.native?' As cópias na galeria continuam.':''}`,'Excluir',async()=>{const id=this.acc.id;await this.logout();this.dropAccount(id);this.login.start();});}
  rename(){this.kb('Nome de usuário','',v=>{if(!v.trim())return;const p=accounts.problem(v,this.acc.id);if(p)return this.toast('Nome não aceito',p,'X');accounts.update(this.acc.id,{name:v.trim()});this.set('name',v.trim());},{value:S.name,max:20});}
  setAvatar(i){accounts.update(this.acc.id,{avatar:i});this.set('avatar',i);}
  changePass(){const go=()=>this.kb('Nova senha (vazio tira a senha)','',v=>{accounts.password(this.acc.id,v);this.toast(v?'Senha salva':'Conta sem senha',v?'Ela será pedida na próxima entrada.':'Você entra só tocando no avatar.','Lock');this.redraw();},{pass:true,max:32});
    if(this.acc.hash)this.kb('Senha atual','',v=>accounts.check(this.acc,v)?setTimeout(go,50):this.toast('Senha incorreta','A senha não foi alterada.','X'),{pass:true,max:32});else go();}
  resize(){this.full?.resize();const w=innerWidth||1,h=innerHeight||1;this.r.setPixelRatio(this.dpr);this.r.setSize(w,h,false);this.cam.aspect=w/h;this.applyFov();}
  applyFov(){const a=this.cam.aspect;let f=this.vr==='box'?84:this.vr?68:58;if(!this.vr&&a<1.65)f=2*Math.atan(Math.tan(47*Math.PI/180)/Math.max(a,.55))*180/Math.PI;this.cam.fov=clamp(f/(this.vr?1:this.zoom),22,100);this.cam.updateProjectionMatrix();}
  // ---------- posição dos painéis ----------
  place(){const y=this.headYaw();this.ui.position.set(this.player.x,0,this.player.z);this.ui.rotation.y=y;const d=S.dist;
    const at=(p,a,dist,h,t=0)=>{p.g.position.set(-Math.sin(a)*dist,h,-Math.cos(a)*dist);p.g.rotation.set(t,a,0,'YXZ');};
    at(this.main,0,(this.cinema?2.75:2.3)*d,this.cinema?1.8:1.67);at(this.side,1.02,2.3*d,1.62);at(this.bar,0,1.58*d,1.03,-.42);at(this.kbP,0,1.50*d,1.17,-.34);at(this.toastP,0,2.0*d,2.21,.1);at(this.dlg,0,1.75*d,1.6);at(this.login,0,1.95,1.68);}
  headYaw(){const e=new THREE.Euler().setFromQuaternion(this.cam.quaternion,'YXZ');return e.y;}
  recenter(){if(!this.input.gyroOn){this.pitch=-.055;}this.cam.updateMatrixWorld();this.place();sfx.open();this.main.show(true);this.bar.show(true);}
  // ---------- navegação ----------
  go(p,sec){this.main.show(true);if(!['navegador','jogar','videos'].includes(p))this.leaveCinema();if(!this.cinema)this.bar.show(true);this.main.go(p,sec||null);if(p==='meusapps'||p==='biblioteca')apps.refresh();this.redraw();sfx.open();}
  toggle(p){this.leaveCinema();if(this.main.vis&&this.main.page===p&&p!=='home'){this.main.show(false);sfx.back();this.redraw();}else this.go(p);}
  home(){if(this.full)return this.leaveFull();if(this.inside)return this.leaveInside();if(this.main.vis||this.bar.vis){this.hideAll();}else{this.main.show(true);this.bar.show(true);this.place();sfx.open();}this.redraw();}
  hideAll(){this.leaveCinema();this.main.show(false);this.side.show(false);this.bar.show(false);this.dlg.show(false);this.kbP.show(false);sfx.back();if(!this.hinted){this.hinted=true;this.toast('Menus escondidos','Toque em Início para trazer de volta.','House');}}
  closeWin(w){if(w===this.side){w.job?.close();w.browser?.close();w.job=w.browser=null;}w.show(false);sfx.back();this.redraw();}
  // passa a janela para o lado (ou de volta). Se as duas têm algo aberto, trocam de lugar
  pin(w){const m=this.main,d=this.side,p=w.page,k={jogar:'job',navegador:'browser'}[p],o=w===m?d:m;this.leaveCinema();
    if(k){const mine=w[k],other=o[k];o[k]=mine;w[k]=other;}
    const back=k&&w[k]&&o.vis&&o.page===p;o.go(p,w.sec[p]);if(!k)Object.assign(o.state(p),w.state(p));o.show(true);o.fit();
    if(back)w.fit();else if(w===d){if(k&&w[k]){w[k].close();w[k]=null;}w.show(false);}else if(p!=='home')w.go('home');
    if(o===d&&!back)this.toast('Janela ao lado',`${PAGES[p].title==='Em uso'?(d.job?.info.label||d.job?.info.name||'O app'):PAGES[p].title} foi para a sua esquerda.`,'Pin');this.redraw();}
  back(){if(this.stage==='login'){if(this.kbP.vis)this.kbP.show(false);else if(this.dlg.vis)this.dlg.show(false);else if(!this.login.back()&&bridge.native)bridge.exit();return;}if(this.stage!=='home')return;if(this.full){this.full.edit?this.full.setEdit(false):this.leaveFull();return;}if(this.kbP.vis){this.kbP.show(false);return;}if(this.dlg.vis){this.dlg.show(false);return;}if(this.inside){this.leaveInside();return;}if(this.vr){this.stopVR();return;}if(this.cinema){this.leaveCinema();return;}if(!this.main.vis){this.go(this.main.page);return;}if(this.main.back()){sfx.back();this.redraw();}else if(bridge.native)this.ask('Sair do Quest Mobile?','Volta para a tela inicial do celular.','Sair',()=>bridge.exit());}
  redraw(){for(const p of this.panels||[])p.dirty=true;} redrawSoon(){setTimeout(()=>{this.pollNotifs(true);this.redraw();},250);}
  help(){this.go('ajuda');}
  // ---------- avisos e perguntas ----------
  toast(t,x,ic){if(this.full)return this.full.say([t,x].filter(Boolean).join('. '));if(this.inside)this.place();this.toastP.say(t,x,ic);sfx.note();}
  ask(t,x,ok,f){this.dlg.ask(t,x,[{label:'Cancelar'},{label:ok,kind:ok==='Excluir'||ok==='Remover'?'red':'blue',click:()=>{f();this.redraw();}}]);sfx.open();}
  kb(t,v,ok,o){if(this.full)return this.full.ask(t,o||{},ok);if(this.inside)this.place();this.kbP.start(t,v,ok,o);sfx.open();}
  // ---------- ações reais ----------
  // tudo abre no painel; só sai do app quando a pessoa confirma
  outside(t,x,f){this.dlg.ask(t,x,[{label:'Cancelar'},{label:'Abrir fora',icon:'ExternalLink',kind:'blue',click:f}]);sfx.open();}
  // cada janela (principal e a do lado) tem o próprio site e o próprio app
  get wins(){return[this.main,this.side];}
  shape(kind,tall){const n=this.wins.filter(w=>w.job?.kind==='app'||w.browser).length,fps=this.lite||n?30:60;if(kind==='web')return this.lite?[1280,592,fps]:[1536,720,fps];const b=this.lite?720:864;if(tall)return[b,b*16/9,fps];/* deitado: no formato da tela do celular, para encher a tela cheia; no VR, mais quadrado, para encher cada olho */const W=innerWidth,H=innerHeight,a=this.vr?1.34:clamp(Math.max(W,H)/Math.min(W,H),1.5,2.34);return[Math.round(b*a/16)*16,b,fps];}
  web(u,w=this.main){if(bridge.native){if(w.browser&&!w.browser.error){w.browser.pause(false);w.browser.nav('go',u);}else{w.browser?.close();w.browser=null;w.browser=new Remote('web',u,...this.shape('web'),(e,r)=>this.onScreen(e,r));}}if(w===this.side){w.show(true);w.go('navegador');this.redraw();}else this.go('navegador');}
  search(q,w){this.web('https://duckduckgo.com/?kl=br-pt&q='+encodeURIComponent(q),w);}
  closeBrowser(w=this.main){w.browser?.close();w.browser=null;if(w===this.main)this.leaveCinema();this.redraw();}
  onScreen(e,r){const w=this.wins.find(w=>w.job===r||w.browser===r);if(!w)return;if(e.type==='input'&&!this.kbP.vis&&(this.full?.src===r||this.inside?.src===r||w.vis&&w.page===(r.kind==='web'?'navegador':'jogar')))this.kb(e.pass?'Senha':e.label||'Escrever na página','',v=>r.text(v,e.enter),{value:e.value||'',pass:e.pass});if(e.type==='blocked')this.toast('Bloqueado',e.text,'Lock');if(e.type==='closed'||e.type==='error'){if(this.full?.src===r)this.leaveFull();if(this.inside?.src===r)this.leaveInside();}if(e.type==='closed')r===w.job?this.closeJob(w):this.closeBrowser(w);this.redraw();}
  playGame(id){const g=GAMES.find(q=>q.id===id),w=this.main;if(!g)return;const run=()=>{if(w.job?.info!==g){w.job?.close();w.job=new g.cls(g,S.hi?.[id]||0,v=>{S.hi={...S.hi,[id]:v};save();});}this.go('jogar');};this.room(g.name,run,()=>{this.toSide();run();});}
  // já tem algo aberto: a pessoa escolhe entre trocar ou deixar os dois
  room(name,swap,both){const j=this.main.job;if(!j||j.error||(j.info.name||j.info.label)===name)return swap();this.dlg.ask(name,`${j.info.name||j.info.label} está aberto na janela principal.`,[{label:'Cancelar'},{label:'Trocar',click:swap},{label:'Deixar os dois',icon:'Pin',kind:'blue',click:both}]);sfx.open();}
  toSide(){const m=this.main,s=this.side;s.job?.close();s.job=m.job;m.job=null;s.go('jogar');s.show(true);}
  openApp(a,tall,w=this.main){const o=this.wins.find(q=>q!==w&&q.job?.info.pkg===a.pkg);if(o)return this.toast(a.label+' já está aberto',o===this.side?'Está na janela ao lado.':'Está na janela principal.','Info');
    if(w.job?.info.pkg===a.pkg&&!w.job.error&&(w.job.h>w.job.w)===!!tall){w===this.main?this.go('jogar'):w.show(true);return;}
    w.job?.close();w.job=null;w.job=new Remote('app',a.pkg,...this.shape('app',tall),(e,r)=>this.onScreen(e,r));w.job.info=a;if(a.game&&!tall)w.job.ctl=mapperFor(w.job,a);S.recent=[a.pkg,...S.recent.filter(x=>x!==a.pkg)].slice(0,12);save();if(w===this.main)this.go('jogar');else{w.show(true);w.go('jogar');sfx.open();}w.fit();this.redraw();}
  // ---------- tela cheia e jogo em volta ----------
  // o que está aberto na janela e pode encher a tela
  live(w){return w.page==='navegador'?w.browser:w.page==='jogar'?w.job:w.page==='videos'?this.movie:null;}
  async goFull(w=this.main){const s=this.live(w);if(!s||s.error||this.full)return;if(this.vr)await this.stopVR();this.leaveCinema();s.ctl?.release();if(media.rec)await this.record();s.pause?.(false);$('#hud').hidden=true;this.full=new Play(this,s,s.info);sfx.open();}
  leaveFull(){const f=this.full;if(!f)return;this.full=null;f.close();$('#hud').hidden=false;this.wd=true;this.wake=1;this.main.fit();this.side.fit();this.redraw();sfx.back();}
  // o jogo enche a visão: a cabeça gira a câmera dele
  goInside(w=this.main){const s=this.live(w);if(!s||s.error||s.v||this.inside)return;if(!this.vr)return this.vrMenu(()=>this.goInside(w));this.leaveCinema();this.back_=this.panels.filter(p=>p.vis&&p!==this.toastP&&p!==this.dlg&&p!==this.kbP);for(const p of this.back_)p.show(false);s.pause?.(false);this.inside=new Inside(this,s,s.info);document.body.classList.add('inside');sfx.open();
    this.toast('Dentro do jogo',this.vr==='box'?'Toque na tela: pula. Segure: anda para frente.':'Arraste fora do jogo ou vire o celular para olhar.','Glasses');}
  leaveInside(){const i=this.inside;if(!i)return;this.inside=null;i.close();document.body.classList.remove('inside');for(const p of this.back_)p.show(true);this.place();this.wd=true;this.redraw();sfx.back();}
  toggleCtl(w){const j=w.job;if(!j)return;if(j.ctl){j.ctl.release();j.ctl=null;}else{j.ctl=mapperFor(j,j.info);this.toast('Controles no jogo','ANDAR, A, B, X e gatilhos agora valem dentro do jogo.','Gamepad2');}this.redraw();}
  // quem recebe os analógicos e botões agora: o jogo ou a cena
  get ctl(){if(this.dlg.vis||this.kbP.vis)return null;if(this.inside)return this.inside.map;return this.wins.find(w=>w.vis&&w.page==='jogar'&&w.job?.ctl&&w.job.ready)?.job.ctl||null;}
  pads(side,name){if(this.full)return this.full.map;const c=this.ctl;if(!c||this.inside)return c;const h=this.hovers[side]||this.hover,p=h?.object.userData.panel;if((name==='trigger'||name==='a')&&h&&!(p?.ui.hh[side]==='scr'||p?.ui.hov==='scr'))return null;return c;}
  closeJob(w=this.main){w.job?.close();w.job=null;if(w===this.side)w.show(false);else{this.leaveCinema();if(w.page==='jogar'&&!w.back())w.go('home');}this.redraw();}
  playing(){const h=this.hover?.object.userData.panel,l=[h,...this.wins].filter(w=>w?.job?.stick&&w.vis&&w.page==='jogar');return l[0]?.job||null;}
  play(blob,name){this.movie?.close();this.movie=new Movie(blob,name,()=>{if(this.main.page==='videos')this.main.fit();this.redraw();});this.go('videos');}
  closeMovie(){this.movie?.close();this.movie=null;this.leaveCinema();this.main.fit();this.redraw();}
  pickVideo(){const i=document.createElement('input');i.type='file';i.accept='video/*';i.onchange=()=>i.files[0]&&this.play(i.files[0],i.files[0].name);i.click();}
  showing(p){return this.main.vis&&this.main.page===p||this.side.vis&&this.side.page===p;}
  toggleCinema(){this.cinema=!this.cinema;document.body.classList.toggle('fold',this.cinema);this.bar.show(!this.cinema);this.main.fit();this.place();this.redraw();}
  leaveCinema(){if(this.cinema)this.toggleCinema();}
  static url(v){v=v.trim();if(!v)return null;if(/^https?:\/\//i.test(v))return v;if(/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v))return'https://'+v;return null;}
  openWebPrompt(v,w){this.kb('Pesquisar ou digitar endereço','',t=>{t=t.trim();if(t)App.url(t)?this.web(App.url(t),w):this.search(t,w);},{value:v||''});}
  addSite(){this.kb('Endereço do site (ex.: youtube.com)','',v=>{const u=App.url(v);if(!u)return v.trim()&&this.toast('Endereço inválido','Use algo como youtube.com','X');const n=u.replace(/^https?:\/\/(www\.)?/,'').split(/[./]/)[0];S.web=[...S.web.filter(q=>q.url!==u),{url:u,name:n[0].toUpperCase()+n.slice(1)}];save();this.toast('Site salvo',u,'Globe');this.redraw();});}
  launch(a){const z=bridge.shizuku();if(z==='ok')return this.room(a.label,()=>this.openApp(a),()=>{this.toSide();this.openApp(a);});this.want=a;
    this.dlg.ask(a.label,z==='ask'?'Para abrir aqui no painel, falta você permitir o Shizuku.':z==='old'?'Abrir no painel precisa do Android 10 ou mais novo.':'Para rodar aqui dentro do painel, o Android exige o Shizuku ligado. Sem ele, o app só abre em tela cheia.',[{label:'Tela cheia',click:()=>{if(!apps.launch(a.pkg))this.toast('Não consegui abrir',a.label,'X');}},...(z==='old'?[]:[z==='ask'?{label:'Permitir',kind:'blue',click:()=>bridge.shizukuAsk()}:{label:'Como ligar',kind:'blue',click:()=>this.go('shizuku')}]),{label:'Fechar'}]);sfx.open();}
  appMenu(a){const f=S.fav.includes(a.pkg);this.dlg.ask(a.label,a.pkg,[{label:'Abrir',icon:'Play',kind:'blue',click:()=>this.launch(a)},...(bridge.shizuku()==='ok'?[{label:'Abrir ao lado',icon:'Pin',click:()=>this.openApp(a,false,this.side)}]:[]),{label:f?'Tirar dos favoritos':'Adicionar aos favoritos',icon:'Star',click:()=>{apps.fav(a.pkg);this.redraw();}},{label:'Informações do app',icon:'Info',click:()=>bridge.appInfo(a.pkg)},{label:'Desinstalar',icon:'Trash2',click:()=>bridge.uninstall(a.pkg)},{label:'Fechar',icon:'X'}]);sfx.open();}
  savePerson(name,tel){if(!name?.trim())return;S.people=[...S.people,{name:name.trim().slice(0,40),tel:(tel||'').trim()}];save();this.toast('Pessoa adicionada',name,'Users');this.redraw();}
  addPerson(){const type=()=>this.kb('Nome da pessoa','',n=>n.trim()&&this.kb(`Número de ${n.trim()} (com DDD, ex.: 5571999990000)`,'',t=>this.savePerson(n,t)));if(bridge.native||navigator.contacts?.select)this.dlg.ask('Adicionar pessoa','De onde vem o contato?',[{label:'Digitar',icon:'Keyboard',click:type},{label:'Agenda',icon:'Users',kind:'blue',click:()=>bridge.pickContact()}]);else type();}
  person(p){const n=(p.tel||'').replace(/[^\d+]/g,'');this.dlg.ask(p.name,p.tel||'Sem número salvo',[{label:'Fechar'},{label:'Ligar',icon:'Phone',disabled:!n,click:()=>this.outside('Ligar?','A ligação abre o telefone do celular.',()=>bridge.openUrl('tel:'+n))},{label:'Mensagem',icon:'MessageCircle',kind:'blue',disabled:!n,click:()=>this.outside('Mandar mensagem?','A conversa abre no WhatsApp, fora do Quest Mobile.',()=>bridge.openUrl('https://wa.me/'+n.replace('+','')))}]);}
  async shareText(t){const r=await bridge.shareText(t);if(r==='copy')this.toast('Texto copiado','Cole em qualquer conversa.','Check');else if(!r)this.toast('Não deu para compartilhar','Este navegador não permite.','X');}
  async shareMedia(m){if(!await bridge.share(m)){bridge.save(m.blob,m.name);this.toast('Arquivo salvo','O compartilhamento direto não funciona aqui, então baixei o arquivo.','Download');}}
  cast(){if(bridge.native){bridge.cast();return;}this.ask('Transmitir a tela','O navegador não pode iniciar a transmissão. No APK este botão abre o espelhamento do Android para TV ou Chromecast.','Entendi',()=>{});}
  pollNotifs(force){const n=performance.now();if(force||!this._nt||n-this._nt>4000){this._nt=n;this._n=bridge.notifications()||[];}return this._n;} sysNotifs(){return this._n||[];}
  // ---------- foto e vídeo ----------
  thumb(){const s=this.r.domElement,c=document.createElement('canvas');c.width=400;c.height=226;const k=Math.max(400/s.width,226/s.height);c.getContext('2d').drawImage(s,(400-s.width*k)/2,(226-s.height*k)/2,s.width*k,s.height*k);return c.toDataURL('image/jpeg',.82);}
  photo(){if(this.busy)return;this.busy=true;const tv=this.toastP.g.visible;this.toastP.g.visible=false;this.draw();this.toastP.g.visible=tv;const t=this.thumb();this.r.domElement.toBlob(async b=>{this.busy=false;if(!b)return this.toast('A foto falhou','Tente de novo.','X');const f=$('#flash');f.classList.remove('go');void f.offsetWidth;f.classList.add('go');sfx.shot();const m=await media.add(b,'photo',t);log('Foto salva',m.name,'Camera');this.toast('Foto salva',bridge.native?(m.uri?'Está na galeria e em Compartilhar.':'Está em Compartilhar.'):'Está em Compartilhar.','Camera');this.redraw();},'image/png');}
  async record(){if(media.rec){const m=await media.stop();$('#rec').hidden=true;if(m){log('Vídeo salvo',m.name,'Video');this.toast('Vídeo salvo',bridge.native&&m.uri?'Está na galeria e em Compartilhar.':'Está em Compartilhar.','Video');}this.redraw();return;}
    if(!media.canRecord())return this.toast('Gravação indisponível','Este aparelho não oferece o recurso.','X');this.draw();try{await media.start(this.r.domElement,S.mic,this.thumb());$('#rec').hidden=false;sfx.up();if(media.micFail){media.micFail=false;this.toast('Gravando sem microfone','O acesso ao microfone foi negado.','MicOff');}}catch(e){media.rec=null;this.toast('A gravação não começou',e.message,'X');}this.redraw();}
  recTime(){const s=media.rec?(Date.now()-media.rec.t0)/1000|0:0;return`${s/60|0}:${String(s%60).padStart(2,'0')}`;}
  toggleMic(){set('mic',!S.mic);if(S.mic)bridge.askMic();this.redraw();}
  viewMedia(m){const st=(this.cur&&this.cur.page==='capturas'?this.cur:this.main).state('capturas');st.video?.pause();if(st.url)URL.revokeObjectURL(st.url);st.video=st.full=st.url=null;st.view=m;if(m){st.url=URL.createObjectURL(m.blob);if(m.kind==='video'){const v=st.video=document.createElement('video');v.playsInline=true;v.src=st.url;v.onloadeddata=v.onpause=v.onplay=v.onended=()=>this.redraw();v.play().catch(()=>{});}else{const i=st.full=new Image();i.onload=()=>this.redraw();i.src=st.url;}
      if(!(this.cur?.page==='capturas'))this.go('capturas');}this.redraw();}
  // ---------- ajustes ----------
  set(k,v){set(k,v);} mood(k){set('mood',k);} nextMood(){const l=Object.keys(MOODS);this.mood(l[(l.indexOf(S.mood)+1)%l.length]);this.toast('Ambiente',MOODS[S.mood].name,'Sun');}
  changed(k,v){this.wd=true;if(k==='mood')this.env.mood(v);if(k==='dist')this.place();if(k==='volume')setVol();if(k==='ambient')ambient(v);if(k==='shadows'){this.noSh=false;this.env.sun.castShadow=v&&!this.lite;this.env.refreshShadows();}if(k==='fps')$('#fps').hidden=!v;
    if(k==='quality')this.ask('Trocar a qualidade?','A cena precisa ser montada de novo. Suas páginas e ajustes ficam salvos.','Recarregar',()=>location.reload());if(k==='stick')this.input.labels();if(k==='hands')$('#bHands').classList.toggle('on',v);this.redraw();}
  volume(v){if(bridge.native)bridge.setVolume(v);else set('volume',v);this.redraw();} brightness(v){if(bridge.native)bridge.setBrightness(v);else set('bright',.5+v);this.redraw();}
  async toggleGyro(){const on=!S.gyro;if(on){const ok=await this.input.gyro(true);set('gyro',ok);this.toast(ok?'Sensor ligado':'Sensor indisponível',ok?'Vire o celular para olhar em volta.':'O aparelho ou o navegador não liberou o giroscópio.',ok?'Smartphone':'X');}else{this.input.gyro(false);set('gyro',false);this.toast('Sensor desligado','Arraste a tela para olhar.','Smartphone');}}
  toggleVR(){return this.vr?this.stopVR():this.vrMenu();}
  // dois jeitos: com os óculos, ou só com o celular na mão e um dedo em cada lado
  vrMenu(then){this.dlg.ask('Modo VR Box','Com VR Box: coloque o celular nos óculos. Sem VR Box: segure o celular e use um dedo em cada lado, os dois gatilhos funcionam.',[{label:'Cancelar'},{label:'Com VR Box',icon:'Glasses',click:()=>this.startVR('box').then(then)},{label:'Sem VR Box',icon:'Hand',kind:'blue',click:()=>this.startVR('dual').then(then)}]);sfx.open();}
  async stopVR(){if(!this.vr)return;this.leaveInside();return this.setVR(false);}
  startVR(mode){return this.setVR(mode);}
  async setVR(mode){this.release('left');this.release('right');this.vr=mode;const b=document.body.classList;b.toggle('vr',!!mode);b.toggle('dual',mode==='dual');$('#bVR').classList.toggle('on',!!mode);this.input.labels();
    if(mode==='dual'){Object.assign(this.hands.left.aim,{x:-.12,y:-.04});Object.assign(this.hands.right.aim,{x:.12,y:-.04});this.active='right';try{await document.documentElement.requestFullscreen?.();}catch{}}
    if(mode==='box'){if(!this.input.gyroOn){const ok=await this.input.gyro(true);if(!ok)this.toast('Sem sensor de movimento','Arraste a tela para mover a visão.','Smartphone');}try{await document.documentElement.requestFullscreen?.();await screen.orientation?.lock?.('landscape');}catch{}this.active='right';this.aim(0,0);}else if(!S.gyro)this.input.gyro(false);this.applyFov();this.place();this.redraw();}
  pad(){return this.input?.padName;}
  info(){if(!this._gpu){const g=this.r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');this._gpu=String(g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER)).replace(/^ANGLE \((.*)\)$/,'$1').slice(0,60);}const c=this.r.domElement;return{gpu:this._gpu,w:c.width,h:c.height,ws:Math.round(this.ws/this.dpr*100),fps:Math.round(this.fps),tris:Math.round((this.tris||0)/1000),sensor:this.input.gyroOn?'ligado (3DoF)':this.input.hasGyro?'disponível, desligado':'não detectado'};}
  // ---------- ponteiro ----------
  get hand(){return this.hands[this.active];}
  // cada mão tem alvo e gatilho próprios; hover e pressed falam da mão ativa
  get hover(){return this.hovers[this.active];} set hover(h){this.hovers[this.active]=h;}
  get pressed(){return this.presses[this.active];}
  hovers={left:null,right:null};presses={left:null,right:null};
  aim(x,y,side=this.active){const a=this.hands[side].aim;a.x=clamp(x,-.97,.97);a.y=clamp(y,-.95,.95);}
  use(side){if(this.active===side)return;const a=this.hand.aim;const h=this.hover;this.active=side;if(this.vr==='dual')return;Object.assign(this.hand.aim,a);this.hovers.left=this.hovers.right=null;this.hover=h;}
  // no modo sem óculos, cada mão mira a partir do olho do próprio lado
  eye(side){return this.vr==='dual'?this.stereo.eye(side,this.cam,S.ipd):this.cam;}
  cast3(x,y,side=this.active){this.ray.setFromCamera({x,y},this.eye(side));const o=[];if(this.stage!=='home'&&this.stage!=='login')return null;if(this.inside&&!this.dlg.vis&&!this.kbP.vis)return this.ray.intersectObject(this.inside.face,false)[0]||null;for(const p of this.panels)if(p.g.visible&&p.vis&&p!==this.toastP){o.push(p.face);if(p.grabHit)o.push(p.grabHit);}const h=this.ray.intersectObjects(o,false);
    // caixas de diálogo e teclado sempre têm prioridade
    const top=h.find(q=>q.object.userData.panel===this.dlg);const modal=this.dlg.vis?top:null;return modal||(this.dlg.vis?null:h[0])||null;}
  press(side,keep){if(!keep)this.use(side);const h=this.hovers[side];if(!h)return;const g=h.object.userData.grab;if(g){this.grabStart(g);return;}const p=h.object.userData.panel;if(p){this.presses[side]=p;if(p.press(h.uv,side)){sfx.down();this.buzz(8);}}}
  release(side=this.active){if(this.grabbing?.side===side){this.grabbing=null;return;}const p=this.presses[side];this.presses[side]=null;if(p?.release(side)){sfx.up();for(const q of this.panels)q.dirty=true;}}
  buzz(ms){if(S.haptics)bridge.vibrate(ms);}
  grabStart(p){p??=(this.hover?.object.userData.panel||this.hover?.object.userData.grab);if(!p?.grab)return;const w=p.g.getWorldPosition(V()),c=this.cam.getWorldPosition(V()),pt=this.hover.point;this.grabbing={p,side:this.active,d:pt.distanceTo(c),off:w.sub(pt)};this.buzz(12);}
  // ---------- quadro ----------
  frame(dt){
    this.t+=dt;const I=this.input,cam=this.cam;I?.update(dt);
    if(I?.gyroOn&&I.q)cam.quaternion.setFromAxisAngle(V(0,1,0),this.yaw).multiply(I.q);else cam.rotation.set(this.pitch,this.yaw,0,'YXZ');
    if(this.fly){const f=this.fly;f.t=Math.min(1,f.t+dt/f.d);const e=f.t<.5?4*f.t**3:1-(-2*f.t+2)**3/2,m=(a,b)=>a+(b-a)*e;this.player.set(m(f.from.x,f.to.x),m(f.from.y,f.to.y),m(f.from.z,f.to.z));this.pitch=m(f.from.p,f.to.p);this.yaw=m(f.from.yaw,0);cam.rotation.set(this.pitch,this.yaw,0,'YXZ');if(f.t>=1){this.fly=null;this.arrive();}}
    for(const k in this.hands){const h=this.hands[k];h.rise=damp(h.rise??0,this.rising?1:0,3.6,dt);}
    cam.position.copy(this.player);if(I?.moving)cam.position.y+=Math.abs(Math.sin(this.t*6))*.012;cam.updateMatrixWorld();
    if(this.vr==='box'){this.active='right';this.hand.aim.x=damp(this.hand.aim.x,0,20,dt);this.hand.aim.y=damp(this.hand.aim.y,0,20,dt);}
    const dual=this.vr==='dual',on={},hps={};for(const s of['left','right']){on[s]=s===this.active||dual||!!this.presses[s];const m=this.hands[s].aim,q=on[s]?this.cast3(m.x,m.y,s):null;this.hovers[s]=q;hps[s]=q?.object.userData.panel||null;}const a=this.hand.aim,h=this.hover,hp=hps[this.active];
    for(const p of this.panels){if(p===this.toastP)continue;let hv=false;for(const s in hps)hv=p.hover(p===hps[s]?this.hovers[s].uv:null,s)||hv;if(hv)sfx.hover();if(p.bar)p.bar.material.color.set(this.hovers.left?.object.userData.grab===p||this.hovers.right?.object.userData.grab===p||this.grabbing?.p===p?'#5aa8ff':'#fff');}
    for(const s in hps)if(this.presses[s]&&hps[s]===this.presses[s])this.presses[s].drag(this.hovers[s].uv,s);
    if(this.grabbing){const g=this.grabbing;this.ray.setFromCamera(this.hands[g.side].aim,this.eye(g.side));const w=this.ray.ray.at(g.d,V()).add(g.off);w.y=clamp(w.y,.5,3.2);const c=cam.position;this.ui.updateMatrixWorld();const l=this.ui.worldToLocal(w.clone());g.p.g.position.lerp(l,1-Math.exp(-18*dt));const d=c.clone().sub(w);g.p.g.rotation.set(-Math.asin(clamp(d.y/d.length(),-1,1))*.6,Math.atan2(d.x,d.z)-this.ui.rotation.y,0,'YXZ');}
    if(this.vr==='box'&&S.dwell&&hp&&!this.inside){const id=hp.ui.hov;if(id&&id===this.dw?.id){this.dw.t+=dt;if(this.dw.t>1.5&&!this.dw.done){this.dw.done=true;this.press('right');this.release();}}else this.dw={id,t:0};}
    for(const k in this.hands){const q=this.hovers[k];let target=null,hit=null;const lit=on[k]&&!(this.inside&&this.vr==='box');if(lit){if(q){target=q.point.clone();hit={normal:q.face?q.face.normal.clone().transformDirection(q.object.matrixWorld):null};}else{this.ray.setFromCamera(this.hands[k].aim,this.eye(k));target=this.ray.ray.at(3.2,V());}}
      this.hands[k].update(dt,this.t,cam,target,hit,lit,S.hands&&this.hands[k].rise>.02,this.vr,I?.moving,this.kbP.vis,this.lite);}
    this.inside?.update(dt);
    if(I?.tp){const d=this.ray.setFromCamera({x:-.05,y:.12},cam)||this.ray.ray.direction;this.tp.update(true,this.hands.left.muzzle||cam.position,this.ray.ray.direction,this.t);}else this.tp.update(false);
    if(this.toastP.vis&&performance.now()>this.toastP.until)this.toastP.show(false);
    const bz=this.kbP.vis;if(this._bz!==bz){this._bz=bz;this.bar.g.position.y=bz?-3:1.03;}
    for(const w of[this.main,this.side])if(w.page==='capturas'&&w.st.capturas?.video&&!w.st.capturas.video.paused)w.dirty=true;
    for(const p of this.panels)p.update(dt);for(const w of[this.main,this.side])w.screen.update(dt);
    for(const w of this.wins){const z=this.inside?.src;w.browser?.pause(!(w.vis&&w.page==='navegador')&&z!==w.browser);w.job?.pause(!(w.vis&&w.page==='jogar')&&z!==w.job);if(w.job&&w.job.ready!==w._jr){w._jr=w.job.ready;w.dirty=true;}}this.movie?.pause(!this.showing('videos'));if(this.movie&&!this.movie.v.paused&&this.showing('videos')&&(this._vt=(this._vt||0)+dt)>.5){this._vt=0;this.main.dirty=this.side.dirty=true;}
    this.pipe.m.uniforms.dim.value=damp(this.pipe.m.uniforms.dim.value,this.inside?0:this.cinema?.10:1,this.inside?9:4,dt);this.env.update(this.t);this.lobby.update(this.t);this.r.toneMappingExposure=this.env.baseExp*(bridge.native?1:S.bright)*.98;if(this.changedView(dt))this.draw();
  }
  // no Leve, se nada mudou na tela o quadro anterior continua valendo: menos calor e mais fôlego para os apps
  changedView(dt){if(!this.lite||this.stage!=='home'||this.inside||this.tp.g.visible||this.grabbing||this.wd)return true;
    let go=false;for(const p of this.panels){if(p.drew){p.drew=false;go=true;}}for(const w of this.wins){const s=w.screen.src;if(!s||!w.screen.m.visible)continue;if(s.fresh){s.fresh=false;go=true;}else if(s.stick&&!s.paused||s.v&&!s.v.paused)go=true;}
    if(this.wake>0){this.wake-=dt;go=true;}const c=this.cam,v=[...c.position.toArray(),...c.quaternion.toArray(),c.fov/90,c.aspect,this.pipe.m.uniforms.dim.value,this.dpr,this.ws];for(const k in this.hands){const h=this.hands[k];v.push(...h.obj.position.toArray(),...h.obj.quaternion.toArray(),...h.dot.position.toArray(),h.dot.visible?1:0,h.obj.visible?1:0,h.inp.sx||0,h.inp.sy||0);}
    for(const p of this.panels)v.push(p.open,p.g.position.x,p.g.position.y,p.g.position.z,p.g.rotation.y);const o=this._uk;if(!o||o.length!==v.length)go=true;else for(let i=0;i<v.length;i++)if(Math.abs(v[i]-o[i])>.00015){go=true;break;}
    if(go)this._uk=v;return go;}
  draw(){this.drawn=(this.drawn||0)+1;this.r.info.autoReset=false;this.r.info.reset();
    // o cenário só é redesenhado quando a visão mexe; parado, reaproveita a última imagem
    const c=this.cam,k=[...c.position.toArray(),...c.quaternion.toArray(),c.fov/90,c.aspect,this.vr?S.ipd*10+(this.vr==='box'?5:0):0],o=this._wk;let mv=!o||o.length!==k.length;if(!mv)for(let i=0;i<k.length;i++)if(Math.abs(k[i]-o[i])>.00025){mv=true;break;}
    const n=this.stage==='home'?this.Q.every:2;this._wn=(this._wn||0)+1;const need=mv||this.wd||this.r.shadowMap.needsUpdate||(n&&this._wn%n===0);const fresh=need&&!(this.inside&&this.pipe.m.uniforms.dim.value<.02);if(fresh){this._wk=k;this.wd=false;}
    if(this.vr)this.stereo.render(this.pipe,this.scene,this.cam,S.ipd,S.lens&&this.vr==='box',this.ws,fresh);else this.pipe.render(this.scene,[{cam:this.cam,x:0,w:1}],this.ws,null,fresh);if(fresh)this.tris=this.r.info.render.triangles;}
  endTeleport(){if(this.tp.ok&&this.tp.end){const e=this.tp.end;$('#fade').classList.add('on');setTimeout(()=>{const dx=e.x-this.player.x,dz=e.z-this.player.z;this.player.x=e.x;this.player.z=e.z;$('#fade').classList.remove('on');sfx.up();},130);}else sfx.back();}
  // mede o desempenho e ajusta a resolução sozinho no modo automático
  meter(ms){const A=this.acc_;if(document.hidden||ms>400)return;A.n++;A.t+=ms;if(A.t<1500)return;this.fps=A.n/A.t*1000;A.n=A.t=0;if(S.quality==='auto'&&!this.lite&&!this.hint&&this.stage==='home'){this.slow=this.fps<30?(this.slow||0)+1:0;if(this.slow>5){this.hint=true;this.toast('Está travando?','Em Configurações → Imagem, escolha a qualidade Leve.','Cpu');}}if(S.fps)$('#fps').textContent=Math.round(this.fps)+' FPS';
    if(S.quality==='auto'){const cap=Math.min(this.dpr,this.Q.dpr),lo=Math.min(this.lite?.6:.75,cap);let d=this.ws;if(this.fps<42){if(d<=lo&&this.dpr>1.7&&!media.rec){this.dpr=Math.max(1.7,this.dpr-.4);this.resize();}d=Math.max(lo,d-.15);}else if(this.fps>56&&d<cap&&(this.good=(this.good||0)+1)>3){d=Math.min(cap,d+.12);this.good=0;}if(this.fps<26&&d<=lo&&this.env.sun.castShadow&&!this.noSh){this.noSh=true;this.env.sun.castShadow=false;}if(d!==this.ws){if(d<this.ws)this.good=-8;this.ws=d;}}}
}
window.app=new App();window.app.boot();
