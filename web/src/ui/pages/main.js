import {C} from '../ui.js';
import {bridge} from '../../core/bridge.js';
import {S,set,save} from '../../core/state.js';
import {media} from '../../core/media.js';
import {apps,appTile,webTile} from '../apps.js';
import {MOODS} from '../../world/sky.js';
const ago=t=>{const m=(Date.now()-t)/6e4;return m<1?'agora':m<60?`${m|0} min`:m<1440?`${m/60|0} h`:new Date(t).toLocaleDateString('pt-BR');};
const NAV=[{id:'home',label:'Início',icon:'House',go:'home'},{id:'explorar',label:'Explorar',icon:'Compass',go:'explorar'},{id:'midia',label:'Mídia',icon:'Img',go:'capturas'},{id:'social',label:'Social',icon:'MessagesSquare',go:'social'}];
const grid=(n,cols,x,y,w,h,gap)=>{const cw=(w-gap*(cols-1))/cols;return i=>[x+(i%cols)*(cw+gap),y+(i/cols|0)*(h+gap),cw,h];};
const head=(u,t,x,y)=>u.text(t,x,y,{size:23,weight:650});
// aviso honesto usado onde o navegador não tem acesso
export function onlyApk(u,x,y,w,h,ic,title,text,btn){u.rect(x,y,w,h,14,C.card);u.icon(ic,x+w/2,y+h/2-88,60,C.sub,1.6);u.text(title,x+w/2,y+h/2-30,{size:25,weight:650,align:'center',max:w-60});u.c.textAlign='center';const c=u.c;c.font='400 19px Inter,Arial';let l='',yy=y+h/2+6;for(const k of text.split(' ')){if(c.measureText(l+k).width>Math.min(w-80,640)){u.text(l,x+w/2,yy,{size:19,color:C.sub,align:'center'});yy+=27;l='';}l+=k+' ';}u.text(l,x+w/2,yy,{size:19,color:C.sub,align:'center'});if(btn)u.button('only',x+w/2-150,yy+30,300,52,{kind:'blue',...btn});}

export const WEBXR=[['Moon Rider','Jogo de ritmo em WebXR','https://moonrider.xyz','Music',285],['Exemplos WebXR','Demos oficiais do grupo Immersive Web','https://immersive-web.github.io/webxr-samples/','Glasses',205],['Three.js','Galeria de cenas 3D pra abrir no celular','https://threejs.org/examples/','Sparkles',160],['A-Frame','Mundos em realidade virtual no navegador','https://aframe.io/','Globe',340]];
const CATS=[['Jogos','jogos','Gamepad2',222],['Realidade virtual','realidade virtual VR cardboard','Glasses',262],['Filmes e vídeo','filmes streaming','Film',350],['Música','música','Music',300],['Criação','desenho modelagem 3d','Palette',28],['Aprender','educação idiomas','GraduationCap',170],['Exercício','treino em casa','Dumbbell',130],['Mensagens','mensagens chat','MessageCircle',200]];

