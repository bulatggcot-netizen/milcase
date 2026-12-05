// ===== Мегаполис: ядро =====
import * as THREE from './three.module.min.js';
import {N,STYLES,STYLE_KEYS,ZONES,ZNAMES,ZCAP,SERV,CATS,ROADS,LAWS,person,rng,MONTHS} from './data.js';
import {MAT,B,zoneModel,servModel,rotor,roadModel,ruinModel} from './models.js';
const N2=N*N;const idx=(i,j)=>i+j*N;const inb=(i,j)=>i>=0&&j>=0&&i<N&&j<N;
const $=id=>document.getElementById(id);
const fmt=n=>{const a=Math.abs(n);const s=n<0?'-':'';if(a>=1e9)return s+(a/1e9).toFixed(2)+' млрд';if(a>=1e6)return s+(a/1e6).toFixed(2)+' млн';if(a>=1e4)return s+(a/1e3).toFixed(1)+' тыс';return s+Math.round(a)};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
// ---------- рендер ----------
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,0.1,400);
scene.fog=new THREE.Fog(0x9fd6ff,40,140);scene.background=new THREE.Color(0x9fd6ff);
const hemi=new THREE.HemisphereLight(0xdff4ff,0x5b6e45,1.0);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1d6,2.2);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-0.0006;sun.shadow.normalBias=0.02;
Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:120});scene.add(sun);scene.add(sun.target);
const tpos=(i,j)=>new THREE.Vector3(i-N/2+0.5,0,j-N/2+0.5);
// ---------- состояние ----------
let G=null;// игра
const bld=new Map();let nextId=1;
function newGame(seed){G={seed,money:60000,minutes:6*60,day:1,speed:1,tax:{R:9,C:9,O:9,I:9},bud:{pow:100,wat:100,util:100,safe:100,edu:100,tr:100,fun:100,adm:100},fare:2,laws:{},
 approval:60,happy:55,priceIndex:1,infl:3,hist:{pop:[],money:[],appr:[],unemp:[]},news:[],log:[],nextElection:24*4,electionCount:0,
 ter:new Uint8Array(N2),hh:new Float32Array(N2),ore:new Uint8Array(N2),tree:new Uint8Array(N2),road:new Uint8Array(N2),zone:new Uint8Array(N2),style:new Uint8Array(N2),
 stats:{pop:0,jobs:0,workers:0,unemp:0,tourists:0,income:0,expense:0,dayNet:0,goods:0,exportV:0,importV:0,traffic:0,crimes:0,fires:0,acc:0},weather:'clear',wT:0};
 genTerrain(seed)}
const bAt=new Int32Array(N2).fill(0);// id здания в клетке
// ---------- генерация рельефа ----------
function noise2(seed){const r=rng(seed);const P=[];for(let k=0;k<6;k++)P.push([r()*N,r()*N,6+r()*10,0.6+r()*0.8]);return (x,y)=>{let v=0;for(const [a,b,s,h] of P){const d=Math.hypot(x-a,y-b)/s;v+=h*Math.exp(-d*d)}return v}}
function genTerrain(seed){const r=rng(seed);const hn=noise2(seed+5);const fn=noise2(seed+9);const mid=N>>1;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=idx(i,j);
  const rc=N*0.66+Math.sin(i*0.13+seed)*4.5+Math.sin(i*0.05)*3;const lake=Math.hypot(i-N*0.22,j-N*0.25)<5.2;
  if(Math.abs(j-rc)<1.6||lake){G.ter[k]=1;continue}
  const h=hn(i,j);if(h>0.85&&Math.abs(j-mid)>3&&!(i<14&&Math.abs(j-mid)<5)){G.ter[k]=2;G.hh[k]=Math.min(3.2,(h-0.85)*3.2+0.4);G.tree[k]=r()<0.75?1:0;continue}
  if(fn(i,j)>0.9&&r()<0.75&&Math.abs(j-mid)>1)G.tree[k]=1;else if(r()<0.04&&Math.abs(j-mid)>1)G.tree[k]=1}
 for(let n=0;n<5;n++){const i=4+Math.floor(r()*(N-8)),j=4+Math.floor(r()*(N-8));for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(inb(i+a,j+b)&&G.ter[idx(i+a,j+b)]===0&&r()<0.8)G.ore[idx(i+a,j+b)]=1}
 for(let i=0;i<16;i++){const k=idx(i,mid);G.road[k]=3;G.tree[k]=0;G.ter[k]=G.ter[k]===2?0:G.ter[k]}}
// ---------- ландшафт ----------
let terrainMesh=null,waterMesh=null;const SEASON_GRASS=[[0x7fc35a,0x6cae4a],[0x72b84c,0x5ea33e],[0xb9a64a,0x9a8a3e],[0xe8eef2,0xd5dde3]];
function season(){const m=Math.floor((G.day-1)/4)%12;return m<2||m===11?3:m<5?0:m<8?1:2}
function monthIdx(){return Math.floor((G.day-1)/4)%12}
function buildTerrain(){if(terrainMesh){scene.remove(terrainMesh);terrainMesh.geometry.dispose()}
 const geo=new THREE.PlaneGeometry(N+16,N+16,N+16,N+16);geo.rotateX(-Math.PI/2);const p=geo.attributes.position;const col=new Float32Array(p.count*3);const c=new THREE.Color();const s=season();
 for(let k=0;k<p.count;k++){const x=p.getX(k),z=p.getZ(k);const vi=Math.round(x+N/2),vj=Math.round(z+N/2);let land=false,water=0,hill=0,hmin=9,tot=0;
  for(const [a,b] of [[vi-1,vj-1],[vi,vj-1],[vi-1,vj],[vi,vj]]){tot++;if(!inb(a,b)){land=true;continue}const t=G.ter[idx(a,b)];if(t===0)land=true;if(t===1)water++;if(t===2){hill++;hmin=Math.min(hmin,G.hh[idx(a,b)])}}
  let y=0;if(water===4)y=-0.55;else if(hill===4)y=hmin;const out=vi<=0||vj<=0||vi>=N||vj>=N;if(out){const d=Math.max(-vi,-vj,vi-N,vj-N,0);y=-Math.min(1.2,d*0.25)}
  p.setY(k,y);
  if(water===4)c.set(0x5a7a5a);else if(water>0)c.set(0xd8c890);else if(y>1.6)c.set(s===3?0xffffff:0x8a8a7a);else c.set(SEASON_GRASS[s][(vi+vj)&1?0:1]);
  if(y>0.3&&y<=1.6)c.lerp(new THREE.Color(s===3?0xf2f4f6:0x5a8a3a),0.5);col[k*3]=c.r;col[k*3+1]=c.g;col[k*3+2]=c.b}
 geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.computeVertexNormals();
 terrainMesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));terrainMesh.receiveShadow=true;scene.add(terrainMesh);
 if(!waterMesh){waterMesh=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.MeshPhongMaterial({color:0x3f8fc8,transparent:true,opacity:0.86,shininess:120,specular:0xbfe4ff}));waterMesh.rotation.x=-Math.PI/2;waterMesh.position.y=-0.18;scene.add(waterMesh)}
 waterMesh.material.color.set(s===3?0xb8d4e6:0x3f8fc8)}
// деревья (инстансинг)
const TREE_MAX=N2;const trunkI=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035,0.05,0.22,5).translate(0,0.11,0),new THREE.MeshLambertMaterial({color:0x6b4a2a}),TREE_MAX);
const crownI=new THREE.InstancedMesh(new THREE.ConeGeometry(0.2,0.5,7).translate(0,0.42,0),new THREE.MeshLambertMaterial({color:0xffffff}),TREE_MAX);
trunkI.castShadow=crownI.castShadow=true;crownI.receiveShadow=true;scene.add(trunkI,crownI);
const TREEC=[[0x4caf50,0x3f9a3a,0x2f7a3a],[0x3f9a3a,0x2f8a32,0x52b545],[0xd9a03a,0xc0652a,0x9a8a3a],[0x2f5a3a,0xe8eef2,0x3a5a4a]];
function buildTrees(){let n=0;const m=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color();const s=season();
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=idx(i,j);if(!G.tree[k])continue;const base=G.ter[k]===2?G.hh[k]:0;const r=rng(k*31+7);const cnt=1+Math.floor(r()*3);
  for(let t=0;t<cnt&&n<TREE_MAX;t++){const p=tpos(i,j);const sc=0.7+r()*0.6;m.compose(new THREE.Vector3(p.x+(r()-0.5)*0.7,base,p.z+(r()-0.5)*0.7),q.setFromAxisAngle(new THREE.Vector3(0,1,0),r()*6),new THREE.Vector3(sc,sc,sc));
   trunkI.setMatrixAt(n,m);crownI.setMatrixAt(n,m);c.set(TREEC[s][Math.floor(r()*3)]);crownI.setColorAt(n,c);n++}}
 trunkI.count=crownI.count=n;trunkI.instanceMatrix.needsUpdate=crownI.instanceMatrix.needsUpdate=true;if(crownI.instanceColor)crownI.instanceColor.needsUpdate=true}
// руда
const oreGroup=new THREE.Group();scene.add(oreGroup);
function buildOre(){oreGroup.clear();const b=new B();for(let k=0;k<N2;k++)if(G.ore[k]&&!bAt[k]&&!G.road[k]){const i=k%N,j=(k/N)|0;const p=tpos(i,j);const r=rng(k);for(let t=0;t<3;t++)b.put('body',new THREE.DodecahedronGeometry(0.08+r()*0.06),0x6a6f78,p.x+(r()-0.5)*0.6,0.05,p.z+(r()-0.5)*0.6);b.put('body',new THREE.OctahedronGeometry(0.05),0xffc531,p.x,0.08,p.z)}
 if(b.L.body.length)oreGroup.add(b.build())}
// ---------- дороги ----------
const roadObj=new Array(N2).fill(null);const closed=new Uint8Array(N2);const blocked=new Uint8Array(N2);
function rn(i,j){return [inb(i,j-1)&&G.road[idx(i,j-1)]>0,inb(i+1,j)&&G.road[idx(i+1,j)]>0,inb(i,j+1)&&G.road[idx(i,j+1)]>0,inb(i-1,j)&&G.road[idx(i-1,j)]>0]}
function deg(i,j){return rn(i,j).filter(Boolean).length}
function drawRoad(i,j){const k=idx(i,j);if(roadObj[k]){scene.remove(roadObj[k]);roadObj[k].traverse(o=>o.geometry&&o.geometry.dispose())}roadObj[k]=null;if(!G.road[k])return;
 const m=roadModel(G.road[k],rn(i,j),G.ter[k]===1,(i+j)%2===0,closed[k]);const p=tpos(i,j);m.position.copy(p);m.children.forEach(c=>{c.position.copy(p);c.updateMatrix()});m.position.set(0,0,0);scene.add(m);roadObj[k]=m;m.userData.road=k}
function redrawAround(i,j){for(const [a,b] of [[i,j],[i+1,j],[i-1,j],[i,j+1],[i,j-1]])if(inb(a,b)){drawRoad(a,b);const id=bAt[idx(a,b)];if(id&&bld.get(id)&&bld.get(id).kind==='zone')orient(bld.get(id))}}
// компоненты дорожной сети
const comp=new Int32Array(N2);let compCount=0;
function computeComps(){comp.fill(-1);compCount=0;for(let k=0;k<N2;k++){if(!G.road[k]||comp[k]>=0)continue;const st=[k];comp[k]=compCount;
  while(st.length){const c=st.pop();const i=c%N,j=(c/N)|0;for(const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){if(!inb(a,b))continue;const q=idx(a,b);if(G.road[q]&&comp[q]<0){comp[q]=compCount;st.push(q)}}}compCount++}}
function outsideComp(){const s=new Set();for(let j=0;j<N;j++)for(const i of [0,N-1])if(G.road[idx(i,j)])s.add(comp[idx(i,j)]);for(let i=0;i<N;i++)for(const j of [0,N-1])if(G.road[idx(i,j)])s.add(comp[idx(i,j)]);return s}
// ---------- здания ----------
function footprint(b){const r=[];for(let a=0;a<b.w;a++)for(let c=0;c<b.h;c++)r.push(idx(b.i+a,b.j+c));return r}
function perimeterRoad(b){const res=[];for(let a=-1;a<=b.w;a++)for(let c=-1;c<=b.h;c++){if((a===-1||a===b.w)===(c===-1||c===b.h))continue;const i=b.i+a,j=b.j+c;if(inb(i,j)&&G.road[idx(i,j)])res.push(idx(i,j))}return res}
function orient(b){if(!b.obj||b.w!==1||b.h!==1)return;const i=b.i,j=b.j;let ry=0;if(inb(i,j+1)&&G.road[idx(i,j+1)])ry=0;else if(inb(i+1,j)&&G.road[idx(i+1,j)])ry=Math.PI/2;else if(inb(i,j-1)&&G.road[idx(i,j-1)])ry=Math.PI;else if(inb(i-1,j)&&G.road[idx(i-1,j)])ry=-Math.PI/2;
 b.obj.rotation.y=ry;b.obj.updateMatrixWorld(true);b.obj.children.forEach(c=>{c.updateMatrix()})}
