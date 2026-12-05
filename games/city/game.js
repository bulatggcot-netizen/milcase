import * as THREE from './three.module.min.js';
const T={ru:{money:'/с',pop:'',build:{road:'Дорога',house:'Дом',shop:'Магазин',park:'Парк',power:'Ветряк',factory:'Завод',tower:'Высотка',school:'Школа',tv:'Телебашня'},
 lvl:'Ур.',cancel:'Отмена',hintRoad:'Веди пальцем по полю, чтобы проложить дорогу',hintBuild:'Нажми на свободную клетку рядом с дорогой',
 upgrade:'Улучшить',sell:'Снести',close:'Закрыть',max:'Макс. уровень',noRoad:'Нет дороги рядом: здание не работает',noMoney:'Не хватает денег',
 boost:'Реклама: доход x2 на 3 мин',boostOn:'x2 доход: ',lvlup:'Новый уровень!',unlock:'Открыто: ',ok:'Отлично',take:'Забрать',take2:'Реклама: забрать x2',
 away:'Пока тебя не было, город заработал',quest:'Задание',claim:'Забрать награду',noPower:'Не хватает энергии: доход снижен',
 st:{pop:'Жители',jobs:'Рабочие места',power:'Энергия',happy:'Счастье',inc:'Доход'},rot:'',sold:'Снесено',done:'Все задания выполнены!',
 q:['Построй 3 дома','Проложи 6 клеток дороги','Построй магазин','Набери 15 жителей','Построй парк','Построй ветряк','Доход 5 в секунду','Набери 60 жителей','Построй завод','Улучши любое здание до 3 ур.','Построй высотку','Набери 200 жителей','Построй школу','Доход 40 в секунду','Построй телебашню','Набери 600 жителей']},
en:{money:'/s',pop:'',build:{road:'Road',house:'House',shop:'Shop',park:'Park',power:'Wind turbine',factory:'Factory',tower:'Tower',school:'School',tv:'TV tower'},
 lvl:'Lv.',cancel:'Cancel',hintRoad:'Drag your finger to lay a road',hintBuild:'Tap a free tile next to a road',
 upgrade:'Upgrade',sell:'Demolish',close:'Close',max:'Max level',noRoad:'No road nearby: building is idle',noMoney:'Not enough money',
 boost:'Ad: x2 income for 3 min',boostOn:'x2 income: ',lvlup:'Level up!',unlock:'Unlocked: ',ok:'Great',take:'Collect',take2:'Ad: collect x2',
 away:'While you were away, the city earned',quest:'Quest',claim:'Claim reward',noPower:'Not enough power: income reduced',
 st:{pop:'Residents',jobs:'Jobs',power:'Power',happy:'Happiness',inc:'Income'},rot:'',sold:'Demolished',done:'All quests completed!',
 q:['Build 3 houses','Lay 6 road tiles','Build a shop','Reach 15 residents','Build a park','Build a wind turbine','Income 5 per second','Reach 60 residents','Build a factory','Upgrade any building to Lv.3','Build a tower','Reach 200 residents','Build a school','Income 40 per second','Build a TV tower','Reach 600 residents']}};
let L=T.ru;
const N=14,TILE=1;
const DEF={
 road:{cost:10,lvl:1,road:true},
 house:{cost:50,lvl:1,pop:6,pw:1,needRoad:true},
 shop:{cost:140,lvl:1,jobs:5,pw:1,needRoad:true},
 park:{cost:90,lvl:2,happy:8},
 power:{cost:220,lvl:2,pwOut:14},
 factory:{cost:450,lvl:3,jobs:14,pw:4,happy:-6,needRoad:true},
 tower:{cost:700,lvl:4,pop:30,pw:3,needRoad:true},
 school:{cost:900,lvl:5,happy:18,pw:2,needRoad:true,jobs:4},
 tv:{cost:3000,lvl:6,happy:30,pw:5,needRoad:true,jobs:8}};
const ORDER=['road','house','shop','park','power','factory','tower','school','tv'];
const XPL=[0,60,200,500,1100,2300,4500,8000,13000,20000,30000];
const QUESTS=[
 {f:s=>cnt('house'),n:3,r:120},{f:s=>cnt('road'),n:6,r:80},{f:s=>cnt('shop'),n:1,r:150},{f:s=>S.pop,n:15,r:200},
 {f:s=>cnt('park'),n:1,r:200},{f:s=>cnt('power'),n:1,r:300},{f:s=>S.inc,n:5,r:400},{f:s=>S.pop,n:60,r:600},
 {f:s=>cnt('factory'),n:1,r:800},{f:s=>maxLv(),n:3,r:900},{f:s=>cnt('tower'),n:1,r:1200},{f:s=>S.pop,n:200,r:1500},
 {f:s=>cnt('school'),n:1,r:2000},{f:s=>S.inc,n:40,r:3000},{f:s=>cnt('tv'),n:1,r:5000},{f:s=>S.pop,n:600,r:8000}];