export const home={title:'Início',icon:'House',side:NAV,draw(u,a,A){
  const rw=300,x=a.x+22,w=a.w-rw-44,y0=a.y+16;
  u.me(x+24,y0+24,24,C.green);u.text(`Bem-vindo de volta, ${S.name}.`,x+62,y0+25,{size:20,weight:600,max:w-330});
  u.button('hs',x+w-250,y0,120,46,{icon:'Search',label:'Buscar',kind:'ghost',size:18,click:()=>A.searchStore()});u.button('hc',x+w-124,y0,124,46,{icon:'User',label:'Perfil',kind:'ghost',size:18,click:()=>A.go('config','perfil')});
  u.scroll('home',x-6,y0+60,w+12,a.h-76,760,()=>{
    let y=y0+66;const m=MOODS[S.mood],n={sunset:18,morning:205,night:245}[S.mood];
    const s=u.hit('banner',x,y,w,210,{click:()=>A.go('explorar','ambientes')});u.art(7,x,y,w,210,14,n);
    const c=u.c;c.save();c.beginPath();c.roundRect(x,y,w,210,14);c.clip();c.beginPath();c.arc(x+w*.76,y+128,56,0,7);c.fillStyle='rgba(255,236,190,.85)';c.fill();c.fillStyle='rgba(40,14,20,.62)';c.beginPath();c.moveTo(x+w*.42,y+210);for(const[p,q]of[[.47,120],[.52,112],[.55,150],[.62,160],[.66,96],[.72,88],[.75,142],[.84,150],[.88,70],[.96,62],[1,80],[1,210]])c.lineTo(x+w*p,y+q);c.fill();c.restore();
    u.text('Seu ambiente',x+30,y+62,{size:18,weight:600,color:'rgba(255,255,255,.85)'});u.text(m.name,x+30,y+102,{size:40,weight:750});u.text('Toque para trocar o horário do cenário',x+30,y+146,{size:19,color:'rgba(255,255,255,.88)'});if(s.h)u.rect(x+2,y+2,w-4,206,13,null,'#5aa0ff',4);
    y+=244;head(u,apps.list?'Usados recentemente':'Atalhos para você',x,y);y+=26;
    const rec=(apps.list&&S.recent.map(p=>apps.find(p)).filter(Boolean).slice(0,3))||[];
    if(rec.length){const g=grid(3,3,x,y,w,112,14);rec.forEach((q,i)=>appTile(u,q,...g(i),()=>A.launch(q)));}
    else{const g=grid(3,3,x,y,w,112,14);[['Meus Apps','LayoutGrid','meusapps',215],['Capturas','Camera','capturas',335],['Experiências VR','Glasses','explorar',265]].forEach(([t,ic,go,hue],i)=>{const[bx,by,bw,bh]=g(i);const s=u.hit('q'+i,bx,by,bw,bh,{click:()=>go==='explorar'?A.go(go,'webxr'):A.go(go)});u.art(i+3,bx,by,bw,bh,12,hue,ic);u.text(t,bx+18,by+bh-26,{size:21,weight:650,max:bw-30});if(s.h)u.rect(bx+1.5,by+1.5,bw-3,bh-3,11,null,'rgba(255,255,255,.8)',3);});}
    y+=146;head(u,'Mídia recente',x,y);y+=26;const ms=media.items.slice(0,3),g=grid(3,3,x,y,w,150,14);
    if(!ms.length){u.card('nom',x,y,w,92,{click:()=>A.photo()});u.icon('Camera',x+46,y+46,34,C.sub);u.text('Nenhuma captura ainda',x+86,y+34,{size:20,weight:600});u.text('Toque aqui para tirar a primeira foto do ambiente',x+86,y+62,{size:17,color:C.sub,max:w-110});}
    ms.forEach((q,i)=>thumb(u,q,...g(i),()=>A.viewMedia(q)));
  });
  // coluna da direita
  const rx=a.x+a.w-rw;u.rect(rx,a.y,rw,a.h,0,'#1f2123');let y=a.y+36;u.text('Pessoas',rx+20,y,{size:22,weight:650});const t=u.hit('ver',rx+rw-96,y-20,86,40,{click:()=>A.go('pessoas')});u.text('Ver todas',rx+rw-18,y+1,{size:16,align:'right',color:t.h?C.txt:C.sub});y+=28;
  const pp=S.people.slice(0,3);pp.forEach((p,i)=>{u.card('hp'+i,rx+14,y,rw-28,70,{click:()=>A.person(p)});u.avatar(p.name,rx+50,y+35,22);u.text(p.name,rx+84,y+26,{size:18,weight:600,max:rw-120});u.text(p.tel||'sem número',rx+84,y+49,{size:15,color:C.sub,max:rw-120});y+=80;});
  if(pp.length<3){u.card('addp',rx+14,y,rw-28,70,{click:()=>A.addPerson()});u.icon('Plus',rx+50,y+35,28,C.sub);u.text('Adicionar pessoa',rx+84,y+36,{size:18,weight:600});y+=80;}
  y+=22;u.text('Seu aparelho',rx+20,y,{size:22,weight:650});y+=28;const b=bridge.battery();
  for(const[ic,l,v]of[[b?.charging?'BatteryCharging':'BatteryMedium','Bateria',b?b.level+'%':'não informada'],[bridge.online()?'Wifi':'WifiOff','Internet',bridge.online()?'Conectada':'Sem conexão'],['Img','Capturas',String(media.items.length)]]){if(y+62>a.y+a.h)break;u.card('d'+l,rx+14,y,rw-28,60,{click:()=>A.go(l==='Capturas'?'capturas':'config',l==='Capturas'?null:'sistema')});u.icon(ic,rx+46,y+30,26,C.sub);u.text(l,rx+76,y+31,{size:18,weight:600});u.text(v,rx+rw-30,y+31,{size:16,align:'right',color:C.sub});y+=68;}
}};
export function thumb(u,m,x,y,w,h,click,sel){const s=u.hit('m'+m.id,x,y,w,h,{click});u.rect(x,y,w,h,10,C.card);if(m.img)u.cover(m.img,x,y,w,h,10);if(m.kind==='video'){u.c.beginPath();u.c.arc(x+w/2,y+h/2,24,0,7);u.c.fillStyle='rgba(0,0,0,.6)';u.c.fill();u.icon('Play',x+w/2+2,y+h/2,24,'#fff',2,'#fff');if(m.secs)u.text(`${m.secs/60|0}:${String(Math.round(m.secs)%60).padStart(2,'0')}`,x+w-12,y+h-16,{size:15,weight:600,align:'right'});}if(s.h||sel)u.rect(x+1.5,y+1.5,w-3,h-3,9,null,sel?C.blueH:'rgba(255,255,255,.85)',3);}

