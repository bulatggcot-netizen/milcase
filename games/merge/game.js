(function(){
const T={ru:{title:'Слияние Планет',best:'Рекорд',next:'Далее',over:'Переполнено!',again:'Играть заново',cont:'Смотреть рекламу: убрать верхние планеты и продолжить',clean:'Реклама: убрать мелкие',play:'Играть',tap:'Бросай планеты. Две одинаковые\nсливаются в планету побольше.\nСобери Солнце!',
names:['Астероид','Луна','Меркурий','Марс','Венера','Земля','Нептун','Уран','Сатурн','Юпитер','Солнце'],newbest:'Новый рекорд!'},
en:{title:'Planet Merge',best:'Best',next:'Next',over:'Overflow!',again:'Play again',cont:'Watch ad: remove top planets and continue',clean:'Ad: remove small ones',play:'Play',tap:'Drop planets. Two of a kind\nmerge into a bigger planet.\nMake the Sun!',
names:['Asteroid','Moon','Mercury','Mars','Venus','Earth','Neptune','Uranus','Saturn','Jupiter','Sun'],newbest:'New best!'}};
let L=T.ru;
const RS=[1,1.3,1.65,1.95,2.35,2.8,3.25,3.7,4.25,4.9,5.7];
const COL=[['#9a8f86','#5b524c'],['#e6e6ea','#8d8f9c'],['#c9a27a','#7a5a3c'],['#ff7a4a','#9c2f14'],['#ffd27a','#c98a2a'],['#4fa8ff','#1f5fbf'],['#4a6dff','#1c2c9c'],['#8ff0f0','#2d9ea8'],['#f5d38a','#b98a3a'],['#f0b07a','#9c5a2a'],['#fff27a','#ff8a00']];
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
let W,H,DPR,bx,by,bw,bh,unit,lineY;
let balls=[],state='menu',score=0,best=0,cur=0,nxt=0,aimX=0,cool=0,overT=0,usedCont=false,usedClean=false,paused=false,parts=[],floats=[],stars=[],buttons=[],t0=0,shake=0;
function sz(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;cv.style.width=W+'px';cv.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0);
 const oldW=bw;bh=Math.min(H-150,(W-20)/0.66);bw=bh*0.66;bx=(W-bw)/2;by=H-bh-14;unit=bw/22;lineY=by+bh*0.17;
 if(oldW&&oldW!==bw){const k=bw/oldW;balls.forEach(b=>{b.x=bx+(b.x-ox)*k;b.y=by+(b.y-oy)*k;b.px=b.x;b.py=b.y;b.r=RS[b.l]*unit})}ox=bx;oy=by;
 stars=Array.from({length:90},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.6+0.3,p:Math.random()*6}))}
let ox=0,oy=0;
function R(l){return RS[l]*unit}
function rnd(){return Math.floor(Math.random()*Math.random()*5)}
function mk(l,x,y){return {l,x,y,px:x,py:y,r:R(l),age:0,id:Math.random()}}
function save(){YG.set('m',{score,cur,nxt,usedCont,usedClean,balls:balls.map(b=>[b.l,(b.x-bx)/bw,(b.y-by)/bh])})}
function start(fresh){const sv=YG.get('m',null);
 if(!fresh&&sv&&sv.balls){score=sv.score||0;cur=sv.cur||0;nxt=sv.nxt||0;usedCont=!!sv.usedCont;usedClean=!!sv.usedClean;balls=sv.balls.map(a=>mk(a[0],bx+a[1]*bw,by+a[2]*bh))}
 else{balls=[];score=0;cur=rnd();nxt=rnd();usedCont=false;usedClean=false}
 aimX=bx+bw/2;state='play';overT=0;YG.gameplay(true);save()}