const spinners=[];const emitters=[];
const greyMat=new THREE.MeshLambertMaterial({color:0x8a8a8a});
function drawB(b){if(b.obj){scene.remove(b.obj);b.obj.traverse(o=>o.geometry&&o.geometry.dispose())}
 let m;if(b.ruin)m=ruinModel(b.seed);else if(b.kind==='zone')m=zoneModel(b.zone,b.lvl,b.form,STYLE_KEYS[b.st],b.seed).build();else m=servModel(b.type,b.seed).build();
 const g=new THREE.Group();g.add(...m.children);g.position.set(b.i-N/2+b.w/2,0,b.j-N/2+b.h/2);g.children.forEach(c=>{c.matrixAutoUpdate=true});
 if(b.abandoned&&!b.ruin)g.children.forEach(c=>{if(c.userData.layer==='body')c.material=greyMat});
 g.userData.bid=b.id;b.obj=g;scene.add(g);
 const si=spinners.findIndex(s=>s.bid===b.id);if(si>=0)spinners.splice(si,1);for(let k=emitters.length-1;k>=0;k--)if(emitters[k].bid===b.id)emitters.splice(k,1);
 if(!b.ruin&&b.type==='wind'){const ro=rotor();ro.position.set(0,1.3,0.06);g.add(ro);spinners.push({bid:b.id,o:ro})}
 const em=(x,y,z,r=1)=>emitters.push({bid:b.id,x:g.position.x+x,y,z:g.position.z+z,r});
 if(!b.ruin&&!b.abandoned){if(b.type==='coal'){em(-0.2,2.1,0,1.4);em(0.45,1.1,-0.4,1.2);em(0.45,1.1,0.45,1.2)}else if(b.type==='incin')em(0.65,1.85,-0.5);else if(b.type==='heat')em(0.18,1.3,-0.12,0.6);
  else if(b.kind==='zone'&&b.zone==='I'&&b.lvl>=2)em(b.lvl===2?0.25:-0.3,b.lvl===2?1.4:1.6,b.lvl===2?0.2:-0.25,0.8)}
 orient(b)}
function canPlace(i,j,w,h,needWater){if(!inb(i,j)||!inb(i+w-1,j+h-1))return false;let water=false;
 for(let a=0;a<w;a++)for(let c=0;c<h;c++){const k=idx(i+a,j+c);if(G.ter[k]!==0||G.road[k]||bAt[k])return false}
 if(needWater){for(let a=-1;a<=w;a++)for(let c=-1;c<=h;c++){if(inb(i+a,j+c)&&G.ter[idx(i+a,j+c)]===1)water=true}if(!water)return false}return true}
function addB(o){const b=Object.assign({id:nextId++,seed:Math.floor(Math.random()*1e6),w:1,h:1,lvl:1,pop:0,workers:0,abandoned:false,ruin:false,lack:0,loss:0,age:0,fl:{}},o);
 bld.set(b.id,b);for(const k of footprint(b)){bAt[k]=b.id;G.tree[k]=0}drawB(b);dirty=true;return b}
function removeB(b){if(b.obj){scene.remove(b.obj);b.obj.traverse(o=>o.geometry&&o.geometry.dispose())}for(const k of footprint(b))bAt[k]=0;bld.delete(b.id);
 const si=spinners.findIndex(s=>s.bid===b.id);if(si>=0)spinners.splice(si,1);for(let k=emitters.length-1;k>=0;k--)if(emitters[k].bid===b.id)emitters.splice(k,1);dirty=true}
let dirty=true;
// ---------- карты покрытия ----------
const MAPS={crime:new Float32Array(N2),fire:new Float32Array(N2),health:new Float32Array(N2),edu:new Float32Array(N2),transit:new Float32Array(N2),park:new Float32Array(N2),poll:new Float32Array(N2),lv:new Float32Array(N2),noise:new Float32Array(N2),traffic:new Float32Array(N2)};
const UTIL=['pow','wat','sew','trash','heat','gasv','netv'];let compUtil=[];
function eff(cat){return (G.bud[cat]||100)/100*(G.laws.wages&&(cat==='safe'||cat==='edu')?1.25:1)}
function recompute(){computeComps();for(const k of ['crime','fire','health','edu','transit','park','poll','noise'])MAPS[k].fill(0);
 const spread=(map,ci,cj,rad,val)=>{const R=Math.ceil(rad);for(let a=-R;a<=R;a++)for(let c=-R;c<=R;c++){const i=ci+a,j=cj+c;if(!inb(i,j))continue;const d=Math.hypot(a,c);if(d>rad)continue;map[idx(i,j)]+=val*(1-d/(rad+0.5))}};
 for(const b of bld.values()){if(b.ruin||b.abandoned)continue;const ci=b.i+(b.w>>1),cj=b.j+(b.h>>1);
  if(b.kind==='serv'){const d=SERV[b.type];const e=eff(d.cat)*(b.broken?0:1)*(perimeterRoad(b).length?1:0.3);
   if(d.cov)spread(MAPS[d.cov],ci,cj,d.rad,1.4*e);if(d.happy||d.lv)spread(MAPS.park,ci,cj,d.w>1?6:4,(d.lv||d.happy)*0.12*e);if(d.poll)spread(MAPS.poll,ci,cj,6,d.poll*0.18*(G.laws.eco?0.65:1));}
  else if(b.zone==='I')spread(MAPS.poll,ci,cj,4,(0.35+0.3*b.lvl)*(G.laws.eco?0.65:1));}
 for(let k=0;k<N2;k++){if(G.road[k]===3)MAPS.noise[k]+=0.6;if(G.road[k]===2)MAPS.noise[k]+=0.25}
 for(let k=0;k<N2;k++){const i=k%N,j=(k/N)|0;let w=0;for(let a=-3;a<=3;a++)for(let c=-3;c<=3;c++)if(inb(i+a,j+c)&&G.ter[idx(i+a,j+c)]===1){w=1;a=9;break}
  const v=28+Math.min(1,MAPS.park[k])*22+Math.min(1,MAPS.health[k])*8+Math.min(1,MAPS.edu[k])*8+Math.min(1,MAPS.transit[k])*10+Math.min(1,MAPS.crime[k])*8+w*10-Math.min(1,MAPS.poll[k])*35-MAPS.noise[k]*10-Math.min(1,MAPS.traffic[k])*6;
  MAPS.lv[k]=clamp(v,0,100)}
 // коммунальные сети по компонентам
 compUtil=[];for(let c=0;c<compCount;c++)compUtil.push({sup:{pow:0,wat:0,sew:0,trash:0,heat:0,gasv:0,netv:0},dem:{pow:0,wat:0,sew:0,trash:0,heat:0,gasv:0,netv:0},r:{}});
 const night=nightF>0.5;const winter=season()===3;
 for(const b of bld.values()){if(b.ruin)continue;const pr=perimeterRoad(b);if(!pr.length){b.comp=-1;continue}b.comp=comp[pr[0]];const U=compUtil[b.comp];
  if(b.kind==='serv'){const d=SERV[b.type];const e=(b.broken||b.abandoned)?0:Math.min(1,eff(d.cat));for(const u of UTIL)if(d[u])U.sup[u]+=d[u]*e*(b.type==='solar'&&night?0.15:1);U.dem.pow+=d.w*d.h*0.8;U.dem.wat+=d.w*d.h*0.5}
  else if(!b.abandoned){const L=b.lvl;const pw=({R:[1,3,8],C:[2,4,10],O:[2,6,14],I:[4,8,16]})[b.zone][L-1]*(G.laws.energy?0.85:1);U.dem.pow+=pw;U.dem.wat+=pw*0.8;U.dem.sew+=pw*0.8;U.dem.trash+=pw*0.6;if(b.zone!=='I')U.dem.heat+=winter?pw*0.7:pw*0.1;U.dem.gasv+=pw*0.5;U.dem.netv+=pw*0.6}}
 for(const U of compUtil)for(const u of UTIL)U.r[u]=U.dem[u]>0?Math.min(1,U.sup[u]/U.dem[u]):1;
 for(const b of bld.values()){if(b.kind!=='zone'||b.ruin)continue;const U=compUtil[b.comp];const h=(b.seed%1000)/1000;for(const u of UTIL)b.fl[u]=U?h<U.r[u]+0.001:false}
 dirty=false}
// ---------- время и экономика ----------
let nightF=0;const DAY=24*60;
function hour(){return (G.minutes%DAY)/60}
function dateStr(){const m=monthIdx();const y=1+Math.floor((G.day-1)/48);const d=((G.day-1)%4)*7+1;return d+' '+MONTHS[m].slice(0,3)+' · год '+y}
function cost(c){return Math.round(c*G.priceIndex)}
function hourly(){if(dirty)recompute();const S=G.stats;const h=hour();
 let pop=0,jobs={C:0,O:0,I:0,S:0},cap=0;let happySum=0,happyN=0,tour=0;
 for(const b of bld.values()){if(b.ruin)continue;if(b.kind==='serv'){const d=SERV[b.type];if(!b.abandoned&&b.comp>=0)jobs.S+=d.jobs||0;tour+=(d.tour||0);continue}
  if(b.abandoned||b.flood)continue;if(b.zone==='R'){cap+=ZCAP.R[b.lvl-1];pop+=b.pop}else jobs[b.zone]+=ZCAP[b.zone][b.lvl-1]}
 const jt=jobs.C+jobs.O+jobs.I+jobs.S;const workers=pop*0.62;const educ=avgCov('edu');const eduShare=clamp(0.25+educ*0.55,0,0.9);
 const taxAvg=(G.tax.R+G.tax.C+G.tax.O+G.tax.I)/4;
 const trans=(G.road.some((v,k)=>v&&(k%N===0||k%N===N-1||((k/N)|0)===0||((k/N)|0)===N-1)))?1:0.2;
 const hasSt=[...bld.values()].some(b=>b.type==='station'&&!b.ruin),hasAir=[...bld.values()].some(b=>b.type==='airport'&&!b.ruin);
 S.tourists=Math.round(tour*12*trans*(hasSt?1.3:1)*(hasAir?1.6:1)*(0.5+G.happy/100));
 // спрос
 const boot=pop<60?70:0;
 G.dem={R:clamp((jt-workers)/(workers+40)*90+boot+(G.laws.housing?20:0)-(G.tax.R-9)*5+(G.happy-50)*0.5,-100,100),
  C:clamp((pop*0.14+S.tourists*0.5-jobs.C)/(jobs.C+15)*90-(G.tax.C-9)*5+(G.laws.smallbiz?20:0),-100,100),
  O:clamp((workers*eduShare*0.45-jobs.O)/(jobs.O+15)*90-(G.tax.O-9)*5,-100,100),
  I:clamp((workers*(1-eduShare)*0.5-jobs.I)/(jobs.I+15)*90+15*trans-(G.tax.I-9)*5,-100,100)};
 // занятость
 const fill=jt>0?Math.min(1,workers/jt):0;S.pop=Math.round(pop);S.jobs=jt;S.workers=Math.round(Math.min(workers,jt));S.unemp=workers>0?Math.max(0,(workers-jt)/workers*100):0;
 // товары
 const prod=jobs.I*fill*(1+oreBonus()*0.5);const cons=jobs.C*fill*0.8+pop*0.05;S.goods=prod-cons;const ex=Math.max(0,S.goods),im=Math.max(0,-S.goods);
 S.exportV=ex*0.45*trans*(hasSt?1.2:1)*(hasAir?1.25:1);S.importV=im*0.5;
 const custF=jobs.C>0?Math.min(1.3,(pop*0.14+S.tourists*0.5)/jobs.C):0;const nightBonus=G.laws.night&&(h<6||h>21)?1.15:1;
 const avgInc=1+eduShare*0.6;const pi=G.priceIndex;
 const incR=pop*G.tax.R/100*1.4*avgInc;const incC=jobs.C*fill*custF*(G.tax.C-(G.laws.smallbiz?3:0))/100*1.6*nightBonus;const incO=jobs.O*fill*G.tax.O/100*2.2;const incI=jobs.I*fill*G.tax.I/100*1.5*(G.laws.eco?0.9:1);
 const riders=pop*Math.min(0.6,avgCov('transit')*0.5)*(G.laws.freebus?1.4:1);const fares=G.laws.freebus?0:riders*G.fare*0.02;
 const tourInc=S.tourists*0.5;
 let up=0;for(const b of bld.values())if(b.kind==='serv'&&!b.ruin){const d=SERV[b.type];up+=d.up/24*(G.bud[d.cat]||100)/100*(G.laws.wages&&(d.cat==='safe'||d.cat==='edu')?1.25:1)}
 let rc=0;for(let k=0;k<N2;k++)if(G.road[k])rc+=[0,0.05,0.12,0.25][G.road[k]];
 let lawc=0;for(const k in G.laws)if(G.laws[k])lawc+=LAWS[k].cost/24;
 const inc=(incR+incC+incO+incI+fares+tourInc+S.exportV*0.15)*pi;const exp=(up+rc+lawc+S.importV*0.05)*pi;
 G.money+=inc-exp;S.income=inc*24;S.expense=exp*24;
 // рост/развитие зданий
 growth(fill);
 // счастье
 for(const b of bld.values()){if(b.kind!=='zone'||b.ruin)continue;const k=idx(b.i,b.j);let hp=50;const f=b.fl;
  hp+=Math.min(1,MAPS.health[k])*10+Math.min(1,MAPS.edu[k])*8+Math.min(1,MAPS.crime[k])*8+Math.min(1,MAPS.fire[k])*5+Math.min(1,MAPS.transit[k])*6+Math.min(1,MAPS.park[k])*12;
  hp-=Math.min(1,MAPS.poll[k])*25+MAPS.noise[k]*8+Math.min(1,MAPS.traffic[k])*8;for(const u of ['pow','wat','sew'])if(!f[u])hp-=15;if(!f.trash)hp-=8;if(!f.heat&&season()===3)hp-=12;if(f.gasv)hp+=2;if(f.netv)hp+=3;
  hp-=(G.tax.R-9)*1.5;if(G.laws.social)hp+=6;if(G.laws.energy)hp-=2;b.happy=clamp(hp,0,100);if(b.zone==='R'){happySum+=b.happy*Math.max(1,b.pop);happyN+=Math.max(1,b.pop)}}
 G.happy=happyN?happySum/happyN:55;
 const target=G.happy*0.55+(100-taxAvg*3.5)*0.2+(100-S.unemp*2)*0.15+10-G.log.filter(e=>e.open).length*2;G.approval+=(clamp(target,0,100)-G.approval)*0.05;
 events();}