export const explorar={title:'Explorar',icon:'Compass',side:[{id:'destaques',label:'Destaques',icon:'Sparkles'},{id:'ambientes',label:'Ambientes',icon:'Sun'},{id:'webxr',label:'Experiências VR',icon:'Glasses'},{id:'web',label:'Navegar na web',icon:'Globe'}],draw(u,a,A,sec){
  const x=a.x+24,w=a.w-48;
  const moods=(y,h)=>{const g=grid(3,3,x,y,w,h,16);[['sunset','Sun',18],['morning','Sunrise',205],['night','Moon',245]].forEach(([k,ic,hue],i)=>{const[bx,by,bw,bh]=g(i);const s=u.hit('md'+k,bx,by,bw,bh,{click:()=>A.mood(k)});u.art(i+11,bx,by,bw,bh,14,hue,ic);u.text(MOODS[k].name,bx+20,by+bh-54,{size:23,weight:700});u.text(S.mood===k?'Em uso':'Usar este ambiente',bx+20,by+bh-25,{size:16,color:'rgba(255,255,255,.85)'});if(S.mood===k||s.h)u.rect(bx+2,by+2,bw-4,bh-4,13,null,S.mood===k?'#5aa0ff':'rgba(255,255,255,.7)',4);});};
  const xr=(y,h)=>{const g=grid(4,2,x,y,w,h,16);WEBXR.forEach(([t,d,url,ic,hue],i)=>{const[bx,by,bw,bh]=g(i);const s=u.hit('xr'+i,bx,by,bw,bh,{click:()=>A.web(url,t)});u.art(i+21,bx,by,bw,bh,14,hue,ic);u.text(t,bx+22,by+bh-66,{size:25,weight:700});u.text(d,bx+22,by+bh-36,{size:17,color:'rgba(255,255,255,.88)',max:bw-44});u.icon('ExternalLink',bx+bw-30,by+bh-36,20,'rgba(255,255,255,.85)');if(s.h)u.rect(bx+2,by+2,bw-4,bh-4,13,null,'rgba(255,255,255,.8)',4);});};
  if(sec==='ambientes'){head(u,'Escolha o horário do cenário',x,a.y+42);moods(a.y+74,250);u.para('A troca é ao vivo: o céu, a direção da luz, as sombras e os reflexos dos controles mudam juntos.',x,a.y+362,w,{size:18,color:C.sub});}
  else if(sec==='webxr'){head(u,'Experiências VR na web',x,a.y+42);u.text('São sites reais de terceiros. Abrem no navegador do celular.',x,a.y+74,{size:17,color:C.sub});xr(a.y+100,205);}
  else if(sec==='web'){head(u,'Navegar na web',x,a.y+42);u.button('goto',x,a.y+72,w,64,{icon:'Search',label:'Pesquisar ou digitar um endereço',align:'left',click:()=>A.openWebPrompt()});
    u.text('Seus sites',x,a.y+180,{size:22,weight:650});u.button('addw',x+w-190,a.y+158,190,44,{icon:'Plus',label:'Adicionar site',size:17,click:()=>A.addSite()});const l=S.web;if(!l.length)u.para('Você ainda não salvou nenhum site. Toque em “Adicionar site” para criar um atalho que também aparece na Biblioteca.',x,a.y+232,w,{size:18,color:C.sub});
    u.scroll('sites',x,a.y+212,w,a.h-222,Math.ceil(l.length/3)*110,()=>{const g=grid(l.length,3,x,a.y+216,w-12,94,14);l.forEach((s,i)=>webTile(u,s,...g(i),()=>A.web(s.url,s.name),()=>{S.web=S.web.filter(q=>q!==s);save();A.redraw();}));});}
  else u.scroll('exp',x-4,a.y+10,w+12,a.h-14,790,()=>{let y=a.y+36;head(u,'Ambientes',x,y);moods(y+26,190);y+=258;head(u,'Experiências VR na web',x,y);xr(y+26,190);});
}};