let S={money:300,xp:0,level:1,grid:null,trees:null,quest:0,boostUntil:0,last:Date.now()};
let D={pop:0,cap:0,jobs:0,pw:0,pwUse:0,happy:50,inc:0};
const $=id=>document.getElementById(id);
function cnt(t){let c=0;for(const r of S.grid)for(const g of r)if(g&&g.t===t)c++;return c}
function maxLv(){let m=0;for(const r of S.grid)for(const g of r)if(g&&!DEF[g.t].road)m=Math.max(m,g.l);return m}
function fmt(n){n=Math.floor(n);if(n>=1e6)return (n/1e6).toFixed(1)+'M';if(n>=1e4)return (n/1e3).toFixed(1)+'k';return ''+n}
// ---------- three ----------
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;
document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x8fd3ff);scene.fog=new THREE.Fog(0x8fd3ff,28,60);
const camera=new THREE.PerspectiveCamera(38,innerWidth/innerHeight,0.1,200);
scene.add(new THREE.HemisphereLight(0xdff4ff,0x6b8f4a,1.1));
const sun=new THREE.DirectionalLight(0xfff1d6,2.0);sun.position.set(8,16,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:1,far:40});sun.shadow.bias=-0.0008;scene.add(sun);
const M={};function mat(c){if(!M[c])M[c]=new THREE.MeshLambertMaterial({color:c,flatShading:true});return M[c]}
function box(w,h,d,c,x=0,y=0,z=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y+h/2,z);m.castShadow=m.receiveShadow=true;return m}
function cyl(r1,r2,h,c,s=8,x=0,y=0,z=0){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,s),mat(c));m.position.set(x,y+h/2,z);m.castShadow=true;m.receiveShadow=true;return m}
// ground + island
const ground=new THREE.Group();scene.add(ground);
{const base=box(N+1.2,0.6,N+1.2,0x7a5a3a,0,-0.6,0);ground.add(base);const top=box(N+1.2,0.12,N+1.2,0x7ccf5a,0,-0.12,0);ground.add(top);
 const water=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshLambertMaterial({color:0x4fb3e8}));water.rotation.x=-Math.PI/2;water.position.y=-0.45;scene.add(water);
 const lines=new THREE.Group();const lm=new THREE.LineBasicMaterial({color:0x5fae45,transparent:true,opacity:.45});
 for(let i=0;i<=N;i++){const a=-N/2+i;lines.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a,0.005,-N/2),new THREE.Vector3(a,0.005,N/2)]),lm));
  lines.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-N/2,0.005,a),new THREE.Vector3(N/2,0.005,a)]),lm))}
 ground.add(lines)}
const sel=new THREE.Mesh(new THREE.PlaneGeometry(0.96,0.96),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.45,depthWrite:false}));
sel.rotation.x=-Math.PI/2;sel.position.y=0.02;sel.visible=false;scene.add(sel);
function tpos(i,j){return new THREE.Vector3(i-N/2+0.5,0,j-N/2+0.5)}
// ---------- models ----------
const PAST=[0xf7d9a8,0xf3b6a0,0xbfe3f2,0xd9f0b8,0xf6e7a0,0xe8c8f0];
let winTex=null;
function windowsTex(){if(winTex)return winTex;const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d');
 g.fillStyle='#9aa7b8';g.fillRect(0,0,64,64);for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=Math.random()<.35?'#ffe08a':'#3c5a7a';g.fillRect(4+x*15,4+y*15,10,10)}
 winTex=new THREE.CanvasTexture(c);winTex.colorSpace=THREE.SRGBColorSpace;winTex.wrapS=winTex.wrapT=THREE.RepeatWrapping;winTex.magFilter=THREE.NearestFilter;return winTex}
function tree(x,z,s=1){const g=new THREE.Group();g.add(cyl(0.05*s,0.07*s,0.25*s,0x7a4a2a,6));const c=new THREE.Mesh(new THREE.ConeGeometry(0.22*s,0.5*s,7),mat(0x3f9a3a));c.position.y=0.45*s;c.castShadow=true;g.add(c);
 const c2=new THREE.Mesh(new THREE.ConeGeometry(0.16*s,0.35*s,7),mat(0x52b545));c2.position.y=0.68*s;c2.castShadow=true;g.add(c2);g.position.set(x,0,z);return g}