function avgCov(m){let s=0,n=0;for(const b of bld.values())if(b.kind==='zone'&&b.zone==='R'&&!b.ruin){s+=Math.min(1,MAPS[m][idx(b.i,b.j)])*b.pop;n+=b.pop}return n?s/n:0}
function oreBonus(){let n=0,t=0;for(const b of bld.values())if(b.zone==='I'){t++;for(let a=-3;a<=3;a++)for(let c=-3;c<=3;c++)if(inb(b.i+a,b.j+c)&&G.ore[idx(b.i+a,b.j+c)]){n++;a=9;break}}return t?n/t:0}
function growth(fill){const D=G.dem;
 // заселение
 for(const b of bld.values()){if(b.kind!=='zone'||b.ruin)continue;const f=b.fl;const ok=f.pow&&f.wat;
  if(b.zone==='R'){const capb=ZCAP.R[b.lvl-1]*(G.laws.housing?1.1:1);const t=b.abandoned||b.flood?0:capb*(ok?(0.35+0.65*(b.happy||50)/100):0.15);b.pop+=(t-b.pop)*0.12}
  else b.workers=b.abandoned?0:ZCAP[b.zone][b.lvl-1]*fill;
  if(!ok)b.lack++;else b.lack=Math.max(0,b.lack-2);
  if(b.zone!=='R'){const want=D[b.zone];if(want<-40||fill<0.3)b.loss++;else b.loss=Math.max(0,b.loss-1)}
  if(!b.abandoned&&(b.lack>48||b.loss>96)){b.abandoned=true;b.pop=0;drawB(b);dirty=true;logEv('info','Здание заброшено: '+bname(b),b.i,b.j)}
  else if(b.abandoned&&b.lack===0&&b.loss<20&&Math.random()<0.05){b.abandoned=false;drawB(b);dirty=true}
  // повышение уровня
  if(!b.abandoned&&b.lvl<3&&ok&&D[b.zone]>5&&Math.random()<0.02){const lv=MAPS.lv[idx(b.i,b.j)];const need=[0,42,60][b.lvl];const eduOK=b.zone!=='O'||MAPS.edu[idx(b.i,b.j)]>0.3*b.lvl;
   if(lv>=need&&eduOK){b.lvl++;b.form=Math.floor(Math.random()*ZONES[b.zone].forms);drawB(b);dirty=true}}}
 // новые здания
 const cand=[];for(let t=0;t<60;t++){const k=Math.floor(Math.random()*N2);if(G.zone[k]&&!bAt[k]&&!G.road[k]&&G.ter[k]===0)cand.push(k)}
 for(const k of cand){const z='_RCOI'[G.zone[k]];if((D[z]||0)<=0)continue;if(Math.random()>D[z]/100*0.6)continue;const i=k%N,j=(k/N)|0;
  const pr=[[i+1,j],[i-1,j],[i,j+1],[i,j-1]].filter(([a,c])=>inb(a,c)&&G.road[idx(a,c)]);if(!pr.length)continue;const c=comp[idx(...pr[0])];const U=compUtil[c];if(!U||U.r.pow<0.5||(U.r.wat<0.5&&G.stats.pop>40))continue;
  addB({kind:'zone',zone:z,i,j,lvl:1,form:Math.floor(Math.random()*ZONES[z].forms),st:G.style[k]})}}
function bname(b){if(b.kind==='serv')return SERV[b.type].name;return ZNAMES[b.zone][b.lvl-1][b.form%ZNAMES[b.zone][b.lvl-1].length]}
// ---------- поиск пути (Дейкстра по дорогам, учитывает пробки и перекрытия) ----------
function heapPush(h,x){h.push(x);let i=h.length-1;while(i>0){const p=(i-1)>>1;if(h[p][0]<=h[i][0])break;[h[p],h[i]]=[h[i],h[p]];i=p}}
function heapPop(h){const t=h[0],l=h.pop();if(h.length){h[0]=l;let i=0;for(;;){const a=2*i+1,b=a+1;let m=i;if(a<h.length&&h[a][0]<h[m][0])m=a;if(b<h.length&&h[b][0]<h[m][0])m=b;if(m===i)break;[h[m],h[i]]=[h[i],h[m]];i=m}}return t}
const dist=new Float32Array(N2),prev=new Int32Array(N2);
function path(s,t,emerg){if(s<0||t<0||!G.road[s]||!G.road[t])return null;dist.fill(1e9);prev.fill(-1);dist[s]=0;const h=[[0,s]];
 while(h.length){const [d,c]=heapPop(h);if(c===t)break;if(d>dist[c])continue;const i=c%N,j=(c/N)|0;
  for(const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){if(!inb(a,b))continue;const q=idx(a,b);if(!G.road[q]||(closed[q]&&!emerg))continue;
   const w=[0,1,0.7,0.45][G.road[q]]*(1+(emerg?0.3:2)*Math.min(2,MAPS.traffic[q]));if(d+w<dist[q]){dist[q]=d+w;prev[q]=c;heapPush(h,[d+w,q])}}}
 if(prev[t]<0&&s!==t)return null;const p=[t];let c=t;while(c!==s){c=prev[c];p.push(c)}return p.reverse()}
function nearestRoad(i,j,w=1,h=1){let best=-1,bd=1e9;for(let a=-1;a<=w;a++)for(let c=-1;c<=h;c++){const x=i+a,y=j+c;if(inb(x,y)&&G.road[idx(x,y)]){const d=Math.abs(a-w/2)+Math.abs(c-h/2);if(d<bd){bd=d;best=idx(x,y)}}}return best}
// ---------- транспорт (инстансинг) ----------
const VMAX=420;const vBody=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshPhongMaterial({color:0xffffff,shininess:90,specular:0x666666}),VMAX);
const vTop=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:0xffffff}),VMAX);
const headMat=new THREE.MeshBasicMaterial({color:0x222222});const vHead=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),headMat,VMAX);
vBody.castShadow=true;scene.add(vBody,vTop,vHead);for(let k=0;k<VMAX;k++){vBody.setColorAt(k,new THREE.Color(1,1,1));vTop.setColorAt(k,new THREE.Color(1,1,1))}
const VT={car:{l:0.26,w:0.14,h:0.07,sp:1},taxi:{l:0.26,w:0.14,h:0.07,sp:1.05,c:0xffc531},bus:{l:0.5,w:0.16,h:0.13,sp:0.8,c:0xf0b429},tram:{l:0.62,w:0.15,h:0.13,sp:0.75,c:0xd94b3b},
 police:{l:0.27,w:0.14,h:0.07,sp:1.6,c:0xf4f6f8,em:1},fire:{l:0.38,w:0.16,h:0.12,sp:1.4,c:0xc0392b,em:1},amb:{l:0.32,w:0.15,h:0.11,sp:1.5,c:0xf4f4f0,em:1},
 garbage:{l:0.36,w:0.16,h:0.12,sp:0.8,c:0x3a8a4a},repair:{l:0.32,w:0.15,h:0.1,sp:1.2,c:0xf08a20,em:1},truck:{l:0.4,w:0.16,h:0.13,sp:0.85,c:0x5a6a7a}};
const CARC=[0xe0443a,0x2f6fe0,0xf4f4f4,0x2b2b2b,0x8a8f99,0x2fbf6b,0x9b59b6,0xf0a030,0x6a1f2a,0x1f4f6a];
let vehs=[];const occ=new Uint16Array(N2);
function spawnV(type,p,task){if(!p||p.length<2||vehs.length>=VMAX)return null;const T=VT[type];const v={type,p,k:0,t:0,sp:T.sp*(0.85+Math.random()*0.3),col:T.c||CARC[Math.floor(Math.random()*CARC.length)],task,wait:0,lane:G.road[p[0]]>=2&&Math.random()<0.5?0.3:0.17};vehs.push(v);return v}
const tmpM=new THREE.Matrix4(),tmpQ=new THREE.Quaternion(),tmpC=new THREE.Color(),UP=new THREE.Vector3(0,1,0);
function intersection(k){const i=k%N,j=(k/N)|0;return deg(i,j)>=3}
function lightGreen(k,axisEW){const ph=Math.floor(G.minutes/4+k*0.37)%2;return axisEW?ph===1:ph===0}
let rtSpeed=1;
function updVehicles(dt){occ.fill(0);for(const v of vehs)occ[v.p[v.k]]++;
 const lanes=new Map();for(const v of vehs){if(v.k>=v.p.length-1)continue;const key=v.p[v.k]*N2+v.p[v.k+1];let L=lanes.get(key);if(!L)lanes.set(key,L=[]);L.push(v)}
 for(const L of lanes.values())L.sort((a,b)=>b.t-a.t);
 for(let n=vehs.length-1;n>=0;n--){const v=vehs[n];if(v.k>=v.p.length-1){arrive(v);vehs.splice(n,1);continue}
  const a=v.p[v.k],b=v.p[v.k+1];const cap=ROADS[['','street','avenue','highway'][G.road[b]]||'street']?.cap||6;let sf=clamp(1-Math.pow(occ[b]/cap,2)*0.8,0.12,1);if(season()===3&&G.weather==='snow')sf*=0.7;if(G.weather==='rain'||G.weather==='storm')sf*=0.85;
  const emerg=VT[v.type].em&&v.task&&v.task.duty;if(emerg)sf=Math.max(sf,0.6);
  let mv=v.sp*sf*dt*rtSpeed*0.9;let limit=1.0;
  const L=lanes.get(a*N2+b);if(L){const ix=L.indexOf(v);if(ix>0){const ah=L[ix-1];limit=Math.min(limit,ah.t-0.32)}}
  if(!emerg&&(blocked[b]||(closed[b]&&!emerg)))limit=Math.min(limit,0.45);
  if(!emerg&&intersection(b)){const ew=(b%N)!==(a%N);if(!lightGreen(b,ew))limit=Math.min(limit,0.5)}
  v.t=Math.min(v.t+mv,Math.max(v.t,limit));if(v.t>=1){v.t-=1;v.k++;if(v.k>=v.p.length-1)v.t=0}
  if(mv>0&&v.t<limit-0.001)v.wait=0;else v.wait+=dt;if(v.wait>25&&!emerg){vehs.splice(n,1);continue}}
 // отрисовка
 let c=0;const night=nightF>0.4;headMat.color.set(night?0xfff0c0:0x333333);
 for(const v of vehs){const a=v.p[v.k],b=v.p[Math.min(v.k+1,v.p.length-1)];const ai=a%N,aj=(a/N)|0,bi=b%N,bj=(b/N)|0;const dx=bi-ai,dz=bj-aj;
  let x=ai+dx*v.t-N/2+0.5,z=aj+dz*v.t-N/2+0.5;const len=Math.hypot(dx,dz)||1;x+=-dz/len*v.lane;z+=dx/len*v.lane;const ry=Math.atan2(dx,dz);const T=VT[v.type];
  const yb=G.ter[a]===1?0.03:0.03;tmpQ.setFromAxisAngle(UP,ry);
  tmpM.compose(new THREE.Vector3(x,yb+T.h/2,z),tmpQ,new THREE.Vector3(T.w,T.h,T.l));vBody.setMatrixAt(c,tmpM);vBody.setColorAt(c,tmpC.set(v.col));
  const big=T.l>0.33;tmpM.compose(new THREE.Vector3(x,yb+T.h+(big?0.005:0.025),z-(big?0:0)),tmpQ,new THREE.Vector3(T.w*0.9,big?0.01:0.05,big?T.l*0.95:T.l*0.5));vTop.setMatrixAt(c,tmpM);
  let tc=big?v.col:0x9fd0f0;if(T.em&&v.task&&v.task.duty)tc=(Math.floor(performance.now()/200)%2)?0xff2020:0x2050ff;else if(v.type==='taxi')tc=0xfff2a0;vTop.setColorAt(c,tmpC.set(tc));
  const fx=Math.sin(ry)*T.l/2,fz=Math.cos(ry)*T.l/2;tmpM.compose(new THREE.Vector3(x+fx,yb+T.h*0.45,z+fz),tmpQ,new THREE.Vector3(T.w*0.9,0.025,0.012));vHead.setMatrixAt(c,tmpM);v.pos=[x,z];c++}
 vBody.count=vTop.count=vHead.count=c;vBody.instanceMatrix.needsUpdate=vTop.instanceMatrix.needsUpdate=vHead.instanceMatrix.needsUpdate=true;vBody.instanceColor.needsUpdate=vTop.instanceColor.needsUpdate=true;
 for(let k=0;k<N2;k++)if(G.road[k]){const cap=[0,6,14,24][G.road[k]];MAPS.traffic[k]+=(Math.min(2,occ[k]*3/cap)-MAPS.traffic[k])*0.02}}