function drop(){if(state!=='play'||cool>0||paused)return;const r=R(cur);const x=Math.max(bx+r,Math.min(bx+bw-r,aimX));balls.push(mk(cur,x,lineY-r-4));cur=nxt;nxt=rnd();cool=0.45;YG.sfx(300,0.08,'sine',0.1,200);save()}
function burst(x,y,c,n,sp){for(let i=0;i<n;i++){const a=Math.random()*6.28,s=Math.random()*sp;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:1,c,r:2+Math.random()*3})}}
function step(dt){
 const g=unit*55;const sub=6,h=dt/sub;
 for(let s=0;s<sub;s++){
  for(const b of balls){const vx=(b.x-b.px)*0.995,vy=(b.y-b.py)*0.995;b.px=b.x;b.py=b.y;b.x+=vx;b.y+=vy+g*h*h}
  for(let i=0;i<balls.length;i++){const a=balls[i];for(let j=i+1;j<balls.length;j++){const b=balls[j];const dx=b.x-a.x,dy=b.y-a.y,rr=a.r+b.r,d2=dx*dx+dy*dy;
   if(d2<rr*rr&&d2>0.0001){const d=Math.sqrt(d2);
    if(a.l===b.l&&!a.dead&&!b.dead&&a.l<10){a.dead=b.dead=true;merge(a,b);continue}
    if(a.l===b.l&&a.l===10&&!a.dead&&!b.dead){a.dead=b.dead=true;score+=500;burst((a.x+b.x)/2,(a.y+b.y)/2,'#fff27a',80,9);continue}
    const ov=(rr-d)/d*0.5,ma=a.r*a.r,mb=b.r*b.r,ta=mb/(ma+mb),tb=ma/(ma+mb);
    a.x-=dx*ov*ta*1.6;a.y-=dy*ov*ta*1.6;b.x+=dx*ov*tb*1.6;b.y+=dy*ov*tb*1.6}}}
  if(balls.some(b=>b.dead))balls=balls.filter(b=>!b.dead);
  for(const b of balls){if(b.x-b.r<bx){b.x=bx+b.r}if(b.x+b.r>bx+bw){b.x=bx+bw-b.r}if(b.y+b.r>by+bh){b.y=by+bh-b.r;b.px=b.x-(b.x-b.px)*0.9}}
 }
 for(const b of balls){b.age+=dt;b.r+=(R(b.l)-b.r)*0.3}
}
function merge(a,b){const l=a.l+1;const n=mk(l,(a.x+b.x)/2,(a.y+b.y)/2);n.r=R(a.l);balls.push(n);const gain=(l*(l+1))/2*2;score+=gain;
 burst(n.x,n.y,COL[l][0],10+l*3,2+l*0.5);floats.push({t:'+'+gain,x:n.x,y:n.y,a:1,c:'#fff'});if(l>=6)floats.push({t:L.names[l],x:n.x,y:n.y-n.r-10,a:1.4,c:COL[l][0]});
 YG.sfx(330*Math.pow(1.12,l),0.18,'triangle',0.16,440*Math.pow(1.12,l));if(l>=7)shake=6}
function gameOver(){state='over';YG.gameplay(false);YG.sfx(200,0.6,'sawtooth',0.12,70);if(score>best){best=score;YG.set('best',best);floats.push({t:L.newbest,x:W/2,y:H*0.3,a:1.8,c:'#ffd25a'})}save()}
function planet(x,y,r,l,ang){
 if(l===10){const gl=ctx.createRadialGradient(x,y,r*0.5,x,y,r*1.5);gl.addColorStop(0,'rgba(255,200,40,.5)');gl.addColorStop(1,'rgba(255,120,0,0)');ctx.fillStyle=gl;ctx.beginPath();ctx.arc(x,y,r*1.5,0,6.29);ctx.fill()}
 if(l===8){ctx.strokeStyle='rgba(230,200,140,.85)';ctx.lineWidth=r*0.16;ctx.beginPath();ctx.ellipse(x,y,r*1.45,r*0.38,-0.3,Math.PI,2*Math.PI);ctx.stroke()}
 const g=ctx.createRadialGradient(x-r*0.35,y-r*0.4,r*0.1,x,y,r);g.addColorStop(0,COL[l][0]);g.addColorStop(1,COL[l][1]);ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,6.29);ctx.fill();
 ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,6.29);ctx.clip();
 if(l===5){ctx.fillStyle='#3fbf5a';for(let i=0;i<4;i++){const a=ang+i*1.7;ctx.beginPath();ctx.ellipse(x+Math.cos(a)*r*0.45,y+Math.sin(a*1.3)*r*0.35,r*0.32,r*0.2,a,0,6.29);ctx.fill()}}
 else if(l===9||l===8||l===6||l===7){ctx.fillStyle='rgba(255,255,255,.14)';for(let i=-3;i<=3;i+=2){ctx.fillRect(x-r,y+i*r*0.22,2*r,r*0.12)}if(l===9){ctx.fillStyle='#c0503a';ctx.beginPath();ctx.ellipse(x+r*0.3,y+r*0.35,r*0.22,r*0.13,0,0,6.29);ctx.fill()}}
 else if(l<=3){ctx.fillStyle='rgba(0,0,0,.18)';for(let i=0;i<3;i++){const a=ang*0.5+i*2.1;ctx.beginPath();ctx.arc(x+Math.cos(a)*r*0.5,y+Math.sin(a)*r*0.45,r*0.17,0,6.29);ctx.fill()}}
 ctx.restore();
 if(l===8){ctx.strokeStyle='rgba(240,215,160,.95)';ctx.lineWidth=r*0.16;ctx.beginPath();ctx.ellipse(x,y,r*1.45,r*0.38,-0.3,0,Math.PI);ctx.stroke()}
 // face
 ctx.fillStyle='#1a1530';const e=r*0.13;ctx.beginPath();ctx.arc(x-r*0.3,y-r*0.05,e,0,6.29);ctx.arc(x+r*0.3,y-r*0.05,e,0,6.29);ctx.fill();
 ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x-r*0.26,y-r*0.1,e*0.4,0,6.29);ctx.arc(x+r*0.34,y-r*0.1,e*0.4,0,6.29);ctx.fill();
 ctx.strokeStyle='#1a1530';ctx.lineWidth=Math.max(1.2,r*0.06);ctx.beginPath();ctx.arc(x,y+r*0.12,r*0.18,0.15*Math.PI,0.85*Math.PI);ctx.stroke();
 ctx.fillStyle='rgba(255,255,255,.25)';ctx.beginPath();ctx.ellipse(x-r*0.4,y-r*0.5,r*0.25,r*0.13,-0.6,0,6.29);ctx.fill()}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function wrapText(t,x,y,maxW,lh){const words=t.split(' ');let line='',ly=y;const lines=[];for(const w of words){const tt=line?line+' '+w:w;if(ctx.measureText(tt).width>maxW&&line){lines.push(line);line=w}else line=tt}lines.push(line);const off=(lines.length-1)*lh/2;lines.forEach((s,i)=>ctx.fillText(s,x,y-off+i*lh))}