function roof(w,h,d,c,y){const m=new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*0.75,h,4),mat(c));m.rotation.y=Math.PI/4;m.scale.set(w/Math.max(w,d),1,d/Math.max(w,d));m.position.y=y+h/2;m.castShadow=true;return m}
function model(t,l,seed){const g=new THREE.Group();const rnd=(k)=>{const x=Math.sin(seed*99+k*7.1)*1e4;return x-Math.floor(x)};
 if(t==='road'){g.add(box(1,0.04,1,0x55595f,0,0,0));return g}
 if(t==='house'){const c=PAST[Math.floor(rnd(1)*PAST.length)];const h=0.38+0.22*(l-1);g.add(box(0.62,h,0.56,c));g.add(roof(0.72,0.34,0.66,[0xd2553c,0x3c6fd2,0x8a5a3c][Math.floor(rnd(2)*3)],h));
  g.add(box(0.14,0.22,0.02,0x6a3d1e,0,0,0.285));for(let k=0;k<l;k++){g.add(box(0.14,0.1,0.02,0x9fe0ff,-0.18,0.1+k*0.22,0.285));g.add(box(0.14,0.1,0.02,0x9fe0ff,0.18,0.1+k*0.22,0.285))}
  if(l>=2)g.add(box(0.08,0.2,0.08,0x8a8a8a,0.18,h+0.08,-0.1));if(l>=3)g.add(tree(-0.36,0.34,0.6));return g}
 if(t==='shop'){const h=0.42+0.2*(l-1);g.add(box(0.78,h,0.62,0xf4f1ea));g.add(box(0.82,0.06,0.66,0x7a7f88,0,h,0));
  for(let k=0;k<6;k++)g.add(box(0.13,0.05,0.18,k%2?0xffffff:[0xe0443a,0x2f8fe0,0x2fbf6b][l-1],-0.33+k*0.132,0.3,0.38));
  g.add(box(0.5,0.18,0.02,0x9fe0ff,0,0.06,0.315));g.add(box(0.36,0.1,0.04,0xffc531,0,h+0.06,0.2));return g}
 if(t==='park'){g.add(box(0.94,0.05,0.94,0x5cc24a));g.add(cyl(0.18,0.2,0.08,0xb9c2cc,12,0,0.05,0));const w=cyl(0.14,0.14,0.03,0x4fb3e8,12,0,0.12,0);g.add(w);g.add(cyl(0.025,0.025,0.16,0xb9c2cc,6,0,0.12,0));
  g.add(tree(-0.32,-0.3,0.8));g.add(tree(0.32,-0.28,0.7));g.add(tree(0.3,0.32,0.75));if(l>=2)g.add(tree(-0.3,0.3,0.7));if(l>=3){g.add(box(0.3,0.05,0.08,0x8a5a3c,0,0.12,0.36))}g.userData.water=w;return g}
 if(t==='power'){g.add(box(0.5,0.06,0.5,0xc9ccd2));const h=0.9+0.25*(l-1);g.add(cyl(0.035,0.06,h,0xf4f6f8,8));const hub=new THREE.Group();hub.position.set(0,h,0.07);
  hub.add(box(0.1,0.08,0.16,0xe8eaee,0,-0.04,-0.06));for(let k=0;k<3;k++){const b=box(0.05,0.5+0.1*l,0.015,0xffffff,0,0,0.03);b.position.y=0;b.geometry.translate(0,(0.5+0.1*l)/2,0);const p=new THREE.Group();p.add(b);p.rotation.z=k*Math.PI*2/3;hub.add(p)}
  g.add(hub);g.userData.spin=hub;return g}
 if(t==='factory'){const h=0.5+0.15*(l-1);g.add(box(0.86,h,0.7,0xb0a59a));for(let k=0;k<3;k++){const r=new THREE.Mesh(new THREE.CylinderGeometry(0.001,0.16,0.86,3),mat(0x8a8f99));r.rotation.z=Math.PI/2;r.rotation.x=Math.PI;r.position.set(0,h+0.07,-0.22+k*0.23);r.castShadow=true;g.add(r)}
  const ch=cyl(0.07,0.09,0.6+0.15*l,0xa04a3a,10,0.3,h,0.22);g.add(ch);g.add(box(0.2,0.24,0.02,0x55595f,-0.2,0,0.355));g.userData.smoke=new THREE.Vector3(0.3,h+0.6+0.15*l,0.22);return g}
 if(t==='tower'){const h=1.1+0.6*(l-1);const tex=windowsTex().clone();tex.needsUpdate=true;tex.repeat.set(1,Math.round(h*2.5));
  const m=new THREE.Mesh(new THREE.BoxGeometry(0.62,h,0.62),[0,1,2,3,4,5].map(i=>i==2||i==3?mat(0x7d8794):new THREE.MeshLambertMaterial({map:tex})));m.position.y=h/2;m.castShadow=m.receiveShadow=true;g.add(m);
  g.add(box(0.66,0.06,0.66,0x5b6475,0,h,0));g.add(cyl(0.015,0.015,0.35,0xdddddd,4,0.15,h,0.15));g.add(box(0.2,0.12,0.2,0xc9ccd2,-0.1,h+0.06,-0.1));return g}
 if(t==='school'){const h=0.5+0.15*(l-1);g.add(box(0.9,h,0.6,0xf0d9a0));g.add(roof(0.98,0.3,0.68,0xc0392b,h));g.add(box(0.24,0.36,0.24,0xf0d9a0,0,h,0.18));
  g.add(cyl(0.07,0.07,0.02,0xffffff,12,0,h+0.22,0.31));g.children.at(-1).rotation.x=Math.PI/2;g.add(cyl(0.012,0.012,0.6,0xcccccc,4,0.4,0,0.32));g.add(box(0.16,0.1,0.01,0x2f6fe0,0.48,0.5,0.32));
  for(let k=0;k<4;k++)g.add(box(0.12,0.12,0.02,0x9fe0ff,-0.33+k*0.22,0.18,0.305));return g}
 if(t==='tv'){g.add(box(0.8,0.1,0.8,0xc9ccd2));const h=2.4+0.4*(l-1);g.add(cyl(0.05,0.2,h,0xe8eaee,8));g.add(cyl(0.22,0.22,0.16,0xe0443a,10,0,h*0.62,0));g.add(cyl(0.16,0.16,0.12,0xffffff,10,0,h*0.8,0));
  g.add(cyl(0.01,0.03,0.5,0xe0443a,6,0,h,0));const lamp=new THREE.Mesh(new THREE.SphereGeometry(0.05,8,6),new THREE.MeshBasicMaterial({color:0xff4040}));lamp.position.y=h+0.52;g.add(lamp);g.userData.lamp=lamp;return g}
 return g}
