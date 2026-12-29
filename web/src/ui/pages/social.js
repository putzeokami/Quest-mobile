import {C} from '../ui.js';
import {bridge} from '../../core/bridge.js';
import {S,save} from '../../core/state.js';
import {media} from '../../core/media.js';
import {apps,appTile} from '../apps.js';
import {onlyApk,grid,head,ago,thumb} from './main.js';
export const pessoas={title:'Pessoas e amigos',short:'Pessoas',icon:'Users',side:[{id:'lista',label:'Minhas pessoas',icon:'Users'},{id:'convidar',label:'Convidar',icon:'Send'},{id:'soc',label:'Social',icon:'MessagesSquare',go:'social'}],draw(u,a,A,sec,st){
  const x=a.x+24,w=a.w-48;
  if(sec==='convidar'){head(u,'Convidar alguém',x,a.y+42);u.para('Manda um convite pelo WhatsApp, Discord ou qualquer app de mensagens do celular.',x,a.y+78,w,{size:18,color:C.sub});u.button('inv',x,a.y+118,320,58,{icon:'Share2',label:'Escolher app e enviar',kind:'blue',click:()=>A.shareText('Vem ver meu espaço VR no celular! Estou usando o Quest Mobile.')});return;}
  head(u,`Minhas pessoas (${S.people.length})`,x,a.y+44);u.button('ap',x+w-210,a.y+20,210,48,{icon:'Plus',label:'Adicionar',kind:'blue',size:18,click:()=>A.addPerson()});
  if(!S.people.length)return onlyApk(u,x,a.y+86,w,a.h-106,'Users','Sua lista está vazia','Adicione pessoas da agenda ou digitando o nome e o número. Elas ficam guardadas só neste celular e você liga ou manda mensagem daqui.',null);
  u.scroll('pp',x,a.y+84,w+10,a.h-88,S.people.length*92,()=>S.people.forEach((p,i)=>{const y=a.y+86+i*92;u.rect(x,y,w-6,80,12,C.card);u.avatar(p.name,x+46,y+40,25);u.text(p.name,x+88,y+30,{size:21,weight:600,max:w-430});u.text(p.tel||'sem número',x+88,y+56,{size:16,color:C.sub});
    const n=(p.tel||'').replace(/[^\d+]/g,'');u.button('pc'+i,x+w-300,y+16,60,48,{icon:'Phone',disabled:!n,click:()=>A.outside('Ligar para '+p.name+'?','A ligação abre o telefone do celular.',()=>bridge.openUrl('tel:'+n))});u.button('pm'+i,x+w-230,y+16,140,48,{icon:'MessageCircle',label:'Mensagem',size:16,disabled:!n,click:()=>A.outside('Mandar mensagem?','A conversa abre no WhatsApp, fora do Quest Mobile.',()=>bridge.openUrl('https://wa.me/'+n.replace('+','')))});u.button('pd'+i,x+w-78,y+16,56,48,{icon:'Trash2',kind:'ghost',click:()=>A.ask(`Remover ${p.name}?`,'Sai só desta lista, não da agenda.','Remover',()=>{S.people=S.people.filter(q=>q!==p);save();})});}));
}};
export const social={title:'Social',icon:'MessagesSquare',side:[{id:'feed',label:'Compartilhar',icon:'Share2'},{id:'apps',label:'Apps de conversa',icon:'MessageCircle'},{id:'pes',label:'Pessoas',icon:'Users',go:'pessoas'}],draw(u,a,A,sec){
  const x=a.x+24,w=a.w-48;
  if(sec==='apps'){head(u,'Apps de conversa e redes',x,a.y+42);const l=(apps.list||[]).filter(q=>q.social);if(!apps.list)return onlyApk(u,x,a.y+74,w,a.h-94,'Lock','Disponível no APK','No APK esta aba mostra os apps sociais que estão mesmo instalados no seu celular.');
    if(!l.length)u.text('O Android não classificou nenhum app instalado como social.',x,a.y+88,{size:18,color:C.sub});const g=grid(l.length,3,x,a.y+72,w,96,14);l.slice(0,15).forEach((q,i)=>appTile(u,q,...g(i),()=>A.launch(q)));return;}
  head(u,'Compartilhe seu espaço',x,a.y+42);const m=media.items[0],bw=(w-20)*.56;
  if(m){thumb(u,m,x,a.y+70,bw,bw*.52,()=>A.viewMedia(m));u.text('Última captura · '+ago(m.t),x,a.y+70+bw*.52+28,{size:17,color:C.sub});u.button('sh',x,a.y+70+bw*.52+52,bw,54,{icon:'Share2',label:'Compartilhar captura',kind:'blue',click:()=>A.shareMedia(m)});}
  else{u.card('sn',x,a.y+70,bw,250,{click:()=>A.photo()});u.icon('Camera',x+bw/2,a.y+165,60,C.sub,1.6);u.text('Tire uma foto para compartilhar',x+bw/2,a.y+230,{size:20,weight:600,align:'center'});}
  const rx=x+bw+20,rw=w-bw-20;[['Enviar um convite','Texto pronto em qualquer app','Send',()=>A.shareText('Vem ver meu espaço VR no celular! Estou usando o Quest Mobile.')],['Gravar um vídeo','Mostra o que você está vendo','Video',()=>A.record()],['Transmitir para a TV','Usa o espelhamento do Android','Cast',()=>A.cast()],['Ver minhas pessoas',`${S.people.length} na lista`,'Users',()=>A.go('pessoas')]].forEach(([t,d,ic,f],i)=>{const y=a.y+70+i*92;u.card('so'+i,rx,y,rw,80,{click:f});u.icon(ic,rx+40,y+40,30);u.text(t,rx+78,y+30,{size:19,weight:600,max:rw-95});u.text(d,rx+78,y+55,{size:15,color:C.sub,max:rw-95});});
}};
export const notificacoes={title:'Notificações',icon:'Bell',size:[900,680,1.75],draw(u,a,A){
  S.unread=0;const x=a.x+24,w=a.w-48;head(u,'Notificações',x,a.y+38);const sys=A.sysNotifs(),l=[...sys.map(n=>({...n,sys:true})),...S.log].sort((p,q)=>q.t-p.t);
  if(S.log.length)u.button('cl',x+w-150,a.y+16,150,44,{label:'Limpar',size:17,click:()=>{S.log=[];save();}});
  let y=a.y+74;if(!bridge.notifAccess()){u.card('na',x,y,w,74,{click:()=>bridge.native?bridge.askNotif():A.toast('Só no APK','O navegador não pode ler as notificações do Android.','Lock')});u.icon('Lock',x+40,y+37,28,C.amber);u.text('Mostrar também as notificações do Android',x+78,y+27,{size:18,weight:600,max:w-100});u.text(bridge.native?'Toque para liberar o acesso nas configurações do sistema':'Disponível na versão APK, com a sua autorização',x+78,y+51,{size:15,color:C.sub,max:w-100});y+=88;}
  if(!l.length)u.text('Tudo em dia. Nenhuma notificação.',x+w/2,y+110,{size:20,color:C.sub,align:'center'});
  u.scroll('nt',x,y,w+10,a.y+a.h-y-6,l.length*88,()=>l.forEach((n,i)=>{const yy=y+i*88;u.card('n'+(n.key||n.id),x,yy,w-6,78,{click:()=>n.sys?bridge.openNotif(n.key):null});if(n.sys){const q=apps.icon(n.pkg);if(q.ok)u.c.drawImage(q.im,x+18,yy+17,44,44);}else u.icon(n.icon||'Bell',x+40,yy+39,28,C.sub);u.text(n.title,x+78,yy+28,{size:18,weight:600,max:w-220});u.text(n.text,x+78,yy+54,{size:16,color:C.sub,max:w-160});u.text(ago(n.t),x+w-64,yy+28,{size:14,color:C.dim,align:'right'});u.button('nx'+i,x+w-56,yy+17,42,42,{icon:'X',kind:'ghost',click:()=>{if(n.sys)bridge.dismissNotif(n.key);else S.log=S.log.filter(q=>q!==n);save();A.redrawSoon();}});}));
}};
export const capturas={title:'Compartilhar',icon:'Share2',size:[960,700,1.85],draw(u,a,A,sec,st){
  const x=a.x+22,w=a.w-44;
  if(st.view&&!media.items.includes(st.view))st.view=null;
  if(st.view){const m=st.view;u.button('vb',x,a.y+12,48,46,{icon:'ChevronLeft',kind:'ghost',click:()=>A.viewMedia(null)});u.text(m.name,x+62,a.y+36,{size:18,weight:600,max:w-80});const vh=a.h-150;u.rect(x,a.y+66,w,vh,12,'#000');const src=m.kind==='video'?st.video:st.full;
      if(src&&(src.videoWidth||src.naturalWidth)){const iw=src.videoWidth||src.naturalWidth,ih=src.videoHeight||src.naturalHeight,k=Math.min(w/iw,vh/ih);u.c.drawImage(src,x+(w-iw*k)/2,a.y+66+(vh-ih*k)/2,iw*k,ih*k);}
      const by=a.y+a.h-70;if(m.kind==='video')u.button('vp',x,by,150,54,{icon:st.video?.paused?'Play':'Pause',label:st.video?.paused?'Assistir':'Pausar',size:18,click:()=>st.video.paused?st.video.play():st.video.pause()});
      u.button('vs',x+w-470,by,240,54,{icon:'Share2',label:'Compartilhar',kind:'blue',size:18,click:()=>A.shareMedia(m)});if(!bridge.native)u.button('vd',x+w-540,by,58,54,{icon:'Download',click:()=>bridge.save(m.blob,m.name)});u.button('vx',x+w-218,by,218,54,{icon:'Trash2',label:'Excluir',size:18,click:()=>A.ask('Excluir esta captura?',bridge.native?'Sai desta tela. A cópia da galeria continua no celular.':'Ela será apagada deste navegador.','Excluir',()=>{media.remove(m);A.viewMedia(null);})});return;}
  u.text('Compartilhar',a.x+a.w/2,a.y+30,{size:20,weight:650,align:'center'});const rec=media.rec;
  const bw=(w-28)/3,acts=[['Transmitir','Cast',()=>A.cast(),C.card],['Tirar foto','Camera',()=>A.photo(),C.card],[rec?`Parar  ${A.recTime()}`:'Gravar vídeo',rec?'CircleDot':'Video',()=>A.record(),rec?'#8d2b3b':C.card]];
  acts.forEach(([t,ic,f,c],i)=>{const bx=x+i*(bw+14);u.card('ac'+i,bx,a.y+58,bw,96,{click:f,fill:c});u.icon(ic,bx+34,a.y+88,28);u.text(t,bx+20,a.y+130,{size:20,weight:600,max:bw-36});});
  u.button('mic',x+w-228,a.y+166,228,42,{icon:S.mic?'Mic':'MicOff',label:S.mic?'Microfone ligado':'Microfone desligado',size:15,kind:S.mic?'blue':'grey',click:()=>A.toggleMic()});
  head(u,st.all?'Todas as capturas':'Recentes',x,a.y+188);const l=media.items,cols=4,th=130;
  if(!l.length){u.icon('Img',a.x+a.w/2,a.y+320,64,C.dim,1.5);u.text('Suas fotos e vídeos aparecem aqui',a.x+a.w/2,a.y+380,{size:20,color:C.sub,align:'center'});u.text(media.canRecord()?'A gravação pega a cena 3D com os painéis e os controles.':'Este aparelho não oferece gravação de vídeo do canvas.',a.x+a.w/2,a.y+412,{size:16,color:C.dim,align:'center'});return;}
  const show=st.all?l:l.slice(0,l.length>8?7:8),n=show.length+(st.all||l.length>8?1:0),g=grid(n,cols,x,a.y+222,w-4,th,14);
  u.scroll('cap',x,a.y+218,w+8,a.h-222,Math.ceil(n/cols)*(th+14)+6,()=>{show.forEach((m,i)=>thumb(u,m,...g(i),()=>A.viewMedia(m)));if(n>show.length){const r=g(show.length);u.card('vt',...r,{click:()=>{st.all=!st.all;}});u.text(st.all?'Ver menos':'Ver tudo',r[0]+r[2]/2,r[1]+r[3]/2,{size:20,weight:600,align:'center'});}});
}};