function btn(x,y,w,h,txt,col,id){rr(x,y,w,h,Math.min(h/2,24));ctx.fillStyle=col;ctx.fill();ctx.fillStyle='#fff';ctx.font='bold '+Math.round(Math.min(h*0.32,19))+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';wrapText(txt,x+w/2,y+h/2+1,w-24,Math.min(h*0.32,19)*1.15);buttons.push({x,y,w,h,id})}
let last=0,ang=0;
function frame(ts){const dt=Math.min(0.033,(ts-last)/1000||0.016);last=ts;buttons=[];ang+=dt;
 if(state==='play'&&!paused&&!YG.adOpen){step(dt);cool=Math.max(0,cool-dt);
  const danger=balls.some(b=>b.age>1.2&&b.y-b.r<lineY&&Math.abs(b.y-b.py)<1.5);overT=danger?overT+dt:Math.max(0,overT-dt*2);if(overT>2.2)gameOver()}
 ctx.save();if(shake>0){ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake*=0.88;if(shake<0.4)shake=0}
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#120b33');g.addColorStop(1,'#04030f');ctx.fillStyle=g;ctx.fillRect(-20,-20,W+40,H+40);
 stars.forEach(s=>{ctx.globalAlpha=0.4+0.4*Math.sin(ang*2+s.p);ctx.fillStyle='#fff';ctx.fillRect(s.x,s.y,s.r,s.r)});ctx.globalAlpha=1;
 // jar
 ctx.fillStyle='rgba(120,110,255,.08)';rr(bx-6,by-6,bw+12,bh+12,18);ctx.fill();ctx.strokeStyle='rgba(170,160,255,.5)';ctx.lineWidth=3;rr(bx-6,by-6,bw+12,bh+12,18);ctx.stroke();
 ctx.setLineDash([10,8]);ctx.strokeStyle=overT>0.2?'rgba(255,60,60,'+(0.5+0.5*Math.sin(ang*14))+')':'rgba(255,255,255,.25)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(bx,lineY);ctx.lineTo(bx+bw,lineY);ctx.stroke();ctx.setLineDash([]);
 if(state==='play'){const r=R(cur);const x=Math.max(bx+r,Math.min(bx+bw-r,aimX));ctx.strokeStyle='rgba(255,255,255,.15)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,lineY);ctx.lineTo(x,by+bh);ctx.stroke();if(cool<=0)planet(x,lineY-r-4,r,cur,ang)}
 balls.forEach(b=>planet(b.x,b.y,b.r,b.l,ang+b.id*9));
 parts=parts.filter(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=0.08;p.l-=0.02;ctx.globalAlpha=Math.max(0,p.l);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.29);ctx.fill();return p.l>0});ctx.globalAlpha=1;
 floats=floats.filter(f=>{f.a-=0.016;f.y-=0.7;ctx.globalAlpha=Math.max(0,Math.min(1,f.a));ctx.font='900 24px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='rgba(0,0,0,.6)';ctx.strokeText(f.t,f.x,f.y);ctx.fillStyle=f.c;ctx.fillText(f.t,f.x,f.y);return f.a>0});ctx.globalAlpha=1;
 ctx.restore();
 // HUD
 const top=Math.max(10,by-120);ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.font='900 34px system-ui,sans-serif';ctx.fillText(score,bx,top+26);
 ctx.font='600 14px system-ui,sans-serif';ctx.fillStyle='#ffd25a';ctx.fillText(L.best+': '+best,bx,top+56);
 ctx.textAlign='right';ctx.fillStyle='#cfd3ff';ctx.fillText(L.next,bx+bw-46,top+26);planet(bx+bw-20,top+26,Math.min(18,R(nxt)),nxt,ang);
 if(state==='play'&&!usedClean)btn(bx+bw-170,top+48,170,30,L.clean,'#7a4dff','clean');
 if(state!=='play'){ctx.fillStyle='rgba(5,4,20,.8)';ctx.fillRect(0,0,W,H);ctx.textAlign='center';const cx=W/2,cy=H/2,w=Math.min(360,W-40);
  if(state==='menu'){ctx.font='900 42px system-ui,sans-serif';ctx.fillStyle='#ffd25a';ctx.fillText(L.title,cx,cy-150);for(let i=0;i<6;i++)planet(cx-125+i*50,cy-90,12+i*1.5,i*2,ang);
   ctx.font='17px system-ui,sans-serif';ctx.fillStyle='#cfd3ff';L.tap.split('\n').forEach((s,i)=>ctx.fillText(s,cx,cy-40+i*24));ctx.fillStyle='#fff';ctx.font='600 18px system-ui,sans-serif';ctx.fillText(L.best+': '+best,cx,cy+50);btn(cx-w/2,cy+80,w,58,L.play,'#2fbf6b','play')}
  else{ctx.font='900 40px system-ui,sans-serif';ctx.fillStyle='#fff';ctx.fillText(L.over,cx,cy-130);ctx.font='bold 54px system-ui,sans-serif';ctx.fillStyle='#ffd25a';ctx.fillText(score,cx,cy-70);ctx.font='600 18px system-ui,sans-serif';ctx.fillStyle='#cfd3ff';ctx.fillText(L.best+': '+best,cx,cy-25);
   if(!usedCont)btn(cx-w/2,cy+10,w,64,L.cont,'#7a4dff','cont');btn(cx-w/2,cy+(usedCont?10:90),w,56,L.again,'#2fbf6b','again')}}
 requestAnimationFrame(frame)}
function hit(x,y){return buttons.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)}
let down=false;
cv.addEventListener('pointerdown',e=>{const b=hit(e.clientX,e.clientY);
 if(b){YG.sfx(440,0.08,'triangle',0.12);
  if(b.id==='play')start(false);
  else if(b.id==='again')YG.fullscreen(()=>start(true));
  else if(b.id==='cont')YG.rewarded(()=>{usedCont=true;balls.sort((p,q)=>p.y-q.y);balls.splice(0,Math.ceil(balls.length/3));balls.forEach(p=>p.age=0);overT=0;state='play';YG.gameplay(true);save()});
  else if(b.id==='clean'){YG.gameplay(false);YG.rewarded(()=>{usedClean=true;balls.filter(p=>p.l<=1).forEach(p=>burst(p.x,p.y,COL[p.l][0],8,3));balls=balls.filter(p=>p.l>1);save()},()=>YG.gameplay(true))}
  return}
 if(state!=='play')return;down=true;aimX=e.clientX;if(e.pointerType==='mouse'){drop();down=false}});
cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||down)aimX=e.clientX});
cv.addEventListener('pointerup',e=>{if(down){aimX=e.clientX;drop()}down=false});
cv.addEventListener('pointercancel',()=>down=false);
addEventListener('resize',sz);
YG.on('pause',()=>{paused=true});YG.on('resume',()=>{paused=false});
setInterval(()=>{if(state==='play')save()},4000);
YG.init().then(()=>{L=['ru','be','kk','uk','uz'].includes(YG.lang)?T.ru:T.en;document.title=L.title;best=YG.get('best',0);sz();
 const sv=YG.get('m',null);if(sv&&sv.balls){balls=sv.balls.map(a=>mk(a[0],bx+a[1]*bw,by+a[2]*bh));score=sv.score||0;cur=sv.cur||0;nxt=sv.nxt||0}else{cur=rnd();nxt=rnd()}
 document.getElementById('ld').remove();requestAnimationFrame(frame);YG.ready()});
})();