function arrive(v){const t=v.task;if(!t)return;if(t.ev&&t.duty){t.ev.arrived[v.type]=true;t.ev.arrT=t.ev.arrT||G.minutes;const back=path(v.p[v.p.length-1],t.home,false);if(back)spawnV(v.type,back,{home:t.home})}
 if(t.loop){const L=t.loop;const p=path(v.p[v.p.length-1],L.pick(),false);if(p)spawnV(v.type,p,t)}}
// поездки жителей
let tripAcc=0;
function trips(dt){const h=hour();const rush=(h>=7&&h<9.5)||(h>=17&&h<19.5);const tod=h<5.5||h>23?0.18:rush?1.7:1;const transit=Math.min(0.55,avgCovCached*0.55*(G.laws.freebus?1.3:1));
 const target=Math.min(VMAX-60,Math.round((G.stats.pop*0.035+G.stats.tourists*0.02)*tod*(1-transit))+(G.stats.pop>0?4:0));
 const cars=vehs.filter(v=>v.type==='car'||v.type==='truck').length;let budget=4;
 while(cars+(4-budget)<target&&budget>0){budget--;const R=resList,J=jobList;if(!R.length||!J.length)break;let a=R[Math.floor(Math.random()*R.length)],b=J[Math.floor(Math.random()*J.length)];if(h>=15&&h<21&&Math.random()<0.7)[a,b]=[b,a];
  const p=path(a,b,false);if(p)spawnV(Math.random()<0.1?'truck':'car',p,null)}}
let resList=[],jobList=[],avgCovCached=0;
function refreshLists(){resList=[];jobList=[];for(const b of bld.values()){if(b.ruin||b.abandoned)continue;const r=nearestRoad(b.i,b.j,b.w,b.h);if(r<0)continue;if(b.kind==='zone'&&b.zone==='R')resList.push(r);else jobList.push(r)}
 for(let j=0;j<N;j++)for(const i of [0]){const k=idx(i,j);if(G.road[k]){resList.push(k);jobList.push(k)}}avgCovCached=avgCov('transit')}
// общественный и служебный транспорт
function fleets(){for(const b of bld.values()){if(b.kind!=='serv'||b.ruin||b.abandoned)continue;const d=SERV[b.type];if(!d.veh||['police','fire','amb','repair'].includes(d.veh))continue;
  const home=nearestRoad(b.i,b.j,b.w,b.h);if(home<0)continue;const want=d.veh==='garbage'?2:d.veh==='taxi'?6:d.veh==='bus'?5:3;const have=vehs.filter(v=>v.task&&v.task.from===b.id).length;
  const ci=b.i,cj=b.j,R=d.rad||20;const pick=()=>{for(let t=0;t<30;t++){const i=ci+Math.round((Math.random()-0.5)*2*R),j=cj+Math.round((Math.random()-0.5)*2*R);if(inb(i,j)&&G.road[idx(i,j)])return idx(i,j)}return home};
  for(let n=have;n<want*Math.min(1.2,eff(d.cat));n++){const p=path(home,pick(),false);if(p)spawnV(d.veh,p,{from:b.id,loop:{pick}})}}}
function dispatch(ev,type){const st={fire:'fire',police:'police',amb:['clinic','hosp'],repair:'repair'}[type];let best=null,bd=1e9;
 for(const b of bld.values()){if(b.kind!=='serv'||b.ruin||b.broken)continue;if(Array.isArray(st)?!st.includes(b.type):b.type!==st)continue;const d=Math.hypot(b.i-ev.i,b.j-ev.j);if(d<bd){bd=d;best=b}}
 if(!best)return false;const home=nearestRoad(best.i,best.j,best.w,best.h);const tgt=ev.road>=0?ev.road:nearestRoad(ev.i,ev.j,ev.w||1,ev.h||1);const p=path(home,tgt,true);if(!p)return false;
 spawnV(type,p,{duty:true,ev,home});return true}
// поезда и самолёты
const movers=[];
function trainModel(){const b=new B();for(let k=0;k<5;k++){b.box(0.5,0.16,0.14,k?0xd8dde3:0xc0392b,k*0.55,0.02,0);b.box(0.48,0.04,0.145,0,k*0.55,0.09,0,0,'glass')}return b.build()}
function planeModel(){const b=new B();b.cyl(0.07,0.07,0.9,0xf4f6f8,0,0,0,10);b.L.body.at(-1).rotateX(Math.PI/2);b.box(0.9,0.02,0.18,0xdfe3e8,0,0,0.02);b.box(0.3,0.02,0.08,0xdfe3e8,0,0.0,0.4);b.box(0.02,0.16,0.1,0x2f6fe0,0,0,0.42);return b.build()}
function updMovers(dt){for(const b of bld.values()){if(b.ruin)continue;if((b.type==='station'||b.type==='airport')&&!movers.find(m=>m.bid===b.id)){const o=b.type==='station'?trainModel():planeModel();const g=new THREE.Group();g.add(...o.children);scene.add(g);g.children.forEach(c=>c.castShadow=true);movers.push({bid:b.id,g,t:Math.random(),kind:b.type})}}
 for(let n=movers.length-1;n>=0;n--){const m=movers[n];const b=bld.get(m.bid);if(!b||b.ruin){scene.remove(m.g);movers.splice(n,1);continue}m.t=(m.t+dt*rtSpeed*0.02)%1;const cx=b.i-N/2+b.w/2,cz=b.j-N/2+b.h/2;
  if(m.kind==='station'){const ph=m.t;let x;if(ph<0.4)x=-N/2-3+(ph/0.4)*(cx+N/2+3-1.2);else if(ph<0.55)x=cx-1.2;else x=cx-1.2+((ph-0.55)/0.45)*(N/2+6-cx);m.g.position.set(x,0.03,cz+0.37+0.05);m.g.rotation.y=0}
  else{const ph=m.t;const rx=cx-2.2;let x,y;if(ph<0.25){x=rx+ph/0.25*4.4;y=ph>0.15?(ph-0.15)*8:0}else if(ph<0.5){const q=(ph-0.25)/0.25;x=rx+4.4+q*30;y=0.8+q*12}else if(ph<0.75){const q=(ph-0.5)/0.25;x=rx-30+q*30;y=12-q*11.2}else{const q=(ph-0.75)/0.25;x=rx+q*4.4;y=Math.max(0,0.8-q*3)}
   m.g.position.set(x,0.12+y,cz+0.9-1.5+0.0);m.g.rotation.set(0,Math.PI/2,0)}}}
// пешеходы
const PMAX=600;const pedI=new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.022,0.06,2,5).translate(0,0.055,0),new THREE.MeshLambertMaterial({color:0xffffff}),PMAX);scene.add(pedI);let peds=[];
function updPeds(dt){const h=hour();const day=h>6&&h<23?1:0.25;const want=Math.min(PMAX-120,Math.round(G.stats.pop*0.06*day))+crowds.reduce((s,c)=>s+c.n,0);
 while(peds.length<want){const crowd=crowds.find(c=>c.cur<c.n);if(crowd){crowd.cur++;peds.push({x:crowd.x+(Math.random()-0.5)*crowd.r,z:crowd.z+(Math.random()-0.5)*crowd.r,vx:(Math.random()-0.5)*0.1,vz:(Math.random()-0.5)*0.1,c:CARC[Math.floor(Math.random()*CARC.length)],cr:crowd,life:60});continue}
  if(!resList.length)break;const k=resList[Math.floor(Math.random()*resList.length)];const i=k%N,j=(k/N)|0;const side=Math.random()<0.5?-0.42:0.42;const along=Math.random()<0.5;const s=(Math.random()<0.5?1:-1)*0.12;
  peds.push({x:i-N/2+0.5+(along?0:side),z:j-N/2+0.5+(along?side:0),vx:along?s:0,vz:along?0:s,c:CARC[Math.floor(Math.random()*CARC.length)],life:20+Math.random()*30})}
 if(peds.length>want+20)peds.length=want;let c=0;
 for(let n=peds.length-1;n>=0;n--){const p=peds[n];p.life-=dt*rtSpeed*0.3;if(p.life<=0){if(p.cr)p.cr.cur--;peds.splice(n,1);continue}p.x+=p.vx*dt;p.z+=p.vz*dt;if(p.cr){if(Math.hypot(p.x-p.cr.x,p.z-p.cr.z)>p.cr.r){p.vx=-p.vx;p.vz=-p.vz}}}
 for(const p of peds){if(c>=PMAX)break;tmpM.compose(new THREE.Vector3(p.x,0.03,p.z),tmpQ.identity(),new THREE.Vector3(1,1,1));pedI.setMatrixAt(c,tmpM);pedI.setColorAt(c,tmpC.set(p.c));c++}
 pedI.count=c;pedI.instanceMatrix.needsUpdate=true;if(pedI.instanceColor)pedI.instanceColor.needsUpdate=true}
let crowds=[];
// ---------- частицы: дым, огонь, вода ----------
const PART=900;const partI=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07,0),new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:0.75,depthWrite:false}),PART);
const fireI=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.08,0),new THREE.MeshBasicMaterial({color:0xffffff}),400);scene.add(partI,fireI);let parts=[],flames=[];
function updParticles(dt){const sdt=dt*Math.min(3,rtSpeed);
 for(const e of emitters){if(Math.random()<sdt*2.2*e.r)parts.push({x:e.x,y:e.y,z:e.z,l:1,s:0.6*e.r,c:0xd8d8d8,vy:0.35})}
 for(const ev of G.log)if(ev.open&&ev.vis){const p=tpos(ev.i,ev.j);if(ev.vis==='fire'){for(let k=0;k<3;k++)flames.push({x:p.x+(Math.random()-0.5)*0.6,y:0.1+Math.random()*0.3,z:p.z+(Math.random()-0.5)*0.6,l:1});if(Math.random()<0.6)parts.push({x:p.x,y:0.7,z:p.z,l:1,s:1.2,c:0x3a3a3a,vy:0.5})}
  if(ev.vis==='water'&&Math.random()<0.8)parts.push({x:p.x,y:0.05,z:p.z,l:0.6,s:0.5,c:0x7fc8ff,vy:1.6,g:1})}
 if(parts.length>PART)parts.splice(0,parts.length-PART);if(flames.length>400)flames.splice(0,flames.length-400);
 let c=0;for(let n=parts.length-1;n>=0;n--){const p=parts[n];p.l-=sdt*0.35;p.y+=p.vy*sdt;if(p.g)p.vy-=3*sdt;p.x+=sdt*0.12;if(p.l<=0){parts.splice(n,1);continue}}
 for(const p of parts){const s=p.s*(1+(1-p.l)*2.5);tmpM.compose(new THREE.Vector3(p.x,p.y,p.z),tmpQ.identity(),new THREE.Vector3(s,s,s));partI.setMatrixAt(c,tmpM);partI.setColorAt(c,tmpC.set(p.c).multiplyScalar(0.5+0.5*p.l*(1-nightF*0.6)));c++}
 partI.count=c;partI.instanceMatrix.needsUpdate=true;if(partI.instanceColor)partI.instanceColor.needsUpdate=true;
 c=0;for(let n=flames.length-1;n>=0;n--){const f=flames[n];f.l-=sdt*2;f.y+=sdt*0.8;if(f.l<=0){flames.splice(n,1);continue}tmpM.compose(new THREE.Vector3(f.x,f.y,f.z),tmpQ.setFromAxisAngle(UP,f.y*9),new THREE.Vector3(f.l,f.l*1.6,f.l));fireI.setMatrixAt(c,tmpM);fireI.setColorAt(c,tmpC.setHSL(0.02+0.1*f.l,1,0.5));c++}
 fireI.count=c;fireI.instanceMatrix.needsUpdate=true;if(fireI.instanceColor)fireI.instanceColor.needsUpdate=true}
// ---------- события ----------
const markers=new THREE.Group();scene.add(markers);
function markerTex(txt,col){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle=col;g.beginPath();g.arc(32,28,24,0,7);g.fill();g.beginPath();g.moveTo(22,46);g.lineTo(42,46);g.lineTo(32,62);g.fill();g.fillStyle='#fff';g.font='bold 30px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,32,29);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
const MT={fire:markerTex('!','#e0443a'),police:markerTex('?','#2f6fe0'),acc:markerTex('!','#f08a20'),util:markerTex('~','#00a0c8'),fest:markerTex('*','#9b59b6'),info:markerTex('i','#5b6475')};
let evId=1;
function logEv(kind,text,i,j,extra){const ev=Object.assign({id:evId++,kind,text,i,j,t:G.minutes,date:dateStr()+' '+String(Math.floor(hour())).padStart(2,'0')+':'+String(Math.floor(G.minutes%60)).padStart(2,'0'),open:false,arrived:{},need:[],road:-1},extra||{});
 G.log.unshift(ev);if(G.log.length>80)G.log.length=80;if(ev.open){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:MT[ev.mk||kind]||MT.info,depthTest:false}));sp.scale.set(0.9,0.9,0.9);const p=tpos(i,j);sp.position.set(p.x,1.6,p.z);sp.renderOrder=10;markers.add(sp);ev.sp=sp}
 news(text);uiLog();return ev}
