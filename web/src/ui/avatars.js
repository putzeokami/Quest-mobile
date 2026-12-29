// Avatares próprios, desenhados por código.
const L=[ // fundo, pele, cabelo, estilo, roupa, acessório
 ['#ff9a5c','#e8b08a','#3b2418','curto','#2b3a67','visor'],['#4cc3c7','#8d5a3c','#17110f','black','#f2b134',''],['#8f7bf2','#f3cdb0','#c4542f','longo','#2f8f6b',''],['#f2657c','#c98a62','#241a17','coque','#3b2f6b','oculos'],
 ['#5b8df6','#6b4229','#120d0c','trancas','#e2554d',''],['#58c07a','#f0c19c','#e3b34c','franja','#33415c','visor'],['#f2c14e','#d79c76','#4b4b57','bone','#1f6f78',''],['#d774d1','#a76d4a','#2d1b3f','longo','#f0f0f4','oculos'],
 ['#3d4a66','#9fe3d6','','robo','#c9d2de','visor'],['#e07a5f','#f0b27a','','gato','#3d405b','']];
export const AVATARS=L.length;
export function avatar(c,i,x,y,r,ring){
  const[bg,sk,hr,st,cl,ac]=L[((i|0)%L.length+L.length)%L.length];c.save();c.beginPath();c.arc(x,y,r,0,7);c.clip();const g=c.createLinearGradient(x,y-r,x,y+r);g.addColorStop(0,bg);g.addColorStop(1,'#1d1f2a');c.fillStyle=bg;c.fillRect(x-r,y-r,2*r,2*r);c.globalAlpha=.45;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.globalAlpha=1;
  c.translate(x,y);c.scale(r/50,r/50);const E=(a,b,p,q,f)=>{c.beginPath();c.ellipse(a,b,p,q,0,0,7);c.fillStyle=f;c.fill();},R=(a,b,w,h,q,f)=>{c.beginPath();c.roundRect(a,b,w,h,q);c.fillStyle=f;c.fill();};
  if(st==='longo')R(-27,-26,54,62,25,hr);if(st==='trancas'){R(-29,-16,11,52,5,hr);R(18,-16,11,52,5,hr);}if(st==='black')E(0,-14,33,30,hr);if(st==='coque')E(0,-38,12,11,hr);
  E(0,52,36,28,cl);R(-8,10,16,20,7,sk);c.globalAlpha=.16;R(-8,16,16,7,4,'#000');c.globalAlpha=1;
  if(st==='gato'){c.fillStyle=sk;for(const s of[-1,1]){c.beginPath();c.moveTo(s*22,-16);c.lineTo(s*20,-38);c.lineTo(s*5,-26);c.fill();}}
  if(st==='robo'){R(-23,-26,46,44,13,sk);R(-2,-37,4,12,2,'#c9d2de');E(0,-38,5,5,'#ff9a5c');}else{E(0,-5,22,25,sk);E(-22,-3,4,6,sk);E(22,-3,4,6,sk);}
  c.fillStyle=hr;c.beginPath();
  if(st==='curto'||st==='coque'||st==='trancas'||st==='black'){c.moveTo(-23,-6);c.bezierCurveTo(-26,-38,26,-38,23,-6);c.bezierCurveTo(18,-18,8,-19,0,-18);c.bezierCurveTo(-10,-18,-18,-17,-23,-6);c.fill();}
  if(st==='longo'){c.moveTo(-24,4);c.bezierCurveTo(-28,-40,28,-40,24,4);c.bezierCurveTo(20,-12,10,-20,-4,-20);c.bezierCurveTo(-14,-18,-20,-10,-24,4);c.fill();}
  if(st==='franja'){c.moveTo(-24,2);c.bezierCurveTo(-30,-38,30,-40,24,2);c.lineTo(20,-10);c.bezierCurveTo(8,-6,-8,-8,-20,-10);c.fill();}
  if(st==='bone'){c.moveTo(-23,-12);c.bezierCurveTo(-24,-38,24,-38,23,-12);c.fill();R(-25,-16,62,7,4,'#2f3140');}
  if(st==='gato'){c.strokeStyle='rgba(60,40,30,.55)';c.lineWidth=1.8;for(const s of[-1,1])for(const d of[0,5]){c.beginPath();c.moveTo(s*10,4+d);c.lineTo(s*27,1+d*1.6);c.stroke();}E(0,1,3,2.2,'#7a3b3b');}
  if(ac==='visor'){R(-25,-13,50,18,8,'#f2f3f5');R(-21,-10,42,12,6,'#20242e');c.globalAlpha=.5;R(-17,-8,14,3,1.5,'#8fd4ff');c.globalAlpha=1;}
  else{E(-8,-4,2.8,3.6,'#22181a');E(8,-4,2.8,3.6,'#22181a');E(-7,-5.3,.9,1,'#fff');E(9,-5.3,.9,1,'#fff');if(ac==='oculos'){c.strokeStyle='#22242c';c.lineWidth=2.2;for(const s of[-1,1]){c.beginPath();c.arc(s*8.5,-4,7,0,7);c.stroke();}c.beginPath();c.moveTo(-1.5,-4);c.lineTo(1.5,-4);c.stroke();}}
  c.strokeStyle='rgba(70,24,24,.85)';c.lineWidth=2;c.lineCap='round';c.beginPath();c.arc(0,6,6,.35,2.8);c.stroke();c.restore();
  if(ring){c.beginPath();c.arc(x,y,r+4,0,7);c.strokeStyle=ring;c.lineWidth=4;c.stroke();}
}
