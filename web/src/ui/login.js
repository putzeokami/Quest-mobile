// Painel de conta local: criar, escolher e entrar.
import {Panel} from './panel.js';
import {C} from './ui.js';
import {avatar,AVATARS} from './avatars.js';
import {accounts} from '../core/accounts.js';
export class Login extends Panel{
  constructor(A){super({w:1060,h:660,width:2.05,curve:2.3,radius:26,res:1.4,order:20});this.A=A;this.show(false);this.open=0;}
  start(){this.f={name:'',pass:'',av:Math.floor(Math.random()*AVATARS),msg:''};this.mode=accounts.all().length?'pick':'new';this.busy=false;this.ui.hov=null;this.dirty=true;this.show(true);}
  to(m,o={}){this.mode=m;Object.assign(this.f,{msg:'',pass:''},o);this.ui.hov=null;this.dirty=true;}
  say(m){this.f.msg=m;this.dirty=true;}
  back(){if(this.mode==='pass'||this.mode==='new'&&accounts.all().length){this.to('pick');return true;}return false;}
  field(u,id,x,y,w,label,val,ph,ic,click){u.text(label,x+2,y,{size:18,weight:600,color:C.sub});const s=u.hit(id,x,y+18,w,64,{click});u.rect(x,y+18,w,64,12,s.h?'#2d3035':'#141517',s.h?C.blueH:'rgba(255,255,255,.18)');u.icon(ic,x+32,y+50,24,C.sub);u.text(val||ph,x+62,y+51,{size:23,weight:val?600:400,color:val?C.txt:C.dim,max:w-84});}
  name(){this.A.kb('Nome de usuário','',v=>{this.f.name=v.trim();this.say(v.trim()?accounts.problem(v)||'':'');},{value:this.f.name,max:20});}
  create(){if(this.busy)return;const p=accounts.problem(this.f.name);if(p)return this.say(p);this.wait('Criando sua conta…',()=>{const a=accounts.create(this.f.name,this.f.av,this.f.pass);if(!a){this.busy=false;return this.say('O navegador não deixou salvar. Abra pelo APK ou fora do modo anônimo.');}this.A.enter(a,true);});}
  enter(a){if(this.busy)return;if(a.hash)return this.to('pass',{acc:a});this.wait('Entrando…',()=>this.A.enter(a,false));}
  tryPass(){if(this.busy)return;const a=this.f.acc;if(!this.f.pass)return this.say('Digite a senha desta conta.');this.wait('Conferindo…',()=>{if(accounts.check(a,this.f.pass))this.A.enter(a,false);else{this.busy=false;this.f.pass='';this.say('Senha incorreta. Tente de novo.');}});}
  wait(m,f){this.busy=true;this.f.msg=m;this.dirty=true;setTimeout(f,120);}
  draw(u){const W=1060,H=660,f=this.f,c=u.c;u.rect(0,0,W,H,0,C.bg);const g=c.createLinearGradient(0,0,0,220);g.addColorStop(0,'rgba(255,255,255,.07)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,W,220);
    const foot=()=>{u.icon('Lock',52,H-34,18,C.dim);u.text('Conta fictícia, guardada só neste celular. Não é uma conta Meta e não usa internet.',74,H-33,{size:16,color:C.dim,max:W-110});};
    const msg=(x,y,w)=>f.msg&&u.text(f.msg,x,y,{size:18,weight:600,color:this.busy?C.sub:C.amber,max:w});
    if(this.mode==='new'){
      u.rect(0,0,360,H-66,0,C.side);avatar(c,f.av,180,178,104,'rgba(255,255,255,.85)');u.text(f.name||'Seu nome',180,322,{size:26,weight:700,align:'center',max:320,color:f.name?C.txt:C.dim});
      u.text('Avatar',34,374,{size:18,weight:600,color:C.sub});for(let i=0;i<AVATARS;i++){const x=62+(i%5)*59,y=426+(i/5|0)*66,s=u.hit('av'+i,x-29,y-31,58,62,{click:()=>{f.av=i;}});avatar(c,i,x,y,i===f.av?23:s.h?25:24,i===f.av?C.blueH:s.h?'#fff':null);}
      u.text('Criar sua conta',404,64,{size:34,weight:750});u.text('É rapidinho e fica tudo no seu celular.',404,104,{size:19,color:C.sub});
      this.field(u,'fn',404,154,610,'Nome de usuário',f.name,'Toque para digitar','User',()=>this.name());
      this.field(u,'fp',404,262,610,'Senha (opcional)','•'.repeat(f.pass.length),'Deixe vazio para entrar sem senha','Lock',()=>this.A.kb('Senha (opcional)','',v=>{f.pass=v;this.say('');},{pass:true,max:32}));
      msg(406,384,600);u.button('cr',404,410,610,70,{label:'Criar conta',kind:'blue',size:23,disabled:this.busy,click:()=>this.create()});
      u.button('en',404,494,610,60,{label:'Entrar (já tenho uma conta)',size:20,disabled:this.busy,click:()=>accounts.all().length?this.to('pick'):this.say('Ainda não há nenhuma conta neste celular. Crie a primeira.')});
    }else if(this.mode==='pick'){
      u.text('Quem está usando?',W/2,70,{size:36,weight:750,align:'center'});u.text('Escolha sua conta para entrar',W/2,112,{size:20,color:C.sub,align:'center'});
      const l=accounts.all(),cols=4,cw=228,ch=216,n=l.length+1,rows=Math.ceil(n/cols),x0=c=>(W-Math.min(cols,n)*(cw+14)+14)/2;
      u.scroll('pk',36,144,W-68,398,rows*(ch+14)+20,()=>{for(let i=0;i<n;i++){const x=x0()+(i%cols)*(cw+14),y=(rows===1?232:154)+(i/cols|0)*(ch+14),a=l[i];if(a){u.card('ac'+a.id,x,y,cw,ch,{click:()=>this.enter(a),r:18});avatar(c,a.avatar,x+cw/2,y+86,56);u.text(a.name,x+cw/2,y+178,{size:22,weight:650,align:'center',max:cw-(a.hash?70:30)});if(a.hash)u.icon('Lock',x+cw-28,y+28,20,C.sub);}
        else{u.card('add',x,y,cw,ch,{click:()=>this.to('new',{name:''}),r:18,fill:'rgba(255,255,255,.05)'});u.icon('Plus',x+cw/2,y+86,58,C.sub,1.6);u.text('Criar conta',x+cw/2,y+178,{size:21,weight:600,align:'center',color:C.sub});}}});
      msg(W/2-100,560,300);
    }else{const a=f.acc;u.button('bk',28,26,56,52,{icon:'ChevronLeft',kind:'ghost',click:()=>this.to('pick')});avatar(c,a.avatar,W/2,150,82,'rgba(255,255,255,.85)');u.text(a.name,W/2,272,{size:32,weight:750,align:'center'});
      this.field(u,'pp',W/2-260,318,520,'Senha','•'.repeat(f.pass.length),'Toque para digitar','Lock',()=>this.A.kb('Senha de '+a.name,'',v=>{f.pass=v;f.msg='';if(v)this.tryPass();},{pass:true,max:32}));
      if(f.msg)u.text(f.msg,W/2,424,{size:18,weight:600,align:'center',color:this.busy?C.sub:C.amber});u.button('go',W/2-260,448,520,66,{label:'Entrar',kind:'blue',size:22,disabled:this.busy,click:()=>this.tryPass()});
      u.button('fg',W/2-160,526,320,44,{label:'Esqueci a senha',kind:'ghost',size:17,click:()=>this.A.ask('Esqueceu a senha?','Ninguém consegue recuperar a senha, porque ela só existe neste celular. Dá para excluir a conta e criar outra. Você perde os ajustes e as capturas dela guardados no app.','Excluir',()=>{this.A.dropAccount(a.id);this.start();})});}
    u.rect(0,H-66,W,66,0,C.strip);foot();}
}