export const store={title:'Loja',icon:'ShoppingBag',side:[{id:'inicio',label:'Em destaque',icon:'Sparkles'},{id:'categorias',label:'Categorias',icon:'LayoutGrid'},{id:'vr',label:'VR para celular',icon:'Glasses'},{id:'meus',label:'Meus Apps',icon:'Smartphone',go:'meusapps'}],draw(u,a,A,sec){
  const x=a.x+24,w=a.w-48;u.button('ss',x,a.y+16,w,58,{icon:'Search',label:'Buscar aplicativos na Google Play',align:'left',click:()=>A.searchStore()});
  const cards=(l,y,cols,h)=>{const g=grid(l.length,cols,x,y,w-6,h,14);l.forEach(([t,q,ic,hue],i)=>{const[bx,by,bw,bh]=g(i);const s=u.hit('c'+t,bx,by,bw,bh,{click:()=>A.store(q)});u.art(i+31,bx,by,bw,bh,13,hue,ic);u.text(t,bx+18,by+bh-28,{size:21,weight:650,max:bw-32});if(s.h)u.rect(bx+2,by+2,bw-4,bh-4,12,null,'rgba(255,255,255,.8)',3);});};
  const VR=[['Jogos para VR Box','jogos VR box','Gamepad2',250],['Vídeos em 360°','video 360 vr','Film',345],['Montanha-russa VR','montanha russa vr','Sparkles',25],['Mundos e passeios','passeio realidade virtual','Globe',165],['Relaxar','relaxamento vr','Moon',215],['Aprender em VR','educação vr','GraduationCap',130]];
  if(sec==='categorias'){head(u,'Categorias',x,a.y+112);u.scroll('cat',x,a.y+136,w+8,a.h-140,320,()=>cards(CATS,a.y+140,4,140));}
  else if(sec==='vr'){head(u,'VR para celular',x,a.y+112);cards(VR,a.y+140,3,170);}
  else u.scroll('st',x-4,a.y+84,w+12,a.h-88,640,()=>{let y=a.y+94;const s=u.hit('sb',x,y,w-6,170,{click:()=>A.go('meusapps')});u.art(5,x,y,w-6,170,14,218,'Smartphone');u.text('Meus Apps',x+30,y+66,{size:36,weight:750});u.text(apps.list?`${apps.list.length} aplicativos instalados neste celular, prontos para abrir`:'Abra daqui os aplicativos instalados no seu celular',x+30,y+108,{size:19,color:'rgba(255,255,255,.9)',max:w-260});if(s.h)u.rect(x+2,y+2,w-10,166,13,null,'#7ab4ff',4);
    y+=204;head(u,'Procurar por tema',x,y);cards(CATS.slice(0,4),y+26,4,130);y+=192;head(u,'VR para celular',x,y);cards(VR.slice(0,3),y+26,3,140);});
}};