// ---------- state & objects ----------
const objs=[];const treeObjs=[];for(let i=0;i<N;i++){objs.push(Array(N).fill(null));treeObjs.push(Array(N).fill(null))}
const spinners=new Set(),smokers=new Set(),waters=new Set(),lamps=new Set();
function roadAt(i,j){return i>=0&&j>=0&&i<N&&j<N&&S.grid[i][j]&&S.grid[i][j].t==='road'}
function roadMesh(i,j){const g=new THREE.Group();g.add(box(1,0.04,1,0x55595f));const n=[roadAt(i,j-1),roadAt(i+1,j),roadAt(i,j+1),roadAt(i-1,j)];
 const dash=(x,z,w,d)=>g.add(box(w,0.012,d,0xf4f4f4,x,0.04,z));
 const v=n[0]||n[2],h=n[1]||n[3];
 if(v&&!h){dash(0,-0.25,0.05,0.2);dash(0,0.25,0.05,0.2)}else if(h&&!v){dash(-0.25,0,0.2,0.05);dash(0.25,0,0.2,0.05)}else if(!v&&!h){dash(0,0,0.2,0.05)}
 else{g.add(box(0.98,0.006,0.98,0x4d5157,0,0.04,0))}
 g.add(box(1,0.02,0.06,0x9aa0a8,0,0.0,n[0]?-9:-0.47));g.add(box(1,0.02,0.06,0x9aa0a8,0,0,n[2]?9:0.47));g.add(box(0.06,0.02,1,0x9aa0a8,n[3]?-9:-0.47,0,0));g.add(box(0.06,0.02,1,0x9aa0a8,n[1]?9:0.47,0,0));
 g.children.forEach(c=>{if(Math.abs(c.position.x)>5||Math.abs(c.position.z)>5)c.visible=false});return g}
function place3D(i,j){const old=objs[i][j];if(old){scene.remove(old);spinners.delete(old);smokers.delete(old);waters.delete(old);lamps.delete(old)}objs[i][j]=null;
 const g=S.grid[i][j];if(!g)return;let m;if(g.t==='road')m=roadMesh(i,j);else{m=model(g.t,g.l,g.s);if(!(i+j)%2);}
 const p=tpos(i,j);m.position.copy(p);if(g.t!=='road'){m.rotation.y=faceRoad(i,j)}
 if(m.userData.spin)spinners.add(m);if(m.userData.smoke)smokers.add(m);if(m.userData.water)waters.add(m);if(m.userData.lamp)lamps.add(m);
 scene.add(m);objs[i][j]=m}
function faceRoad(i,j){if(roadAt(i,j+1))return 0;if(roadAt(i+1,j))return Math.PI/2;if(roadAt(i,j-1))return Math.PI;if(roadAt(i-1,j))return -Math.PI/2;return 0}
function refreshAround(i,j){for(const [a,b] of [[i,j],[i+1,j],[i-1,j],[i,j+1],[i,j-1]])if(a>=0&&b>=0&&a<N&&b<N&&S.grid[a][b])place3D(a,b)}
function hasRoad(i,j){return roadAt(i+1,j)||roadAt(i-1,j)||roadAt(i,j+1)||roadAt(i,j-1)}
function setTree(i,j,on){if(treeObjs[i][j]){scene.remove(treeObjs[i][j]);treeObjs[i][j]=null}if(on){const p=tpos(i,j);const g=new THREE.Group();g.add(tree(-0.18,-0.1,0.9));if((i*7+j)%3)g.add(tree(0.2,0.18,0.7));g.position.copy(p);scene.add(g);treeObjs[i][j]=g}}
// ---------- cars ----------
const cars=[];const CARC=[0xe0443a,0x2f8fe0,0xffc531,0xffffff,0x2fbf6b,0x9b59b6];
function mkCar(){const g=new THREE.Group();const c=CARC[Math.floor(Math.random()*CARC.length)];g.add(box(0.16,0.07,0.28,c,0,0.03,0));g.add(box(0.13,0.06,0.14,0xcfe9ff,0,0.1,-0.02));scene.add(g);return {g,a:null,b:null,t:0,sp:0.6+Math.random()*0.5}}
function roadList(){const r=[];for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(roadAt(i,j))r.push([i,j]);return r}
function updCars(dt){const rl=roadList();const want=Math.min(14,Math.floor(rl.length/3));
 while(cars.length<want){const c=mkCar();const s=rl[Math.floor(Math.random()*rl.length)];c.a=s;c.b=s;c.t=1;cars.push(c)}
 while(cars.length>want){const c=cars.pop();scene.remove(c.g)}
 for(const c of cars){if(!roadAt(...c.a)){const s=rl[Math.floor(Math.random()*rl.length)];if(!s)continue;c.a=c.b=s;c.t=1}
  c.t+=dt*c.sp;if(c.t>=1){c.t=0;const [i,j]=c.b;const nb=[[i+1,j],[i-1,j],[i,j+1],[i,j-1]].filter(p=>roadAt(...p));let nx=nb.filter(p=>!(p[0]===c.a[0]&&p[1]===c.a[1]));if(!nx.length)nx=nb;
   c.a=c.b;c.b=nx.length?nx[Math.floor(Math.random()*nx.length)]:c.b}
  const pa=tpos(...c.a),pb=tpos(...c.b);const dx=pb.x-pa.x,dz=pb.z-pa.z;const p=pa.lerp(pb,c.t);
  const len=Math.hypot(dx,dz)||1;p.x+=-dz/len*0.18;p.z+=dx/len*0.18;c.g.position.set(p.x,0.04,p.z);if(len>0.01)c.g.rotation.y=Math.atan2(dx,dz)}}