function closeEv(ev,txt){ev.open=false;if(ev.sp){markers.remove(ev.sp);ev.sp=null}if(ev.road>=0){blocked[ev.road]=0;if(ev.close){closed[ev.road]=0;drawRoad(ev.road%N,(ev.road/N)|0)}}if(ev.flooded)ev.flooded.forEach(b=>{b.flood=false});if(ev.crowd){crowds=crowds.filter(c=>c!==ev.crowd)}if(ev.plant)ev.plant.broken=false;dirty=true;if(txt)news(txt);uiLog()}
function rndB(f){const L=[...bld.values()].filter(f);return L.length?L[Math.floor(Math.random()*L.length)]:null}
function events(){const S=G.stats;const pop=S.pop;const h=hour();
 // обработка открытых
 for(const ev of G.log){if(!ev.open)continue;const age=(G.minutes-ev.t)/60;const all=ev.need.every(n=>ev.arrived[n]);
  if(ev.need.length&&!ev.disp){ev.disp=true;for(const n of ev.need)if(!dispatch(ev,n))ev.noServ=true}
  if(ev.kind==='fire'){const b=bld.get(ev.bid);if(!b){closeEv(ev);continue}if(all&&(G.minutes-ev.arrT)/60>1.2){closeEv(ev,'Пожар потушен: '+bname(b));continue}
   if(age>6&&!all){b.ruin=true;b.pop=0;drawB(b);closeEv(ev,'Здание сгорело: '+bname(b)+'. Нужна пожарная часть ближе.');G.stats.fires++;G.approval-=3;b.ruinT=G.minutes;continue}
   if(age>2.5&&!all&&Math.random()<0.08){const nb=rndB(x=>!x.ruin&&Math.hypot(x.i-b.i,x.j-b.j)<1.6&&x.id!==b.id&&!G.log.some(e=>e.open&&e.bid===x.id));if(nb)startFire(nb,'Огонь перекинулся на соседнее здание')}}
  else if(ev.dur&&age>=ev.dur&&(!ev.need.length||all)){closeEv(ev,ev.doneText)}
  else if(ev.need.length&&all&&ev.arrT&&(G.minutes-ev.arrT)/60>(ev.work||1)){closeEv(ev,ev.doneText)}
  else if(ev.need.length&&!all&&age>(ev.fail||5)){if(ev.kind==='police'){G.approval-=1.5;G.stats.crimes++}closeEv(ev,ev.failText)}}
 for(const b of bld.values())if(b.ruin&&b.ruinT&&(G.minutes-b.ruinT)/60>30){b.ruin=false;b.ruinT=0;if(b.kind==='zone'){removeB(b)}else{drawB(b)}}
 if(pop<30)return;const r=Math.random;
 // пожар
 const fireRate=0.0009*bld.size*(G.weather==='storm'?2:1);if(r()<fireRate){const b=rndB(x=>!x.ruin&&!x.abandoned&&r()<1-Math.min(0.9,MAPS.fire[idx(x.i,x.j)]*0.8)*(x.zone==='I'?0.5:1));if(b)startFire(b,G.weather==='storm'&&r()<0.5?'Молния попала в здание: пожар':'Пожар: ')}
 // преступление
 if(r()<0.004*pop/100*(1+S.unemp/20)*(G.laws.social?0.8:1)){const b=rndB(x=>x.kind==='zone'&&(x.zone==='C'||x.zone==='R')&&!x.ruin&&r()>Math.min(0.85,MAPS.crime[idx(x.i,x.j)]*0.7));if(b){const t=b.zone==='C'?'Ограбление: '+bname(b):'Кража в доме: '+bname(b);
  logEv('police',t,b.i,b.j,{open:true,need:['police'],work:0.5,fail:3,doneText:'Полиция задержала подозреваемых',failText:'Преступники скрылись: полиция не успела',w:b.w,h:b.h})}}
 // ДТП
 if(r()<0.02*Math.min(1,S.pop/800)*(G.weather==='rain'||G.weather==='snow'?2:1)){let best=-1,bv=0.35;for(let t=0;t<40;t++){const k=Math.floor(r()*N2);if(G.road[k]&&intersection(k)&&MAPS.traffic[k]>bv){bv=MAPS.traffic[k];best=k}}
  if(best>=0){blocked[best]=1;logEv('acc','ДТП на перекрёстке, движение затруднено',best%N,(best/N)|0,{open:true,mk:'acc',need:['police','amb'],road:best,work:0.8,fail:6,doneText:'ДТП ликвидировано, движение восстановлено',failText:'Машины растащили сами, пострадавшие ждали скорую слишком долго'});G.stats.acc++}}
 // коммунальная авария
 if(r()<0.004*Math.min(1,S.pop/300)){const k=resList[Math.floor(r()*resList.length)];if(k!==undefined){closed[k]=1;drawRoad(k%N,(k/N)|0);logEv('util','Прорыв водопровода, улица перекрыта',k%N,(k/N)|0,{open:true,mk:'util',vis:'water',need:['repair'],road:k,close:true,work:2,fail:12,doneText:'Аварийная бригада устранила прорыв',failText:'Прорыв долго не устраняли: жители без воды'})}}
 // отказ электростанции
 if(r()<0.0015){const b=rndB(x=>x.kind==='serv'&&SERV[x.type].pow&&!x.broken&&!x.ruin);if(b){b.broken=true;dirty=true;logEv('util','Авария на станции «'+SERV[b.type].name+'»: отключения электричества',b.i,b.j,{open:true,mk:'util',need:['repair'],plant:b,work:3,fail:18,w:b.w,h:b.h,doneText:'Энергоснабжение восстановлено',failText:'Станцию чинили слишком долго'})}}
 // авария на производстве
 if(r()<0.0012*bld.size/50){const b=rndB(x=>x.zone==='I'&&!x.ruin&&!x.abandoned);if(b){logEv('acc','Авария на предприятии: '+bname(b),b.i,b.j,{open:true,mk:'acc',vis:'fire',need:['fire','amb'],work:1.5,fail:6,doneText:'Последствия аварии на предприятии устранены',failText:'Пострадавшим помогли с опозданием',w:b.w,h:b.h})}}
 // дорожные работы
 if(r()<0.003&&resList.length){const k=resList[Math.floor(r()*resList.length)];if(!closed[k]){closed[k]=1;drawRoad(k%N,(k/N)|0);logEv('info','Дорожные работы: улица временно перекрыта',k%N,(k/N)|0,{open:true,mk:'info',road:k,close:true,dur:10,doneText:'Дорожные работы завершены'})}}
 // массовые мероприятия
 if(h>=12&&h<20&&r()<0.04){const b=rndB(x=>(x.type==='stadium'||x.type==='plaza'||x.type==='bpark'||x.type==='theater')&&!x.ruin&&!G.log.some(e=>e.open&&e.bid===x.id));if(b){const names={stadium:['Футбольный матч','Концерт на стадионе'],plaza:['Городской фестиваль','Ярмарка на площади'],bpark:['Фестиваль в парке','Забег в парке'],theater:['Премьера в театре','Гастроли театра']}[b.type];
  const p=tpos(b.i,b.j);const cr={x:p.x+b.w/2-0.5,z:p.z+b.h/2-0.5,r:b.w*0.7,n:Math.min(150,30+b.w*30),cur:0};crowds.push(cr);G.money+=b.w*b.h*120*G.priceIndex;
  logEv('fest',names[Math.floor(r()*2)]+': собираются тысячи зрителей',b.i,b.j,{open:true,mk:'fest',bid:b.id,crowd:cr,dur:4,doneText:'Мероприятие завершилось, зрители разъезжаются',w:b.w,h:b.h})}}
 // демонстрация
 if(G.approval<42&&r()<0.03){const b=rndB(x=>x.type==='hall'||x.type==='plaza');if(b&&!G.log.some(e=>e.open&&e.kind==='demo')){const p=tpos(b.i,b.j);const cr={x:p.x+0.5,z:p.z+0.5,r:1.5,n:90,cur:0};crowds.push(cr);
  logEv('demo','Демонстрация у мэрии: жители недовольны '+topComplaint(),b.i,b.j,{open:true,mk:'police',crowd:cr,dur:5,doneText:'Демонстрация завершилась'})}}
 // наводнение в грозу
 if(G.weather==='storm'&&r()<0.01){const fl=[...bld.values()].filter(b=>!b.ruin&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,c])=>inb(b.i+a,b.j+c)&&G.ter[idx(b.i+a,b.j+c)]===1));if(fl.length){fl.forEach(b=>b.flood=true);const b=fl[0];
  logEv('util','Наводнение: подтоплены '+fl.length+' зданий у воды, жителей эвакуируют',b.i,b.j,{open:true,mk:'util',need:['repair'],flooded:fl,work:4,fail:14,doneText:'Вода ушла, жители возвращаются домой',failText:'Подтопление сошло само, ущерб велик'})}}}
function startFire(b,txt){logEv('fire',txt+(txt.endsWith(': ')?bname(b):''),b.i,b.j,{open:true,bid:b.id,vis:'fire',need:['fire'],w:b.w,h:b.h})}
function topComplaint(){const c=complaints();return c.length?c[0][0].toLowerCase():'ситуацией'}
function complaints(){const S=G.stats;const L=[['Пробками',avgMap('traffic')*100],['Загрязнением',avgMap('poll',true)*100],['Преступностью',(1-avgCov('crime'))*70],['Медициной',(1-avgCov('health'))*60],['Образованием',(1-avgCov('edu'))*55],['Налогами',Math.max(0,(G.tax.R-8)*9)],['Безработицей',S.unemp*2.5],['Коммунальными услугами',utilShort()*100],['Ценами на жильё',G.dem&&G.dem.R>40?40:10]];
 return L.map(([a,b])=>[a,clamp(Math.round(b),0,100)]).sort((a,b)=>b[1]-a[1])}
function avgMap(m,res){let s=0,n=0;for(const b of bld.values())if(b.kind==='zone'&&!b.ruin&&(!res||b.zone==='R')){s+=Math.min(1,MAPS[m][idx(b.i,b.j)]);n++}return n?s/n:0}
function utilShort(){let s=0,n=0;for(const b of bld.values())if(b.kind==='zone'&&!b.ruin){n++;if(!b.fl.pow||!b.fl.wat||!b.fl.sew)s++}return n?s/n:0}
function news(t){G.news.unshift({d:dateStr(),t});if(G.news.length>40)G.news.length=40;const el=$('ticker');if(el){el.textContent=t;el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}}
// ---------- день/ночь, погода, сезоны ----------
const SKY_DAY=new THREE.Color(0x9fd6ff),SKY_NIGHT=new THREE.Color(0x0a1430),SKY_DUSK=new THREE.Color(0xf09a6a),SKY_GREY=new THREE.Color(0x8a96a3);
const PRC=5000;const precGeo=new THREE.BufferGeometry();const precPos=new Float32Array(PRC*3);for(let k=0;k<PRC*3;k++)precPos[k]=(Math.random()-0.5)*40;precGeo.setAttribute('position',new THREE.BufferAttribute(precPos,3));
const precMat=new THREE.PointsMaterial({color:0xaac8e8,size:0.06,transparent:true,opacity:0.7,depthWrite:false});const prec=new THREE.Points(precGeo,precMat);prec.frustumCulled=false;scene.add(prec);
let lastSeason=-1,flash=0;
function weatherStep(){const s=season();G.wT--;if(G.wT>0)return;const r=Math.random();
 const opts=s===3?[['clear',0.35],['cloudy',0.25],['snow',0.3],['fog',0.1]]:s===1?[['clear',0.55],['cloudy',0.2],['rain',0.12],['storm',0.13]]:[['clear',0.35],['cloudy',0.25],['rain',0.25],['fog',0.1],['storm',0.05]];
 let a=0;for(const [w,p] of opts){a+=p;if(r<a){if(w!==G.weather){G.weather=w;const T={clear:'Ясная погода',cloudy:'Облачно',rain:'Начался дождь',storm:'Гроза! Возможны пожары и подтопления',fog:'Густой туман',snow:'Идёт снег, дороги скользкие'};news(T[w])}break}}G.wT=4+Math.floor(Math.random()*10)}