function appGrid(u,a,A,l,x,y,w,h,id){u.scroll(id,x,y,w+10,h,Math.ceil(l.length/4)*110+6,()=>{const g=grid(l.length,4,x,y+2,w-6,96,14);l.forEach((q,i)=>{const r=g(i),v=u.scrolls[id].v;if(r[1]-v>y+h||r[1]+96-v<y)return;appTile(u,q,...r,()=>A.launch(q),()=>A.appMenu(q));});});}
export const meusapps={title:'Meus Apps',icon:'Smartphone',side:[{id:'todos',label:'Todos',icon:'LayoutGrid'},{id:'jogos',label:'Jogos',icon:'Gamepad2'},{id:'fav',label:'Favoritos',icon:'Star'},{id:'rec',label:'Recentes',icon:'Clock'}],draw(u,a,A,sec,st){
  const x=a.x+24,w=a.w-48;
  if(!apps.list)return onlyApk(u,x,a.y+20,w,a.h-40,'Lock','Seus apps aparecem na versão APK','O navegador não tem permissão para ver os aplicativos do celular, então nada é mostrado aqui em vez de uma lista inventada. Instale o APK para ver ícones, nomes e abrir tudo.',{label:'Criar atalhos de sites',icon:'Plus',click:()=>A.go('explorar','web')});
  let l=apps.list;if(sec==='jogos')l=l.filter(q=>q.game);if(sec==='fav')l=l.filter(q=>S.fav.includes(q.pkg));if(sec==='rec')l=S.recent.map(p=>apps.find(p)).filter(Boolean);
  if(st.q)l=l.filter(q=>q.label.toLowerCase().includes(st.q.toLowerCase()));if(st.sort==='new'&&sec!=='rec')l=[...l].sort((p,q)=>q.time-p.time);
  u.button('ms',x,a.y+16,w-430,52,{icon:'Search',label:st.q||'Buscar',align:'left',size:19,click:()=>A.kb('Buscar em Meus Apps',st.q||'',v=>{st.q=v.trim();})});if(st.q)u.button('mx',x+w-480,a.y+18,48,48,{icon:'X',kind:'ghost',click:()=>{st.q='';}});
  u.segment('so',x+w-416,a.y+18,250,[['az','A–Z'],['new','Novos']],st.sort||'az',v=>{st.sort=v;});u.text(`${l.length} apps`,x+w-90,a.y+43,{size:18,color:C.sub,align:'center'});u.button('rf',x+w-46,a.y+20,46,46,{icon:'RotateCcw',kind:'ghost',click:()=>{apps.refresh();}});
  if(!l.length)u.text(sec==='fav'?'Toque nos três pontinhos de um app para favoritar.':sec==='rec'?'Os apps que você abrir por aqui vão aparecer nesta lista.':'Nenhum app encontrado.',x,a.y+118,{size:19,color:C.sub});
  appGrid(u,a,A,l,x,a.y+86,w,a.h-90,'apps'+sec);
}};
export const biblioteca={title:'Biblioteca',icon:'Library',side:[{id:'tudo',label:'Tudo',icon:'LayoutGrid'},{id:'fav',label:'Favoritos',icon:'Star'},{id:'web',label:'Sites salvos',icon:'Globe'},{id:'vr',label:'Experiências VR',icon:'Glasses'}],draw(u,a,A,sec){
  const x=a.x+24,w=a.w-48;const fv=(apps.list||[]).filter(q=>S.fav.includes(q.pkg)),rc=(apps.list||[]).length?S.recent.map(p=>apps.find(p)).filter(Boolean).slice(0,4):[];
  const parts=[];if(sec==='tudo'&&rc.length)parts.push(['Recentes','a',rc]);if(sec!=='web'&&sec!=='vr')parts.push(['Favoritos','a',fv]);if(sec==='tudo'||sec==='web')parts.push(['Sites salvos','w',S.web]);if(sec==='tudo'||sec==='vr')parts.push(['Experiências VR','v',WEBXR]);
  const hh=parts.reduce((s,[,t,l])=>s+(l.length?56+Math.ceil(l.length/(t==='a'?4:3))*110:116)+16,20);
  u.scroll('lib'+sec,x-4,a.y+6,w+14,a.h-10,hh,()=>{let y=a.y+34;for(const[t,k,l]of parts){head(u,t,x,y);y+=26;
    if(!l.length){u.card('em'+k,x,y,w-6,76,{click:()=>k==='a'?A.go('meusapps'):A.addSite()});u.icon(k==='a'?'Star':'Plus',x+40,y+38,28,C.sub);u.text(k==='a'?(apps.list?'Nenhum favorito ainda. Abra Meus Apps para escolher.':'Favoritos de apps funcionam na versão APK.'):'Nenhum site salvo. Toque para adicionar.',x+76,y+39,{size:18,color:C.sub,max:w-110});y+=108;continue;}
    const cols=k==='a'?4:3,g=grid(l.length,cols,x,y,w-6,96,14);l.forEach((q,i)=>k==='a'?appTile(u,q,...g(i),()=>A.launch(q),()=>A.appMenu(q)):k==='w'?webTile(u,q,...g(i),()=>A.web(q.url,q.name)):webTile(u,{name:q[0],url:q[2]},...g(i),()=>A.web(q[2],q[0])));y+=Math.ceil(l.length/cols)*110+46;}});
}};
export {grid,head,ago};