// ---------- smoke ----------
const smoke=[];const smokeGeo=new THREE.SphereGeometry(0.08,6,5);const smokeMat=new THREE.MeshLambertMaterial({color:0xdddddd,transparent:true,opacity:.7});
function updSmoke(dt){for(const f of smokers){if(Math.random()<dt*3){const m=new THREE.Mesh(smokeGeo,smokeMat.clone());const p=f.userData.smoke.clone().applyEuler(f.rotation).add(f.position);m.position.copy(p);m.userData.l=1;scene.add(m);smoke.push(m)}}
 for(let k=smoke.length-1;k>=0;k--){const m=smoke[k];m.userData.l-=dt*0.5;m.position.y+=dt*0.5;m.position.x+=dt*0.15;m.scale.setScalar(1+(1-m.userData.l)*2);m.material.opacity=0.7*m.userData.l;if(m.userData.l<=0){scene.remove(m);m.material.dispose();smoke.splice(k,1)}}}
// ---------- simulation ----------
function sim(){let cap=0,jobs=0,pw=0,use=0,hap=50;
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){const g=S.grid[i][j];if(!g)continue;const d=DEF[g.t];const act=!d.needRoad||hasRoad(i,j);g.a=act;if(!act)continue;
  cap+=(d.pop||0)*g.l*(g.t==='house'?1:1);jobs+=(d.jobs||0)*g.l;pw+=(d.pwOut||0)*g.l;use+=(d.pw||0)*g.l;hap+=(d.happy||0)*(1+0.5*(g.l-1))}
 const pwOk=use<=pw;if(!pwOk)hap-=20;hap=Math.max(0,Math.min(100,hap));
 D.cap=cap;D.jobs=jobs;D.pw=pw;D.pwUse=use;D.happy=hap;D.pwOk=pwOk;
 const target=cap*(0.4+0.6*hap/100);S.pop=S.pop||0;S.pop+=(target-S.pop)*0.08;if(Math.abs(target-S.pop)<0.5)S.pop=target;D.pop=S.pop;
 const workers=Math.min(S.pop,jobs);let inc=workers*0.45+S.pop*0.08;if(!pwOk)inc*=0.5;inc*=0.8+0.4*hap/100;
 S.inc=inc*(boostOn()?2:1);D.inc=S.inc}
function boostOn(){return Date.now()<S.boostUntil}
let coinT=0;
function tick(){if(paused)return;sim();S.money+=S.inc;S.xp+=S.inc*0.05;checkLevel();checkQuest();ui();
 coinT++;if(coinT%3===0&&S.inc>0){const list=[];for(let i=0;i<N;i++)for(let j=0;j<N;j++){const g=S.grid[i][j];if(g&&g.a&&(DEF[g.t].jobs))list.push([i,j])}
  if(list.length){const [i,j]=list[Math.floor(Math.random()*list.length)];floatText('+'+fmt(S.inc*3),tpos(i,j).add(new THREE.Vector3(0,0.9,0)))}}}
function checkLevel(){while(S.level<XPL.length&&S.xp>=XPL[S.level]){S.level++;const un=ORDER.filter(t=>DEF[t].lvl===S.level).map(t=>L.build[t]);
  const bonus=100*S.level*S.level;S.money+=bonus;YG.sfx(523,0.15,'triangle',0.15);setTimeout(()=>YG.sfx(784,0.25,'triangle',0.15),150);
  modal(L.lvlup+' '+L.lvl+' '+S.level,(un.length?L.unlock+un.join(', ')+'<br>':'')+'+'+fmt(bonus),[{t:L.ok,c:'',f:()=>{closeModal();YG.fullscreen()}}]);buildCards()}}
function checkQuest(){const q=QUESTS[S.quest];const el=$('quest');if(!q){el.innerHTML='<b>'+L.done+'</b>';return}
 const v=Math.min(q.n,Math.floor(q.f()));const done=v>=q.n;
 el.innerHTML='<b>'+L.quest+': '+L.q[S.quest]+'</b>'+fmt(v)+' / '+fmt(q.n)+' · +'+fmt(q.r)+'<div class="qb"><i style="width:'+(100*v/q.n)+'%"></i></div>'+(done?'<button id="qc">'+L.claim+'</button>':'');
 if(done)$('qc').onclick=()=>{S.money+=q.r;S.xp+=q.r*0.3;S.quest++;YG.sfx(660,0.2,'triangle',0.15,990);save();checkQuest();ui()}}