function envUpdate(dt){const h=hour();const a=(h-6)/12*Math.PI;const sy=Math.sin(a);const day=clamp(sy*1.6+0.15,0,1);nightF=clamp(0.35-sy*2.2,0,1);
 const cloud={clear:0,cloudy:0.45,rain:0.65,storm:0.8,fog:0.5,snow:0.55}[G.weather];
 const c=SKY_NIGHT.clone().lerp(SKY_DUSK,clamp(1-Math.abs(sy)*4,0,1)*(sy>-0.25?1:0)).lerp(SKY_DAY,clamp(sy*2,0,1));c.lerp(SKY_GREY.clone().multiplyScalar(0.3+0.7*day),cloud*0.7);
 if(flash>0){c.lerp(new THREE.Color(0xffffff),flash);flash-=dt*4}
 scene.background.copy(c);scene.fog.color.copy(c);const fogK=G.weather==='fog'?0.25:G.weather==='rain'||G.weather==='storm'||G.weather==='snow'?0.6:1;scene.fog.near=cam.d*0.8*fogK+5;scene.fog.far=cam.d*3.2*fogK+30;
 const t=camT;sun.position.set(t.x+Math.cos(a)*30,Math.max(4,sy*40),t.z+18);sun.target.position.set(t.x,0,t.z);sun.intensity=Math.max(0,sy)*2.4*(1-cloud*0.75)+0.02;
 sun.color.set(sy<0.3?0xffb27a:0xfff1d6);hemi.intensity=0.18+0.95*day*(1-cloud*0.35)+(flash>0?flash*2:0);hemi.color.set(nightF>0.5?0x6a7ab0:0xdff4ff);
 MAT.win.emissiveIntensity=nightF*0.95;MAT.glass.emissiveIntensity=nightF*0.45;MAT.glow.emissiveIntensity=0.25+nightF*1.4;
 if(G.weather==='storm'&&Math.random()<dt*0.25)flash=0.8;
 const pr=G.weather==='rain'||G.weather==='storm'?'rain':G.weather==='snow'?'snow':null;prec.visible=!!pr;
 if(pr){precMat.color.set(pr==='snow'?0xffffff:0xa8c8e8);precMat.size=pr==='snow'?0.09:0.05;const sp=pr==='snow'?2:14;const p=precGeo.attributes.position.array;
  for(let k=0;k<PRC;k++){p[k*3+1]-=sp*dt;if(pr==='snow')p[k*3]+=Math.sin(p[k*3+1]+k)*dt*0.3;if(p[k*3+1]<0){p[k*3+1]+=20}}precGeo.attributes.position.needsUpdate=true;prec.position.set(t.x,0,t.z)}
 const s=season();if(s!==lastSeason){lastSeason=s;buildTerrain();buildTrees();if(lastSeason>=0)news(['Пришла весна','Наступило лето','Наступила осень','Пришла зима: растёт потребность в отоплении'][s])}}
// ---------- камера ----------
const cam={d:30,az:0.8,el:0.85};const camT=new THREE.Vector3(-8,0,0);
function placeCam(){camera.position.set(camT.x+Math.sin(cam.az)*Math.cos(cam.el)*cam.d,Math.sin(cam.el)*cam.d,camT.z+Math.cos(cam.az)*Math.cos(cam.el)*cam.d);camera.lookAt(camT);
 const det=cam.d<70;for(const b of bld.values())if(b.obj)for(const c of b.obj.children)if(c.userData.layer==='win')c.visible=det||nightF>0.3}
function flyTo(i,j){const p=tpos(i,j);camT.set(p.x,0,p.z);cam.d=Math.min(cam.d,16)}
// ---------- оверлеи ----------
const ovData=new Uint8Array(N2*4);const ovTex=new THREE.DataTexture(ovData,N,N);ovTex.magFilter=THREE.NearestFilter;
const ovMesh=new THREE.Mesh(new THREE.PlaneGeometry(N,N),new THREE.MeshBasicMaterial({map:ovTex,transparent:true,depthWrite:false}));ovMesh.rotation.x=-Math.PI/2;ovMesh.position.y=0.09;ovMesh.visible=false;ovMesh.renderOrder=5;scene.add(ovMesh);
let overlay='none';const OV={none:'Обычный вид',traffic:'Пробки',poll:'Загрязнение',lv:'Стоимость земли',crime:'Безопасность',edu:'Образование',health:'Медицина',fire:'Пожарная защита',transit:'Общ. транспорт',pow:'Электричество',wat:'Водоснабжение'};
function updOverlay(){ovMesh.visible=overlay!=='none';if(!ovMesh.visible)return;const col=new THREE.Color();
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=idx(i,j);const o=(i+(N-1-j)*N)*4;let v=-1,good=true;
  if(overlay==='traffic'){if(G.road[k])v=Math.min(1,MAPS.traffic[k]);good=false}else if(overlay==='poll'){v=Math.min(1,MAPS.poll[k]);good=false}else if(overlay==='lv')v=MAPS.lv[k]/100;
  else if(overlay==='pow'||overlay==='wat'){const id=bAt[k];if(id){const b=bld.get(id);v=b.kind==='zone'?(b.fl[overlay]?1:0):1}}else v=Math.min(1,MAPS[overlay][k]);
  if(v<0||G.ter[k]===1){ovData[o+3]=0;continue}const q=good?v:1-v;col.setHSL(q*0.33,0.9,0.5);ovData[o]=col.r*255;ovData[o+1]=col.g*255;ovData[o+2]=col.b*255;ovData[o+3]=overlay==='traffic'?220:150}
 ovTex.flipY=false;ovTex.needsUpdate=true}
// ---------- интерфейс ----------
const thumbs={};
function makeThumbs(){const r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(120,96);r.outputColorSpace=THREE.SRGBColorSpace;
 const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xffffff,0x88aa66,1.4));const dl=new THREE.DirectionalLight(0xffffff,1.8);dl.position.set(3,6,4);sc.add(dl);MAT.glow.emissiveIntensity=0.4;
 const shot=(key,m)=>{sc.add(m);const bb=new THREE.Box3().setFromObject(m);const s=bb.getSize(new THREE.Vector3()),c=bb.getCenter(new THREE.Vector3());const R=Math.max(s.x,s.y,s.z);const cm=new THREE.PerspectiveCamera(30,1.25,0.01,100);cm.position.set(c.x+R*1.5,c.y+R*1.2,c.z+R*1.9);cm.lookAt(c);r.render(sc,cm);thumbs[key]=r.domElement.toDataURL();sc.remove(m)};
 for(const t in SERV)shot(t,servModel(t,7).build());for(const t of ['street','avenue','highway'])shot(t,roadModel({street:1,avenue:2,highway:3}[t],[true,false,true,false],false,true,false));
 const zc={R:['R',3,2],C:['C',2,1],O:['O',3,0],I:['I',2,0]};for(const z in zc)shot('z'+z,zoneModel(z,zc[z][1],zc[z][2],'eu',11).build());r.dispose()}
let tool=null;let curStyle=0;
function buildUI(){
 const cats=$('cats');cats.innerHTML='';for(const c of ['road','zone','pow','wat','util','safe','edu','tr','fun','adm']){const e=document.createElement('button');e.textContent=CATS[c];e.dataset.c=c;e.onclick=()=>{showCat(c)};cats.appendChild(e)}
 const ov=$('ovsel');ov.innerHTML='';for(const k in OV){const o=document.createElement('option');o.value=k;o.textContent=OV[k];ov.appendChild(o)}ov.onchange=()=>{overlay=ov.value;updOverlay()};
 document.querySelectorAll('#speed button').forEach(b=>b.onclick=()=>{G.speed=+b.dataset.s;uiTop()});
 $('mayorBtn').onclick=()=>openMayor('budget');$('statBtn').onclick=()=>openMayor('stats');$('closeTool').onclick=()=>setTool(null);
 showCat('road')}
let curCat='road';
function showCat(c){curCat=c;document.querySelectorAll('#cats button').forEach(b=>b.classList.toggle('on',b.dataset.c===c));const el=$('items');el.innerHTML='';
 const card=(key,name,price,onclick,thumb)=>{const d=document.createElement('div');d.className='card'+(tool&&tool.key===key?' sel':'');d.innerHTML='<img src="'+(thumb||thumbs[key]||'')+'"><b>'+name+'</b><i>'+price+'</i>';d.onclick=onclick;d.dataset.k=key;el.appendChild(d)};
 if(c==='road'){for(const t in ROADS)card(t,ROADS[t].name,fmt(cost(ROADS[t].cost))+'/кл',()=>setTool({kind:'road',key:t,type:{street:1,avenue:2,highway:3}[t]}));
  card('bull','Снос','',()=>setTool({kind:'bull',key:'bull'}),bullIcon())}
 else if(c==='zone'){for(const z in ZONES)card('z'+z,ZONES[z].name,'бесплатно',()=>setTool({kind:'zone',key:'z'+z,z}));card('unz','Убрать зону','',()=>setTool({kind:'zone',key:'unz',z:null}),bullIcon());
  const st=document.createElement('div');st.className='stylebox';st.innerHTML='<span>Стиль района:</span>';STYLE_KEYS.forEach((k,n)=>{const b=document.createElement('button');b.textContent=STYLES[k].name;b.className=n===curStyle?'on':'';b.onclick=()=>{curStyle=n;showCat('zone')};st.appendChild(b)});el.appendChild(st)}
 else for(const t in SERV){const d=SERV[t];if(d.cat!==c)continue;card(t,d.name,fmt(cost(d.cost)),()=>setTool({kind:'serv',key:t}))}}
function bullIcon(){const c=document.createElement('canvas');c.width=120;c.height=96;const g=c.getContext('2d');g.strokeStyle='#e0443a';g.lineWidth=10;g.beginPath();g.moveTo(35,25);g.lineTo(85,75);g.moveTo(85,25);g.lineTo(35,75);g.stroke();return c.toDataURL()}
function setTool(t){tool=t;ghost.visible=false;$('toolbar').style.display=t?'flex':'none';if(t){const d=t.kind==='serv'?SERV[t.key]:null;$('toolname').textContent=t.kind==='serv'?d.name+' · '+fmt(cost(d.cost))+' · '+d.desc:t.kind==='road'?ROADS[t.key].name+': тяни от клетки до клетки':t.kind==='zone'?(t.z?'Зона «'+ZONES[t.z].name+'», стиль '+STYLES[STYLE_KEYS[curStyle]].name+': выдели прямоугольник':'Убрать зону: выдели прямоугольник'):'Снос: выдели прямоугольник'}
 document.querySelectorAll('#items .card').forEach(c=>c.classList.toggle('sel',t&&c.dataset.k===t.key))}
function uiTop(){const S=G.stats;$('t-money').textContent=fmt(G.money);$('t-net').textContent=(S.income-S.expense>=0?'+':'')+fmt(S.income-S.expense)+'/день';$('t-net').className=S.income-S.expense>=0?'pos':'neg';
 $('t-pop').textContent=fmt(S.pop);$('t-appr').textContent=Math.round(G.approval)+'%';$('t-happy').textContent=Math.round(G.happy)+'%';
 const W={clear:'ясно',cloudy:'облачно',rain:'дождь',storm:'гроза',fog:'туман',snow:'снег'}[G.weather];$('t-date').textContent=dateStr()+' · '+String(Math.floor(hour())).padStart(2,'0')+':'+String(Math.floor(G.minutes%60/10)*10).padStart(2,'0')+' · '+W;
 document.querySelectorAll('#speed button').forEach(b=>b.classList.toggle('on',+b.dataset.s===G.speed));
 if(G.dem)for(const z of ['R','C','O','I']){const v=G.dem[z];const e=$('d'+z);e.style.height=Math.abs(v)/2+'%';e.style.background=v>=0?'#2fbf6b':'#e0443a';e.style.bottom=v>=0?'50%':(50-Math.abs(v)/2)+'%'}}
function uiLog(){const el=$('log');if(!el)return;el.innerHTML='';for(const e of G.log.slice(0,8)){const d=document.createElement('div');d.className='ev '+(e.open?'open ':'')+e.kind;d.innerHTML='<small>'+e.date+'</small>'+e.text;d.onclick=()=>flyTo(e.i,e.j);el.appendChild(d)}}
// мини-карта
const mm=document.createElement('canvas');
function drawMini(){const c=$('mini');if(!c)return;const g=c.getContext('2d');const s=c.width/N;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=idx(i,j);let col=G.ter[k]===1?'#3f8fc8':G.ter[k]===2?'#4a7a3a':G.tree[k]?'#5fa04a':'#86c766';
  if(G.zone[k])col=['','#9be39f','#9cc9f5','#a0e6ef','#f7d98a'][G.zone[k]];if(G.road[k])col=['','#7a7f86','#5a5f66','#3a3f46'][G.road[k]];
  const id=bAt[k];if(id){const b=bld.get(id);col=b.ruin?'#3a3532':b.abandoned?'#888':b.kind==='serv'?'#e8e3d8':['','#2e9e4a','#2b6fd0','#0098a8','#d69a1a']['_RCOI'.indexOf(b.zone)]}g.fillStyle=col;g.fillRect(i*s,j*s,s+0.5,s+0.5)}
 for(const e of G.log)if(e.open){g.fillStyle='#ff3030';g.fillRect(e.i*s-2,e.j*s-2,5,5)}
 g.strokeStyle='#fff';g.lineWidth=2;const ci=(camT.x+N/2)*s,cj=(camT.z+N/2)*s,r=cam.d*0.6*s;g.strokeRect(ci-r,cj-r*0.7,r*2,r*1.4)}
