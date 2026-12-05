(function(){
const T={ru:{title:'Блок Мастер',score:'Очки',best:'Рекорд',over:'Нет ходов',again:'Играть заново',cont:'Смотреть рекламу: 3 новые фигуры',refresh:'Реклама: новые фигуры',combo:'Комбо',great:['Отлично!','Супер!','Невероятно!','Мастер!'],newbest:'Новый рекорд!',tap:'Перетаскивай фигуры на поле.\nЗаполняй ряды и столбцы.',play:'Играть'},
en:{title:'Block Master',score:'Score',best:'Best',over:'No moves left',again:'Play again',cont:'Watch ad: 3 new pieces',refresh:'Ad: new pieces',combo:'Combo',great:['Great!','Super!','Amazing!','Master!'],newbest:'New best!',tap:'Drag pieces onto the board.\nFill rows and columns.',play:'Play'}};
let L=T.ru;
const N=8;
const SHAPES=[[[0,0]],[[0,0],[1,0]],[[0,0],[0,1]],[[0,0],[1,0],[2,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[2,0],[3,0]],[[0,0],[0,1],[0,2],[0,3]],
[[0,0],[1,0],[2,0],[3,0],[4,0]],[[0,0],[0,1],[0,2],[0,3],[0,4]],[[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2]],
[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]],[[0,0],[1,0],[0,1],[1,1],[0,2],[1,2]],
[[0,0],[0,1],[1,1]],[[1,0],[0,1],[1,1]],[[0,0],[1,0],[0,1]],[[0,0],[1,0],[1,1]],
[[0,0],[0,1],[0,2],[1,2]],[[1,0],[1,1],[1,2],[0,2]],[[0,0],[1,0],[2,0],[0,1]],[[0,0],[1,0],[2,0],[2,1]],[[0,0],[1,0],[1,1],[1,2]],[[0,0],[1,0],[0,1],[0,2]],
[[0,0],[1,0],[2,0],[1,1]],[[1,0],[0,1],[1,1],[2,1]],[[0,0],[0,1],[1,1],[0,2]],[[1,0],[0,1],[1,1],[1,2]],
[[0,0],[1,0],[1,1],[2,1]],[[1,0],[2,0],[0,1],[1,1]],[[0,0],[0,1],[1,1],[1,2]],[[1,0],[1,1],[0,1],[0,2]],
[[0,0],[0,1],[0,2],[1,2],[2,2]],[[2,0],[2,1],[0,2],[1,2],[2,2]],[[0,0],[1,0],[2,0],[0,1],[0,2]],[[0,0],[1,0],[2,0],[2,1],[2,2]]];
const COLORS=['#ff5d73','#ffb03b','#ffe14d','#4cd97b','#3ec7ff','#5b7cff','#b56bff','#ff6bd6'];
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
let W,H,DPR,cell,bx,by,trayY,trayX,trayW,trayH,land;
let board,tray,score,best,combo,state='menu',usedCont=false,drag=null,parts=[],floats=[],clearing=[],shake=0,pulse=0;
function sz(){DPR=Math.min(window.devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;cv.style.width=W+'px';cv.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0);
 land=W>H*1.15;
 if(land){cell=Math.floor(Math.min((H-120)/N,(W*0.58)/N));bx=Math.floor(W*0.42-cell*N/2);by=Math.floor((H-cell*N)/2+20);trayX=bx+cell*N+30;trayW=W-trayX-20;trayY=by;trayH=cell*N}
 else{cell=Math.floor(Math.min((W-24)/N,(H-260)/N));bx=Math.floor((W-cell*N)/2);by=Math.max(90,Math.floor((H-cell*N-cell*3.6)/2+30));trayX=12;trayW=W-24;trayY=by+cell*N+18;trayH=Math.min(cell*3.6,H-trayY-10)}}
function shapeSize(s){let w=0,h=0;s.forEach(p=>{w=Math.max(w,p[0]+1);h=Math.max(h,p[1]+1)});return [w,h]}
function fits(s,cx,cy){for(const p of s){const x=cx+p[0],y=cy+p[1];if(x<0||y<0||x>=N||y>=N||board[y][x])return false}return true}
function anyFit(s){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(fits(s,x,y))return true;return false}
function rndPiece(){const r=Math.random();let idx;const pool=score<300?SHAPES.slice(0,31):SHAPES;idx=Math.floor(Math.random()*pool.length);return {s:pool[idx],c:Math.floor(Math.random()*COLORS.length)}}
function newTray(){for(let t=0;t<40;t++){const tr=[rndPiece(),rndPiece(),rndPiece()];if(tr.some(p=>anyFit(p.s))||t==39){tray=tr;return}}}
function traySlot(i){if(land){const h=trayH/3;return {x:trayX,y:trayY+h*i,w:trayW,h:h}}const w=trayW/3;return {x:trayX+w*i,y:trayY,w:w,h:trayH}}
function trayScale(p,sl){const [w,h]=shapeSize(p.s);return Math.min(cell*0.6,(sl.w-16)/w,(sl.h-16)/h)}
function save(){YG.set('b',{board,tray,score,combo,usedCont})}
function start(fresh){
 const sv=YG.get('b',null);
 if(!fresh&&sv&&sv.board&&sv.tray){board=sv.board;tray=sv.tray;score=sv.score||0;combo=sv.combo||0;usedCont=!!sv.usedCont}
 else{board=Array.from({length:N},()=>Array(N).fill(0));score=0;combo=0;usedCont=false;newTray()}
 state='play';YG.gameplay(true);save();
 if(!tray.some(p=>p&&anyFit(p.s)))gameOver();
}
function gameOver(){state='over';YG.gameplay(false);YG.sfx(220,0.5,'triangle',0.2,90);
 if(score>best){best=score;YG.set('best',best);floats.push({t:L.newbest,x:W/2,y:by+cell*2,a:1.6,c:'#ffe14d',s:34})}save()}
function place(p,cx,cy,ti){
 p.s.forEach(q=>board[cy+q[1]][cx+q[0]]=p.c+1);tray[ti]=null;score+=p.s.length;YG.sfx(520,0.08,'square',0.08);
 const rows=[],cols=[];for(let i=0;i<N;i++){if(board[i].every(v=>v))rows.push(i);if(board.every(r=>r[i]))cols.push(i)}
 const lines=rows.length+cols.length;
 if(lines){combo++;const gain=lines*10*lines*Math.max(1,combo);score+=gain;
  const set=new Set();rows.forEach(r=>{for(let x=0;x<N;x++)set.add(x+','+r)});cols.forEach(c=>{for(let y=0;y<N;y++)set.add(c+','+y)});
  set.forEach(k=>{const [x,y]=k.split(',').map(Number);const col=COLORS[board[y][x]-1]||'#fff';clearing.push({x,y,c:col,t:0});board[y][x]=0;
   for(let i=0;i<3;i++)parts.push({x:bx+x*cell+cell/2,y:by+y*cell+cell/2,vx:(Math.random()-.5)*7,vy:(Math.random()-.9)*7,l:1,c:col,r:cell*0.18})});
  const msg=lines>=2||combo>=2?L.great[Math.min(3,Math.max(lines,combo)-2>=0?Math.min(3,Math.max(lines,combo)-2):0)]:'';
  floats.push({t:'+'+gain,x:bx+(cx+1)*cell,y:by+cy*cell,a:1.2,c:'#fff',s:28});
  if(msg)floats.push({t:msg+(combo>1?'  '+L.combo+' x'+combo:''),x:W/2,y:by+cell*N/2,a:1.5,c:'#ffe14d',s:36});
  shake=lines>1?10:5;for(let i=0;i<lines;i++)setTimeout(()=>YG.sfx(660+i*180,0.25,'sine',0.18,1320+i*200),i*90);
 }else combo=0;
 if(tray.every(t=>!t))newTray();
 save();
 if(!tray.some(t=>t&&anyFit(t.s)))setTimeout(()=>{if(state==='play'&&!tray.some(t=>t&&anyFit(t.s)))gameOver()},500);
}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function block(x,y,s,col,alpha){ctx.globalAlpha=alpha==null?1:alpha;const m=s*0.06;
 const g=ctx.createLinearGradient(x,y,x,y+s);g.addColorStop(0,lighten(col,0.35));g.addColorStop(1,col);ctx.fillStyle=g;rr(x+m,y+m,s-2*m,s-2*m,s*0.18);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.35)';rr(x+s*0.18,y+s*0.14,s*0.64,s*0.16,s*0.08);ctx.fill();
 ctx.strokeStyle='rgba(0,0,0,.25)';ctx.lineWidth=Math.max(1,s*0.04);rr(x+m,y+m,s-2*m,s-2*m,s*0.18);ctx.stroke();ctx.globalAlpha=1}
function lighten(h,a){const n=parseInt(h.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;r=Math.round(r+(255-r)*a);g=Math.round(g+(255-g)*a);b=Math.round(b+(255-b)*a);return 'rgb('+r+','+g+','+b+')'}
function btn(x,y,w,h,txt,col,id){rr(x,y,w,h,h/2);ctx.fillStyle=col;ctx.fill();ctx.fillStyle='#fff';ctx.font='bold '+Math.round(h*0.36)+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,x+w/2,y+h/2+1);buttons.push({x,y,w,h,id})}
let buttons=[];
function dropCell(){if(!drag)return null;const p=drag.p;const [w,h]=shapeSize(p.s);const px=drag.x-w*cell/2,py=drag.y-h*cell/2-drag.lift;const cx=Math.round((px-bx)/cell),cy=Math.round((py-by)/cell);return fits(p.s,cx,cy)?[cx,cy]:null}
function draw(t){
 buttons=[];pulse+=0.05;
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1d1f4a');g.addColorStop(1,'#0c0d24');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.save();if(shake>0){ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake*=0.85;if(shake<0.5)shake=0}
 // header
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';
 const hy=land?by-34:by-50;
 ctx.font='bold 34px system-ui,sans-serif';ctx.fillText(score,bx+cell*N/2,hy);
 ctx.font='600 15px system-ui,sans-serif';ctx.fillStyle='#ffd25a';ctx.textAlign='left';ctx.fillText(L.best+': '+best,bx,hy);
 if(state==='play'){const bw=Math.min(150,cell*2.6),bh=30;btn(bx+cell*N-bw,hy-bh/2,bw,bh,L.refresh,'#7a4dff','refresh')}
 // board
 ctx.fillStyle='rgba(0,0,0,.35)';rr(bx-8,by-8,cell*N+16,cell*N+16,14);ctx.fill();
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){ctx.fillStyle='rgba(255,255,255,.06)';rr(bx+x*cell+2,by+y*cell+2,cell-4,cell-4,6);ctx.fill();
  if(board[y][x])block(bx+x*cell,by+y*cell,cell,COLORS[board[y][x]-1])}
 const dc=dropCell();
 if(dc){const p=drag.p;p.s.forEach(q=>block(bx+(dc[0]+q[0])*cell,by+(dc[1]+q[1])*cell,cell,COLORS[p.c],0.35));
  // lines preview
  const tmp=board.map(r=>r.slice());p.s.forEach(q=>tmp[dc[1]+q[1]][dc[0]+q[0]]=1);
  ctx.fillStyle='rgba(255,255,255,'+(0.18+0.1*Math.sin(pulse*4))+')';
  for(let i=0;i<N;i++){if(tmp[i].every(v=>v)){rr(bx,by+i*cell,cell*N,cell,8);ctx.fill()}if(tmp.every(r=>r[i])){rr(bx+i*cell,by,cell,cell*N,8);ctx.fill()}}}
 clearing=clearing.filter(c=>{c.t+=0.06;const s=cell*(1-c.t);if(s>0)block(bx+c.x*cell+(cell-s)/2,by+c.y*cell+(cell-s)/2,s,c.c,1-c.t);return c.t<1});
 // tray
 tray&&tray.forEach((p,i)=>{if(!p||(drag&&drag.i===i))return;const sl=traySlot(i);const s=trayScale(p,sl);const [w,h]=shapeSize(p.s);const ox=sl.x+(sl.w-w*s)/2,oy=sl.y+(sl.h-h*s)/2;
  const ok=anyFit(p.s);p.s.forEach(q=>block(ox+q[0]*s,oy+q[1]*s,s,ok?COLORS[p.c]:'#555a70'))});
 if(drag){const p=drag.p;const [w,h]=shapeSize(p.s);const px=drag.x-w*cell/2,py=drag.y-h*cell/2-drag.lift;p.s.forEach(q=>block(px+q[0]*cell,py+q[1]*cell,cell,COLORS[p.c],0.95))}
 parts=parts.filter(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=0.35;p.l-=0.025;ctx.globalAlpha=Math.max(0,p.l);ctx.fillStyle=p.c;ctx.fillRect(p.x-p.r/2,p.y-p.r/2,p.r,p.r);return p.l>0});ctx.globalAlpha=1;
 floats=floats.filter(f=>{f.a-=0.018;f.y-=0.8;ctx.globalAlpha=Math.min(1,Math.max(0,f.a));ctx.font='900 '+f.s+'px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=5;ctx.strokeStyle='rgba(0,0,0,.6)';ctx.strokeText(f.t,f.x,f.y);ctx.fillStyle=f.c;ctx.fillText(f.t,f.x,f.y);return f.a>0});ctx.globalAlpha=1;
 ctx.restore();
 if(state==='over'||state==='menu'){ctx.fillStyle='rgba(8,8,25,.78)';ctx.fillRect(0,0,W,H);ctx.textAlign='center';ctx.fillStyle='#fff';
  const cx=W/2,cy=H/2,bw=Math.min(340,W-40);
  if(state==='menu'){ctx.font='900 46px system-ui,sans-serif';ctx.fillStyle='#ffd25a';ctx.fillText(L.title,cx,cy-120);
   ctx.font='17px system-ui,sans-serif';ctx.fillStyle='#cfd3ff';L.tap.split('\n').forEach((s,i)=>ctx.fillText(s,cx,cy-60+i*24));
   ctx.fillStyle='#fff';ctx.font='600 18px system-ui,sans-serif';ctx.fillText(L.best+': '+best,cx,cy+5);btn(cx-bw/2,cy+40,bw,58,L.play,'#2fbf6b','play')}
  else{ctx.font='900 40px system-ui,sans-serif';ctx.fillText(L.over,cx,cy-130);ctx.font='bold 54px system-ui,sans-serif';ctx.fillStyle='#ffd25a';ctx.fillText(score,cx,cy-65);
   ctx.font='600 18px system-ui,sans-serif';ctx.fillStyle='#cfd3ff';ctx.fillText(L.best+': '+best,cx,cy-20);
   if(!usedCont)btn(cx-bw/2,cy+15,bw,56,L.cont,'#7a4dff','cont');btn(cx-bw/2,cy+(usedCont?15:85),bw,56,L.again,'#2fbf6b','again')}}
 requestAnimationFrame(draw)}
function hit(x,y){return buttons.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)}
cv.addEventListener('pointerdown',e=>{const x=e.clientX,y=e.clientY;const b=hit(x,y);
 if(b){YG.sfx(440,0.08,'triangle',0.12);
  if(b.id==='play'){start(false)}
  else if(b.id==='again'){YG.fullscreen(()=>start(true))}
  else if(b.id==='cont'){YG.rewarded(()=>{usedCont=true;tray=[{s:SHAPES[0],c:3},{s:SHAPES[1],c:4},{s:SHAPES[2],c:5}];state='play';YG.gameplay(true);save()})}
  else if(b.id==='refresh'){YG.gameplay(false);YG.rewarded(()=>{newTray();save()},()=>YG.gameplay(true))}
  return}
 if(state!=='play')return;
 tray.forEach((p,i)=>{if(!p)return;const sl=traySlot(i);if(x>=sl.x&&x<=sl.x+sl.w&&y>=sl.y&&y<=sl.y+sl.h){drag={p,i,x,y,lift:e.pointerType==='mouse'?0:cell*1.4};YG.sfx(330,0.05,'sine',0.08)}});
 if(drag)cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(drag){drag.x=e.clientX;drag.y=e.clientY}});
const up=e=>{if(!drag)return;const dc=dropCell();if(dc)place(drag.p,dc[0],dc[1],drag.i);else YG.sfx(160,0.1,'sine',0.08);drag=null};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',()=>drag=null);
addEventListener('resize',sz);
YG.on('pause',()=>{drag=null});
YG.init().then(()=>{L=T[YG.lang]||T.en;if(YG.lang==='ru'||YG.lang==='be'||YG.lang==='kk'||YG.lang==='uk'||YG.lang==='uz')L=T.ru;document.title=L.title;
 best=YG.get('best',0);sz();
 const sv=YG.get('b',null);board=sv&&sv.board?sv.board:Array.from({length:N},()=>Array(N).fill(0));tray=sv&&sv.tray?sv.tray:null;score=sv&&sv.score||0;
 document.getElementById('ld').remove();requestAnimationFrame(draw);YG.ready()});
})();