// ---------- UI ----------
function ui(){$('r-money').querySelector('span').textContent=fmt(S.money);$('r-money').querySelector('small').textContent='+'+(S.inc<10?S.inc.toFixed(1):fmt(S.inc))+L.money;
 $('r-pop').querySelector('span').textContent=fmt(D.pop)+'/'+fmt(D.cap);$('r-happy').querySelector('span').textContent=Math.round(D.happy)+'%';
 const pe=$('r-pow');pe.querySelector('span').textContent=D.pwUse+'/'+D.pw;pe.style.background=D.pwOk?'':'#ffd6d2';
 const lv=$('lvl');lv.querySelector('b').textContent=L.lvl+' '+S.level;const a=XPL[S.level-1]||0,b=XPL[S.level]||a+1;lv.querySelector('i').style.width=Math.min(100,100*(S.xp-a)/(b-a))+'%';
 const bb=$('boost');if(boostOn()){bb.className='sbtn on';bb.querySelector('span').textContent=L.boostOn+Math.ceil((S.boostUntil-Date.now())/1000)+'s'}else{bb.className='sbtn ad';bb.querySelector('span').textContent=L.boost}
 document.querySelectorAll('.card').forEach(c=>{const t=c.dataset.t;c.classList.toggle('poor',S.money<DEF[t].cost)})}
const thumbs={};
function makeThumbs(){const r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(136,124);r.outputColorSpace=THREE.SRGBColorSpace;
 const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xffffff,0x88aa66,1.3));const dl=new THREE.DirectionalLight(0xffffff,1.6);dl.position.set(3,5,4);sc.add(dl);
 for(const t of ORDER){const m=t==='road'?(()=>{const g=new THREE.Group();g.add(box(1,0.05,1,0x55595f));g.add(box(0.06,0.012,0.3,0xffffff,0,0.05,-0.25));g.add(box(0.06,0.012,0.3,0xffffff,0,0.05,0.25));return g})():model(t,t==='tower'||t==='tv'?1:2,3);
  sc.add(m);const bb=new THREE.Box3().setFromObject(m);const sz=bb.getSize(new THREE.Vector3());const ctr=bb.getCenter(new THREE.Vector3());const s=Math.max(sz.x,sz.y*1.1,sz.z);
  const cam=new THREE.PerspectiveCamera(30,136/124,0.01,50);cam.position.set(ctr.x+s*1.6,ctr.y+s*1.3,ctr.z+s*2.0);cam.lookAt(ctr);r.render(sc,cam);thumbs[t]=r.domElement.toDataURL();sc.remove(m)}
 r.dispose()}
let mode=null;
function buildCards(){const el=$('build');el.innerHTML='';for(const t of ORDER){const d=DEF[t];const lock=S.level<d.lvl;const c=document.createElement('div');c.className='card'+(lock?' lock':'')+(mode===t?' sel':'');c.dataset.t=t;
  c.innerHTML='<img src="'+thumbs[t]+'"><div class="n">'+L.build[t]+'</div><div class="c">'+(lock?L.lvl+' '+d.lvl:fmt(d.cost))+'</div>';
  c.onclick=()=>{if(lock){toast(L.lvl+' '+d.lvl);return}YG.sfx(440,0.06,'triangle',0.1);setMode(mode===t?null:t)};el.appendChild(c)}}
function setMode(t){mode=t;closePanel();$('cancel').style.display=t?'block':'none';$('cancel').textContent=L.cancel;const h=$('hint');h.style.display=t?'block':'none';h.textContent=t==='road'?L.hintRoad:L.hintBuild;
 document.querySelectorAll('.card').forEach(c=>c.classList.toggle('sel',c.dataset.t===t));if(!t)sel.visible=false}
$('cancel').onclick=()=>setMode(null);
function toast(s){const t=$('toast');t.innerHTML=s;t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',1400)}
function modal(title,body,btns){$('dim').style.display='block';const m=$('modal');m.style.display='block';m.innerHTML='<h3>'+title+'</h3><p>'+body+'</p><div class="row"></div>';
 const row=m.querySelector('.row');btns.forEach(b=>{const e=document.createElement('button');e.className='btn '+(b.c||'');e.textContent=b.t;e.onclick=b.f;row.appendChild(e)})}
function closeModal(){$('dim').style.display='none';$('modal').style.display='none'}
function closePanel(){$('panel').style.display='none';sel.visible=false;panelAt=null}
let panelAt=null;
function openPanel(i,j){const g=S.grid[i][j];if(!g)return;panelAt=[i,j];const d=DEF[g.t];const p=$('panel');p.style.display='block';sel.visible=true;sel.position.set(tpos(i,j).x,0.06,tpos(i,j).z);
 const lines=[];if(d.pop)lines.push(L.st.pop+': '+d.pop*g.l);if(d.jobs)lines.push(L.st.jobs+': '+d.jobs*g.l);if(d.pwOut)lines.push(L.st.power+': +'+d.pwOut*g.l);if(d.pw)lines.push(L.st.power+': -'+d.pw*g.l);if(d.happy)lines.push(L.st.happy+': '+(d.happy>0?'+':'')+Math.round(d.happy*(1+0.5*(g.l-1))));
 const warn=d.needRoad&&!hasRoad(i,j)?'<div style="color:#e0443a;font-weight:700">'+L.noRoad+'</div>':'';
 const up=g.l<3&&!d.road?Math.round(d.cost*1.5*g.l):0;
 p.innerHTML='<h3>'+L.build[g.t]+(d.road?'':' · '+L.lvl+' '+g.l)+'</h3><div class="st">'+lines.join('<br>')+warn+'</div><div class="row"></div>';
 const row=p.querySelector('.row');const add=(t,c,f,dis)=>{const e=document.createElement('button');e.className='btn '+c;e.textContent=t;e.disabled=!!dis;e.onclick=f;row.appendChild(e)};
 if(!d.road)add(g.l<3?L.upgrade+' '+fmt(up):L.max,'b',()=>{if(S.money<up){toast(L.noMoney);return}S.money-=up;g.l++;S.xp+=up/8;place3D(i,j);burst(i,j);YG.sfx(660,0.15,'triangle',0.15,880);save();sim();ui();openPanel(i,j)},g.l>=3);
 add(L.sell,'r',()=>{S.money+=Math.round(d.cost*0.5*g.l);S.grid[i][j]=null;place3D(i,j);refreshAround(i,j);YG.sfx(200,0.15,'sawtooth',0.08,120);closePanel();save();sim();ui()});
 add(L.close,'g',closePanel)}
function floatText(s,v){const p=v.clone().project(camera);if(p.z>1)return;const e=document.createElement('div');e.className='fl';e.textContent=s;e.style.left=((p.x+1)/2*innerWidth-20)+'px';e.style.top=((1-p.y)/2*innerHeight-10)+'px';
 document.body.appendChild(e);requestAnimationFrame(()=>{e.style.transform='translateY(-40px)';e.style.opacity='0'});setTimeout(()=>e.remove(),1300)}
const bursts=[];
function burst(i,j){const p=tpos(i,j);for(let k=0;k<14;k++){const m=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.06,0.06),mat([0xffc531,0xffffff,0x7ccf5a][k%3]));m.position.set(p.x,0.3,p.z);
  m.userData.v=new THREE.Vector3((Math.random()-.5)*2.5,2+Math.random()*2,(Math.random()-.5)*2.5);m.userData.l=1;scene.add(m);bursts.push(m)}}