// окно мэрии
function openMayor(tab){const m=$('mayor');m.style.display='block';const tabs={budget:'Бюджет и налоги',laws:'Законы',polls:'Опросы и выборы',stats:'Статистика',news:'Новости'};
 let h='<div class="mtabs">'+Object.keys(tabs).map(k=>'<button data-t="'+k+'" class="'+(k===tab?'on':'')+'">'+tabs[k]+'</button>').join('')+'<button class="x" data-t="close">Закрыть</button></div><div class="mbody">';const S=G.stats;
 if(tab==='budget'){h+='<p>Доход: <b>'+fmt(S.income)+'</b>/день · Расходы: <b>'+fmt(S.expense)+'</b>/день · Инфляция: '+G.infl.toFixed(1)+'% · Индекс цен: '+G.priceIndex.toFixed(2)+'</p>';
  h+='<p>Экспорт: '+fmt(S.exportV*24)+' · Импорт: '+fmt(S.importV*24)+' · Туристы: '+fmt(S.tourists)+' · Безработица: '+S.unemp.toFixed(1)+'%</p><h4>Налоги</h4>';
  for(const z of ['R','C','O','I'])h+='<label>'+ZONES[z].name+' <input type="range" min="0" max="25" value="'+G.tax[z]+'" data-tax="'+z+'"><span>'+G.tax[z]+'%</span></label>';
  h+='<h4>Финансирование служб</h4>';for(const c of ['pow','wat','util','safe','edu','tr','fun','adm'])h+='<label>'+CATS[c]+' <input type="range" min="50" max="150" step="5" value="'+G.bud[c]+'" data-bud="'+c+'"><span>'+G.bud[c]+'%</span></label>';
  h+='<label>Стоимость проезда <input type="range" min="0" max="5" value="'+G.fare+'" data-fare="1"><span>'+G.fare+'</span></label>'}
 else if(tab==='laws'){const hall=[...bld.values()].some(b=>b.type==='hall'&&!b.ruin);if(!hall)h+='<p class="warn">Постройте мэрию (раздел «Мэрия»), чтобы принимать законы.</p>';
  for(const k in LAWS)h+='<label class="law"><input type="checkbox" data-law="'+k+'" '+(G.laws[k]?'checked':'')+' '+(hall?'':'disabled')+'> <b>'+LAWS[k].name+'</b><br><small>'+LAWS[k].desc+(LAWS[k].cost?' · '+fmt(LAWS[k].cost*G.priceIndex)+'/день':'')+'</small></label>'}
 else if(tab==='polls'){const days=G.nextElection-G.day;h+='<p>Рейтинг доверия: <b>'+Math.round(G.approval)+'%</b> · Счастье жителей: <b>'+Math.round(G.happy)+'%</b></p><p>Выборы мэра через <b>'+days+'</b> дн. Для победы нужен рейтинг от 50%.</p><h4>Жители недовольны</h4>';
  for(const [a,b] of complaints().slice(0,7))h+='<div class="bar"><span>'+a+'</span><i style="width:'+b+'%"></i><em>'+b+'%</em></div>'}
 else if(tab==='stats'){h+='<canvas id="gr" width="640" height="300"></canvas><p class="legend"><span style="color:#2f6fe0">Население</span> · <span style="color:#2fbf6b">Бюджет</span> · <span style="color:#f0a030">Рейтинг</span> · <span style="color:#e0443a">Безработица</span></p>'}
 else if(tab==='news'){for(const n of G.news)h+='<div class="news"><small>'+n.d+'</small> '+n.t+'</div>'}
 h+='</div>';m.innerHTML=h;
 m.querySelectorAll('.mtabs button').forEach(b=>b.onclick=()=>b.dataset.t==='close'?m.style.display='none':openMayor(b.dataset.t));
 m.querySelectorAll('input[data-tax]').forEach(e=>e.oninput=()=>{G.tax[e.dataset.tax]=+e.value;e.nextSibling.textContent=e.value+'%'});
 m.querySelectorAll('input[data-bud]').forEach(e=>e.oninput=()=>{G.bud[e.dataset.bud]=+e.value;e.nextSibling.textContent=e.value+'%';dirty=true});
 m.querySelectorAll('input[data-fare]').forEach(e=>e.oninput=()=>{G.fare=+e.value;e.nextSibling.textContent=e.value});
 m.querySelectorAll('input[data-law]').forEach(e=>e.onchange=()=>{G.laws[e.dataset.law]=e.checked;dirty=true;news((e.checked?'Принят закон: ':'Отменён закон: ')+LAWS[e.dataset.law].name)});
 if(tab==='stats')drawGraph()}
function drawGraph(){const c=$('gr');if(!c)return;const g=c.getContext('2d');g.fillStyle='#f4f6fa';g.fillRect(0,0,c.width,c.height);const H=G.hist;
 const line=(arr,col,max)=>{if(arr.length<2)return;g.strokeStyle=col;g.lineWidth=2.5;g.beginPath();arr.forEach((v,k)=>{const x=10+k/(arr.length-1)*(c.width-20),y=c.height-10-(v/(max||1))*(c.height-20);k?g.lineTo(x,y):g.moveTo(x,y)});g.stroke()};
 line(H.pop,'#2f6fe0',Math.max(...H.pop,1));line(H.money.map(v=>Math.max(0,v)),'#2fbf6b',Math.max(...H.money,1));line(H.appr,'#f0a030',100);line(H.unemp,'#e0443a',50)}
// информационная панель
function showInfo(b){const p=$('info');p.style.display='block';const k=idx(b.i,b.j);let h='<h3>'+bname(b)+'</h3>';
 if(b.kind==='zone'){h+='<p>'+ZONES[b.zone].name+' зона · уровень '+b.lvl+' · стиль: '+STYLES[STYLE_KEYS[b.st]].name+(b.abandoned?' · <span class="warn">заброшено</span>':'')+(b.ruin?' · <span class="warn">руины</span>':'')+(b.flood?' · <span class="warn">подтоплено</span>':'')+'</p>';
  h+=b.zone==='R'?'<p>Жителей: <b>'+Math.round(b.pop)+'</b> из '+ZCAP.R[b.lvl-1]+' · счастье '+Math.round(b.happy||0)+'%</p>':'<p>Работников: <b>'+Math.round(b.workers||0)+'</b> из '+ZCAP[b.zone][b.lvl-1]+(b.loss>30?' · <span class="warn">убыточно</span>':' · прибыльно')+'</p>';
  const F=b.fl;h+='<p class="util">'+[['pow','Свет'],['wat','Вода'],['sew','Канализация'],['trash','Мусор'],['heat','Отопление'],['gasv','Газ'],['netv','Интернет']].map(([u,n])=>'<span class="'+(F[u]?'ok':'no')+'">'+n+'</span>').join('')+'</p>';
  h+='<p>Стоимость земли: '+Math.round(MAPS.lv[k])+' · загрязнение: '+Math.round(Math.min(1,MAPS.poll[k])*100)+'% · пробки рядом: '+Math.round(Math.min(1,MAPS.traffic[nearestRoad(b.i,b.j)]||0)*100)+'%</p>';
  const n=Math.min(6,b.zone==='R'?Math.round(b.pop):Math.round(b.workers||0));if(n>0){h+='<h4>'+(b.zone==='R'?'Жители':'Сотрудники')+'</h4><table>';const ed=MAPS.edu[k];
   for(let q=0;q<n;q++){const P=person(b.seed+q*101,Math.min(2.6,ed*2+0.5));h+='<tr><td>'+P.name+', '+P.age+'</td><td>'+P.job+'</td><td>'+P.edu+'</td><td>'+(P.inc?fmt(P.inc*G.priceIndex)+' ₽':'')+'</td><td>'+P.sat+'%</td></tr>'}h+='</table>'}}
 else{const d=SERV[b.type];h+='<p>'+d.desc+'</p><p>Содержание: '+fmt(d.up*G.priceIndex)+'/день · финансирование '+G.bud[d.cat]+'%'+(b.broken?' · <span class="warn">авария</span>':'')+'</p>';
  const out=[['pow','Энергия'],['wat','Вода'],['sew','Канализация'],['trash','Мусор'],['heat','Тепло'],['gasv','Газ'],['netv','Интернет']].filter(([u])=>d[u]).map(([u,n])=>n+' +'+d[u]);if(out.length)h+='<p>'+out.join(' · ')+'</p>';
  if(d.rad)h+='<p>Радиус обслуживания: '+d.rad+' клеток</p>';if(d.veh)h+='<p>Машин в работе: '+vehs.filter(v=>v.task&&(v.task.from===b.id||v.task.home===nearestRoad(b.i,b.j,b.w,b.h))).length+'</p>';
  if(!perimeterRoad(b).length)h+='<p class="warn">Нет подъезда по дороге</p>'}
 h+='<div class="row"><button id="bdel">Снести</button><button id="bclose">Закрыть</button></div>';p.innerHTML=h;
 $('bdel').onclick=()=>{removeB(b);p.style.display='none'};$('bclose').onclick=()=>p.style.display='none'}
function showVeh(v){const p=$('info');p.style.display='block';const n={car:'Легковой автомобиль',truck:'Грузовик',taxi:'Такси',bus:'Автобус',tram:'Трамвай',police:'Полиция',fire:'Пожарная машина',amb:'Скорая помощь',garbage:'Мусоровоз',repair:'Аварийная бригада'}[v.type];
 const left=v.p.length-1-v.k;p.innerHTML='<h3>'+n+'</h3><p>'+(v.task&&v.task.duty?'Едет на вызов: '+v.task.ev.text:v.task&&v.task.loop?'Работает на маршруте':'Поездка жителя')+'</p><p>До цели: '+left+' кв. · '+(v.wait>1?'стоит в пробке':'в движении')+'</p><div class="row"><button id="bclose">Закрыть</button></div>';$('bclose').onclick=()=>p.style.display='none'}
// ---------- зоны (подсветка) ----------
const zData=new Uint8Array(N2*4);const zTex=new THREE.DataTexture(zData,N,N);zTex.magFilter=THREE.NearestFilter;
const zMesh=new THREE.Mesh(new THREE.PlaneGeometry(N,N),new THREE.MeshBasicMaterial({map:zTex,transparent:true,depthWrite:false}));zMesh.rotation.x=-Math.PI/2;zMesh.position.y=0.015;zMesh.renderOrder=2;scene.add(zMesh);
function updZones(){const c=new THREE.Color();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=idx(i,j),o=(i+(N-1-j)*N)*4;const z=G.zone[k];if(!z||bAt[k]||G.road[k]){zData[o+3]=0;continue}c.set(ZONES['_RCOI'[z]].color);zData[o]=c.r*255;zData[o+1]=c.g*255;zData[o+2]=c.b*255;zData[o+3]=tool&&tool.kind==='zone'?150:80}zTex.needsUpdate=true}
// ---------- превью инструментов ----------
const ghost=new THREE.Mesh(new THREE.BoxGeometry(1,0.3,1),new THREE.MeshBasicMaterial({color:0x2fbf6b,transparent:true,opacity:0.45,depthWrite:false}));ghost.visible=false;scene.add(ghost);
const PV=new THREE.InstancedMesh(new THREE.BoxGeometry(0.96,0.06,0.96),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.55,depthWrite:false}),N*4);PV.count=0;scene.add(PV);
function linePath(a,b){const r=[];let [i,j]=a;const [bi,bj]=b;const sx=Math.sign(bi-i),sz=Math.sign(bj-j);r.push([i,j]);while(i!==bi){i+=sx;r.push([i,j])}while(j!==bj){j+=sz;r.push([i,j])}return r}
function rectTiles(a,b){const r=[];for(let i=Math.min(a[0],b[0]);i<=Math.max(a[0],b[0]);i++)for(let j=Math.min(a[1],b[1]);j<=Math.max(a[1],b[1]);j++)r.push([i,j]);return r}
function previewTiles(tiles,okf){let n=0;const m=new THREE.Matrix4();const c=new THREE.Color();for(const [i,j] of tiles){if(!inb(i,j)||n>=N*4)continue;const p=tpos(i,j);m.makeTranslation(p.x,0.06,p.z);PV.setMatrixAt(n,m);PV.setColorAt(n,c.set(okf(i,j)?0x2fbf6b:0xe0443a));n++}PV.count=n;PV.instanceMatrix.needsUpdate=true;if(PV.instanceColor)PV.instanceColor.needsUpdate=true}
function roadOk(i,j,t){const k=idx(i,j);return inb(i,j)&&G.ter[k]!==2&&!bAt[k]&&(G.road[k]<t)}
function roadCost(i,j,t){const k=idx(i,j);const base=ROADS[['','street','avenue','highway'][t]].cost-(G.road[k]?ROADS[['','street','avenue','highway'][G.road[k]]].cost:0);return cost(base*(G.ter[k]===1?3:1)+(G.tree[k]?10:0))}
function applyTool(a,b){if(!tool)return;
 if(tool.kind==='road'){const L=linePath(a,b).filter(([i,j])=>roadOk(i,j,tool.type));let tot=0;for(const [i,j] of L)tot+=roadCost(i,j,tool.type);if(tot>G.money){toast('Не хватает денег: нужно '+fmt(tot));return}
  G.money-=tot;for(const [i,j] of L){const k=idx(i,j);G.road[k]=tool.type;G.tree[k]=0;G.zone[k]=0}for(const [i,j] of L)redrawAround(i,j);buildTrees();dirty=true;sfx(380);refreshLists()}
 else if(tool.kind==='zone'){for(const [i,j] of rectTiles(a,b)){const k=idx(i,j);if(G.ter[k]!==0||G.road[k])continue;if(tool.z){if(bAt[k]&&G.zone[k]!==' RCOI'.indexOf(tool.z))continue;G.zone[k]=' RCOI'.indexOf(tool.z);G.style[k]=curStyle}else{G.zone[k]=0;const id=bAt[k];if(id&&bld.get(id).kind==='zone')removeB(bld.get(id))}}updZones();sfx(500)}
 else if(tool.kind==='bull'){let tr=false;for(const [i,j] of rectTiles(a,b)){if(!inb(i,j))continue;const k=idx(i,j);const id=bAt[k];if(id){removeB(bld.get(id))}if(G.road[k]){G.road[k]=0;closed[k]=0;blocked[k]=0;redrawAround(i,j)}if(G.tree[k]){G.tree[k]=0;tr=true;G.money-=cost(5)}}if(tr)buildTrees();updZones();dirty=true;sfx(160);refreshLists()}}
function placeServ(i,j){const d=SERV[tool.key];if(!canPlace(i,j,d.w,d.h,d.needWater)){toast(d.needWater?'Нужна свободная клетка у воды':'Здесь нельзя строить');return}
 if(d.unique&&[...bld.values()].some(b=>b.type===tool.key)){toast('Мэрия уже построена');return}const c=cost(d.cost);if(G.money<c){toast('Не хватает денег');return}G.money-=c;
 const b=addB({kind:'serv',type:tool.key,i,j,w:d.w,h:d.h});for(const k of footprint(b))G.zone[k]=0;buildTrees();updZones();sfx(520);news('Построено: '+d.name);if(!perimeterRoad(b).length)toast('Подведи дорогу к зданию, иначе оно не работает');refreshLists()}
function toast(t){const e=$('toast');e.textContent=t;e.style.display='block';clearTimeout(e._t);e._t=setTimeout(()=>e.style.display='none',2200)}
function sfx(f){window.YG&&YG.sfx(f,0.07,'triangle',0.07)}
// ---------- ввод ----------
const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),v2=new THREE.Vector2();
function ground(x,y){v2.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);ray.setFromCamera(v2,camera);const p=new THREE.Vector3();return ray.ray.intersectPlane(plane,p)?p:null}
function tileAt(x,y){const p=ground(x,y);return p?[Math.floor(p.x+N/2),Math.floor(p.z+N/2)]:null}
const cv=renderer.domElement;const ptr=new Map();let drag=null,start=null,moved=false,pin=null;
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button});moved=false;
 if(ptr.size===2){const [a,b]=[...ptr.values()];pin={d:Math.hypot(a.x-b.x,a.y-b.y),ang:Math.atan2(b.y-a.y,b.x-a.x),cy:(a.y+b.y)/2,cd:cam.d,az:cam.az,el:cam.el};start=null;PV.count=0;return}
 if(e.button===2||e.button===1){drag={mode:e.button===2?'rot':'pan',x:e.clientX,y:e.clientY};return}
 start=tileAt(e.clientX,e.clientY);drag={mode:tool&&tool.kind!=='serv'?'tool':'pan',x:e.clientX,y:e.clientY}});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);const t=tileAt(e.clientX,e.clientY);
 if(tool&&tool.kind==='serv'&&t){const d=SERV[tool.key];ghost.visible=true;ghost.scale.set(d.w,1,d.h);ghost.position.set(t[0]-N/2+d.w/2,0.15,t[1]-N/2+d.h/2);ghost.material.color.set(canPlace(t[0],t[1],d.w,d.h,d.needWater)?0x2fbf6b:0xe0443a)}
 if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;if(Math.abs(e.clientX-(drag?drag.x:0))+Math.abs(e.clientY-(drag?drag.y:0))>6)moved=true;
 if(ptr.size===2&&pin){const [a,b]=[...ptr.values()];const d=Math.hypot(a.x-b.x,a.y-b.y),ang=Math.atan2(b.y-a.y,b.x-a.x),cy=(a.y+b.y)/2;cam.d=clamp(pin.cd*pin.d/Math.max(20,d),4,95);cam.az=pin.az-(ang-pin.ang);cam.el=clamp(pin.el+(cy-pin.cy)*0.004,0.22,1.45);return}
 if(!drag)return;
 if(drag.mode==='rot'){cam.az-=dx*0.006;cam.el=clamp(cam.el+dy*0.004,0.22,1.45)}
 else if(drag.mode==='pan'){const p1=ground(e.clientX-dx,e.clientY-dy),p2=ground(e.clientX,e.clientY);if(p1&&p2){camT.x=clamp(camT.x+p1.x-p2.x,-N/2,N/2);camT.z=clamp(camT.z+p1.z-p2.z,-N/2,N/2)}}
 else if(drag.mode==='tool'&&start&&t){if(tool.kind==='road')previewTiles(linePath(start,t),(i,j)=>roadOk(i,j,tool.type));else previewTiles(rectTiles(start,t),(i,j)=>inb(i,j)&&G.ter[idx(i,j)]===0)}});
const up=e=>{const p=ptr.get(e.pointerId);ptr.delete(e.pointerId);if(pin){if(ptr.size<2)pin=null;drag=null;return}if(!drag)return;const t=tileAt(e.clientX,e.clientY);
 if(drag.mode==='tool'&&start&&t){applyTool(start,t);PV.count=0}
 else if(drag.mode==='pan'&&!moved&&t){if(tool&&tool.kind==='serv')placeServ(t[0],t[1]);else if(!tool)pick(e.clientX,e.clientY,t)}
 drag=null;start=null};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>{ptr.delete(e.pointerId);drag=null;pin=null;PV.count=0});
cv.addEventListener('wheel',e=>{cam.d=clamp(cam.d*(e.deltaY>0?1.12:0.89),4,95)},{passive:true});
function pick(x,y,t){const p=ground(x,y);if(p){let best=null,bd=0.25;for(const v of vehs){if(!v.pos)continue;const d=Math.hypot(v.pos[0]-p.x,v.pos[1]-p.z);if(d<bd){bd=d;best=v}}if(best){showVeh(best);return}}
 v2.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);ray.setFromCamera(v2,camera);const objs=[];for(const b of bld.values())if(b.obj)objs.push(b.obj);const hit=ray.intersectObjects(objs,true)[0];
 if(hit){let o=hit.object;while(o&&!o.userData.bid)o=o.parent;if(o){showInfo(bld.get(o.userData.bid));sfx(600);return}}const id=inb(...t)?bAt[idx(...t)]:0;if(id){showInfo(bld.get(id));return}$('info').style.display='none'}
const keys=new Set();
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;keys.add(e.code);if(e.code==='Escape'){setTool(null);$('info').style.display='none';$('mayor').style.display='none'}
 if(e.code==='Space'){G.speed=G.speed?0:1;e.preventDefault()}if(e.code==='Digit1')G.speed=1;if(e.code==='Digit2')G.speed=2;if(e.code==='Digit3')G.speed=3;if(e.code==='Digit0')G.speed=0});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
function keyCam(dt){let f=0,r=0;if(keys.has('KeyW')||keys.has('ArrowUp'))f++;if(keys.has('KeyS')||keys.has('ArrowDown'))f--;if(keys.has('KeyD')||keys.has('ArrowRight'))r++;if(keys.has('KeyA')||keys.has('ArrowLeft'))r--;
 if(keys.has('KeyQ'))cam.az+=dt*1.5;if(keys.has('KeyE'))cam.az-=dt*1.5;if(keys.has('KeyR'))cam.el=clamp(cam.el+dt,0.22,1.45);if(keys.has('KeyF'))cam.el=clamp(cam.el-dt,0.22,1.45);
 if(keys.has('Equal'))cam.d=clamp(cam.d*(1-dt),4,95);if(keys.has('Minus'))cam.d=clamp(cam.d*(1+dt),4,95);
 if(f||r){const s=cam.d*0.7*dt;const fx=-Math.sin(cam.az),fz=-Math.cos(cam.az);camT.x=clamp(camT.x+(fx*f-fz*r)*s,-N/2,N/2);camT.z=clamp(camT.z+(fz*f+fx*r)*s,-N/2,N/2)}}
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});
$('mini').addEventListener('pointerdown',e=>{const r=e.target.getBoundingClientRect();camT.x=(e.clientX-r.left)/r.width*N-N/2;camT.z=(e.clientY-r.top)/r.height*N-N/2});
// ---------- сохранение ----------
function save(){try{const o={v:1,G:Object.assign({},G,{ter:Array.from(G.ter),hh:Array.from(G.hh),ore:Array.from(G.ore),tree:Array.from(G.tree),road:Array.from(G.road),zone:Array.from(G.zone),style:Array.from(G.style),log:[]}),
  B:[...bld.values()].map(b=>({id:b.id,kind:b.kind,zone:b.zone,type:b.type,i:b.i,j:b.j,w:b.w,h:b.h,lvl:b.lvl,form:b.form,st:b.st,seed:b.seed,pop:b.pop,abandoned:b.abandoned,ruin:b.ruin})),nextId};YG.set('mega',o)}catch(e){console.warn(e)}}
function load(){const o=YG.get('mega',null);if(!o||!o.G)return false;G=o.G;for(const k of ['ter','ore','tree','road','zone','style'])G[k]=Uint8Array.from(o.G[k]);G.hh=Float32Array.from(o.G.hh);G.log=[];nextId=o.nextId||1;
 for(const b of o.B){const x=Object.assign({workers:0,lack:0,loss:0,age:0,fl:{}},b);bld.set(x.id,x);for(const k of footprint(x))bAt[k]=x.id}return true}
// ---------- главный цикл ----------
const clock=new THREE.Clock();let uiT=0,miniT=0,lastHour=-1,lastDay=-1,started=false;
function daily(){const H=G.hist;H.pop.push(G.stats.pop);H.money.push(Math.round(G.money));H.appr.push(Math.round(G.approval));H.unemp.push(Math.round(G.stats.unemp));for(const k in H)if(H[k].length>120)H[k].shift();
 G.infl=clamp(2+(G.stats.unemp<5?3:0)+(G.money>500000?1.5:0)-(G.stats.unemp>15?2:0)+(Math.random()-0.5),0.5,12);G.priceIndex*=1+G.infl/100/48;
 if(G.day>=G.nextElection){G.electionCount++;G.nextElection=G.day+96;const win=G.approval>=50;news(win?'Выборы: мэр переизбран с результатом '+Math.round(G.approval)+'%':'Выборы проиграны: рейтинг всего '+Math.round(G.approval)+'%');
  modal(win?'Вы переизбраны!':'Выборы проиграны',win?'Жители доверяют вам ещё на 2 года. Бонус в бюджет: '+fmt(20000*G.priceIndex):'Городской совет урезал бюджет на 20%. Поднимите рейтинг до следующих выборов.');if(win)G.money+=20000*G.priceIndex;else G.money*=0.8}
 save()}
function modal(t,b){const m=$('mayor');m.style.display='block';m.innerHTML='<div class="mbody"><h3>'+t+'</h3><p>'+b+'</p><button class="big" id="mok">Продолжить</button></div>';$('mok').onclick=()=>m.style.display='none'}
function loop(){requestAnimationFrame(loop);const dt=Math.min(0.05,clock.getDelta());rtSpeed=[0,1,3,10][G.speed];
 if(!paused){G.minutes+=dt*3*rtSpeed;const hNow=Math.floor(G.minutes/60);if(hNow!==lastHour){lastHour=hNow;G.day=1+Math.floor(G.minutes/DAY);hourly();weatherStep();if(hNow%2===0){refreshLists();fleets()}if(overlay!=='none')updOverlay();if(G.day!==lastDay){if(lastDay>0)daily();lastDay=G.day}}
  trips(dt);updVehicles(dt);updMovers(dt);updPeds(dt);updParticles(dt);for(const s of spinners)s.o.rotation.z+=dt*2.5*Math.max(0.3,rtSpeed*0.5)}
 keyCam(dt);envUpdate(dt);placeCam();
 const pulse=1+0.15*Math.sin(performance.now()/200);markers.children.forEach(s=>s.scale.setScalar(Math.min(2.2,0.6+cam.d*0.03)*pulse));
 uiT+=dt;if(uiT>0.25){uiT=0;uiTop()}miniT+=dt;if(miniT>1){miniT=0;drawMini()}
 renderer.render(scene,camera)}
let paused=false;window.YG&&YG.on('pause',()=>paused=true);window.YG&&YG.on('resume',()=>paused=false);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G)save()});
function initWorld(){for(let j=0;j<N;j++)for(let i=0;i<N;i++)if(G.road[idx(i,j)])drawRoad(i,j);for(const b of bld.values())drawB(b);buildTerrain();buildTrees();buildOre();updZones();recompute();refreshLists();lastSeason=season()}
$('newgame').onclick=()=>{if(!confirm('Начать новый город? Текущий будет удалён.'))return;YG.set('mega',null);location.reload()};
(window.YG?YG.init():Promise.resolve()).then(()=>{if(!load())newGame(Math.floor(Math.random()*1e6));lastDay=G.day;initWorld();makeThumbs();buildUI();hourly();uiTop();uiLog();
 if(!G.log.length)news('Добро пожаловать, мэр! Трасса уже подходит к городу с запада. Проложи улицы, нарисуй зоны, построй электростанцию и водокачку.');
 $('ld').remove();loop();window.YG&&YG.ready();window.YG&&YG.gameplay(true);
 window.__mega={G,bld,vehs,MAPS,setTool,applyTool,placeServ,cam,camT,hourly,recompute,refreshLists,fleets,get tool(){return tool},set toolv(t){tool=t}}});