function updBursts(dt){for(let k=bursts.length-1;k>=0;k--){const m=bursts[k];m.userData.v.y-=6*dt;m.position.addScaledVector(m.userData.v,dt);m.userData.l-=dt*1.4;m.rotation.x+=dt*5;if(m.userData.l<=0||m.position.y<0){scene.remove(m);bursts.splice(k,1)}}}
// ---------- building ----------
function tryBuild(i,j,quiet){const t=mode;if(!t||i<0||j<0||i>=N||j>=N)return false;if(S.grid[i][j]){if(!quiet&&t!=='road')openPanel(i,j);return false}
 const d=DEF[t];const tc=S.trees[i][j]?5:0;if(S.money<d.cost+tc){if(!quiet)toast(L.noMoney);return false}
 S.money-=d.cost+tc;if(tc){S.trees[i][j]=0;setTree(i,j,false)}S.grid[i][j]={t,l:1,s:Math.floor(Math.random()*1000)};S.xp+=d.cost/8;
 if(t==='road')refreshAround(i,j);else{place3D(i,j);refreshAround(i,j);burst(i,j)}
 YG.sfx(t==='road'?380:520,0.08,'square',0.06);sim();ui();save();
 if(t!=='road'&&d.needRoad&&!hasRoad(i,j))toast(L.noRoad);return true}
// ---------- camera & input ----------
const cam={tx:0,tz:0,d:(innerWidth<innerHeight?24:16),az:Math.PI/4,azT:Math.PI/4,el:0.95};
function placeCam(){cam.az+=(cam.azT-cam.az)*0.15;const x=cam.tx+Math.sin(cam.az)*Math.cos(cam.el)*cam.d,y=Math.sin(cam.el)*cam.d,z=cam.tz+Math.cos(cam.az)*Math.cos(cam.el)*cam.d;camera.position.set(x,y,z);camera.lookAt(cam.tx,0,cam.tz)}
$('rot').onclick=()=>{cam.azT+=Math.PI/2;YG.sfx(330,0.05,'sine',0.08)};
const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),v2=new THREE.Vector2();
function groundAt(x,y){v2.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);ray.setFromCamera(v2,camera);const p=new THREE.Vector3();return ray.ray.intersectPlane(plane,p)?p:null}
function tileAt(x,y){const p=groundAt(x,y);if(!p)return null;return [Math.floor(p.x+N/2),Math.floor(p.z+N/2)]}
const ptrs=new Map();let moved=false,startX=0,startY=0,pinch0=0,d0=0,lastRoad=null,panOnly=false;
const cv=renderer.domElement;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(ptrs.size===1){moved=false;startX=e.clientX;startY=e.clientY;lastRoad=null;panOnly=e.pointerType==='mouse'&&e.button!==0;if(mode==='road'&&!panOnly){const t=tileAt(e.clientX,e.clientY);if(t){tryBuild(...t,true);lastRoad=t}}}
 if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);d0=cam.d}});
cv.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;const px=p.x,py=p.y;p.x=e.clientX;p.y=e.clientY;
 if(ptrs.size===2){const [a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);cam.d=Math.max(6,Math.min(32,d0*pinch0/Math.max(20,d)));moved=true;return}
 if(Math.hypot(e.clientX-startX,e.clientY-startY)>8)moved=true;
 if(mode==='road'&&!panOnly){const t=tileAt(e.clientX,e.clientY);if(t&&(!lastRoad||t[0]!==lastRoad[0]||t[1]!==lastRoad[1])){tryBuild(...t,true);lastRoad=t}return}
 if(moved){const g1=groundAt(px,py),g2=groundAt(e.clientX,e.clientY);if(g1&&g2){cam.tx=Math.max(-N/2,Math.min(N/2,cam.tx+g1.x-g2.x));cam.tz=Math.max(-N/2,Math.min(N/2,cam.tz+g1.z-g2.z));placeCam()}}});
const up=e=>{const was=ptrs.size;ptrs.delete(e.pointerId);if(panOnly){panOnly=false;return}if(was===1&&!moved&&mode!=='road'){const t=tileAt(e.clientX,e.clientY);if(!t)return;const [i,j]=t;if(i<0||j<0||i>=N||j>=N)return;
  if(mode)tryBuild(i,j);else if(S.grid[i][j]){YG.sfx(500,0.05,'sine',0.08);openPanel(i,j)}else closePanel()}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>ptrs.delete(e.pointerId));
cv.addEventListener('wheel',e=>{cam.d=Math.max(6,Math.min(32,cam.d*(e.deltaY>0?1.1:0.9)))},{passive:true});
$('boost').onclick=()=>{if(boostOn())return;paused=true;YG.rewarded(()=>{S.boostUntil=Date.now()+180000;toast(L.boostOn+'3:00');save()},()=>{paused=false;ui()})};
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});

const keys=new Set();
addEventListener('keydown',e=>{const k=e.code;keys.add(k);if(k==='KeyQ')cam.azT-=Math.PI/2;if(k==='KeyE')cam.azT+=Math.PI/2;if(k==='Escape'){setMode(null);closePanel()}
 if(k==='Equal'||k==='NumpadAdd')cam.d=Math.max(6,cam.d*0.9);if(k==='Minus'||k==='NumpadSubtract')cam.d=Math.min(32,cam.d*1.1);
 const n=parseInt(e.key);if(n>=1&&n<=ORDER.length){const t=ORDER[n-1];if(S.level>=DEF[t].lvl)setMode(mode===t?null:t)}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
function keyPan(dt){let f=0,r=0;if(keys.has('KeyW')||keys.has('ArrowUp'))f+=1;if(keys.has('KeyS')||keys.has('ArrowDown'))f-=1;if(keys.has('KeyD')||keys.has('ArrowRight'))r+=1;if(keys.has('KeyA')||keys.has('ArrowLeft'))r-=1;
 if(!f&&!r)return;const sp=cam.d*0.6*dt;const fx=-Math.sin(cam.az),fz=-Math.cos(cam.az);cam.tx=Math.max(-N/2,Math.min(N/2,cam.tx+(fx*f-fz*r)*sp));cam.tz=Math.max(-N/2,Math.min(N/2,cam.tz+(fz*f+fx*r)*sp))}
// ---------- save/load ----------
function save(){S.last=Date.now();YG.set('city',S)}
function load(){const s=YG.get('city',null);if(s&&s.grid&&s.grid.length===N){S=Object.assign(S,s)}else{
  S.grid=[];S.trees=[];for(let i=0;i<N;i++){S.grid.push(Array(N).fill(null));S.trees.push(Array(N).fill(0))}
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const edge=Math.min(i,j,N-1-i,N-1-j);if(Math.random()<(edge<2?0.45:0.08))S.trees[i][j]=1}
  const m=Math.floor(N/2);for(let i=3;i<N-3;i++){S.grid[i][m]={t:'road',l:1,s:0};S.trees[i][m]=0}
  for(const [i,j] of [[5,m-1],[7,m+1]]){S.grid[i][j]={t:'house',l:1,s:i*13+j};S.trees[i][j]=0}}
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){if(S.trees[i][j]&&!S.grid[i][j])setTree(i,j,true);if(S.grid[i][j])place3D(i,j)}}
let paused=false;
YG.on('pause',()=>{paused=true});YG.on('resume',()=>{if(!YG.adOpen)paused=false});
// ---------- loop ----------
const clock=new THREE.Clock();let acc=0;
function loop(){requestAnimationFrame(loop);const dt=Math.min(0.05,clock.getDelta());keyPan(dt);placeCam();
 if(!paused){acc+=dt;if(acc>=1){acc-=1;tick()}
  for(const s of spinners)s.userData.spin.rotation.z+=dt*(2+(S.grid?0:0));updSmoke(dt);updCars(dt);updBursts(dt);
  const t=performance.now()/1000;for(const w of waters)w.userData.water.scale.setScalar(1+0.06*Math.sin(t*3));for(const l of lamps)l.userData.lamp.visible=Math.sin(t*4)>0;
  if(mode&&mode!=='road'&&ptrs.size===0){}}
 renderer.render(scene,camera)}
setInterval(()=>{if(!paused)save()},5000);
YG.init().then(()=>{L=['ru','be','kk','uk','uz'].includes(YG.lang)?T.ru:T.en;document.title=L===T.ru?'Город Мечты':'Dream City';
 load();makeThumbs();buildCards();sim();
 const away=Math.min(7200,(Date.now()-(S.last||Date.now()))/1000);const earned=Math.floor(away*S.inc*0.5);
 ui();checkQuest();$('ld').remove();loop();YG.ready();YG.gameplay(true);
 if(earned>20){modal(L.away,'<div class="big">+'+fmt(earned)+'</div>',[{t:L.take,c:'',f:()=>{S.money+=earned;closeModal();ui();save()}},{t:L.take2,c:'ad',f:()=>{closeModal();YG.rewarded(()=>{S.money+=earned*2;ui();save()},()=>{});}}])}
 window.__city={S,D,setMode,tryBuild,openPanel,cam};
});
