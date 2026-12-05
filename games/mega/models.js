// ===== Мегаполис: процедурные 3D-модели (слитая геометрия, 3 слоя: корпус, окна, свечение) =====
import * as THREE from './three.module.min.js';
import {mergeGeometries} from './BufferGeometryUtils.js';
import {STYLES,STYLE_KEYS,rng} from './data.js';
export const MAT={
 body:new THREE.MeshLambertMaterial({vertexColors:true}),
 win:new THREE.MeshPhongMaterial({color:0x2a3a4c,emissive:0xffcf7a,emissiveIntensity:0,shininess:80,specular:0x8899aa}),
 glow:new THREE.MeshLambertMaterial({color:0xfff2c0,emissive:0xffe6a0,emissiveIntensity:0}),
 glass:new THREE.MeshPhongMaterial({color:0x6f9cc4,emissive:0xffd890,emissiveIntensity:0,shininess:120,specular:0xddeeff})};
const C=new THREE.Color();
function paint(g,col){const n=g.attributes.position.count;const a=new Float32Array(n*3);C.set(col);for(let k=0;k<n;k++){a[k*3]=C.r;a[k*3+1]=C.g;a[k*3+2]=C.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),V=new THREE.Vector3(),S1=new THREE.Vector3(1,1,1);
export class B{constructor(){this.L={body:[],win:[],glow:[],glass:[]}}
 put(layer,g,col,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){g=g.index?g:g;if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
  if(layer==='body')paint(g,col);else{g.deleteAttribute&&g.attributes.color&&g.deleteAttribute('color')}
  E.set(rx,ry,rz);Q.setFromEuler(E);M4.compose(V.set(x,y,z),Q,new THREE.Vector3(sx,sy,sz));g.applyMatrix4(M4);this.L[layer].push(g);return this}
 box(w,h,d,col,x=0,y=0,z=0,ry=0,layer='body'){return this.put(layer,new THREE.BoxGeometry(w,h,d),col,x,y+h/2,z,0,ry)}
 cyl(r1,r2,h,col,x=0,y=0,z=0,seg=10,layer='body'){return this.put(layer,new THREE.CylinderGeometry(r1,r2,h,seg),col,x,y+h/2,z)}
 cone(r,h,col,x=0,y=0,z=0,seg=8,ry=0,layer='body'){return this.put(layer,new THREE.ConeGeometry(r,h,seg),col,x,y+h/2,z,0,ry)}
 sph(r,col,x=0,y=0,z=0,half=false,layer='body'){return this.put(layer,new THREE.SphereGeometry(r,12,8,0,Math.PI*2,0,half?Math.PI/2:Math.PI),col,x,y,z)}
 // треугольная крыша (призма) вдоль оси X
 gable(w,h,d,col,x=0,y=0,z=0,ry=0){const g=new THREE.CylinderGeometry(1,1,1,3,1);g.rotateZ(Math.PI/2);g.rotateX(-Math.PI/2);// треугольная призма вдоль X, конёк вверх
  return this.put('body',g,col,x,y+h*0.5,z,0,ry,0,w,h,d*0.58)}
 hip(w,h,d,col,x=0,y=0,z=0,ry=0){return this.put('body',new THREE.ConeGeometry(0.71,1,4),col,x,y+h/2,z,0,ry+Math.PI/4,0,w,h,d)}
 // окна-ленты на 4 гранях
 strips(w,d,y0,floors,fh,x=0,z=0,ry=0,layer='win'){for(let f=0;f<floors;f++){const y=y0+f*fh+fh*0.35;this.put(layer,new THREE.BoxGeometry(w+0.012,fh*0.42,d+0.012),0,x,y+fh*0.21,z,0,ry)}return this}
 // сетка окон на передней (+z) и боковой (+x) гранях
 grid(w,d,y0,floors,fh,cols,x=0,z=0,ry=0){const cw=w/cols;const g=[];for(let f=0;f<floors;f++)for(let c=0;c<cols;c++){
   const wx=-w/2+cw*(c+0.5);const y=y0+f*fh+fh*0.3;const gm=new THREE.BoxGeometry(cw*0.5,fh*0.45,0.02);gm.translate(wx,y+fh*0.22,d/2+0.005);g.push(gm);
   const gm2=new THREE.BoxGeometry(cw*0.5,fh*0.45,0.02);gm2.translate(wx,y+fh*0.22,-d/2-0.005);g.push(gm2)}
  const cd=d/cols;for(let f=0;f<floors;f++)for(let c=0;c<cols;c++){const wz=-d/2+cd*(c+0.5);const y=y0+f*fh+fh*0.3;const gm=new THREE.BoxGeometry(0.02,fh*0.45,cd*0.5);gm.translate(w/2+0.005,y+fh*0.22,wz);g.push(gm);
   const gm2=new THREE.BoxGeometry(0.02,fh*0.45,cd*0.5);gm2.translate(-w/2-0.005,y+fh*0.22,wz);g.push(gm2)}
  if(g.length){const m=mergeGeometries(g);E.set(0,ry,0);Q.setFromEuler(E);M4.compose(V.set(x,0,z),Q,S1);m.applyMatrix4(M4);m.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(m.attributes.position.count*2),2));this.L.win.push(m)}return this}
 tree(x,z,s=1,col=0x3f9a3a){this.cyl(0.03*s,0.045*s,0.18*s,0x6b4a2a,x,0,z,5);this.cone(0.17*s,0.42*s,col,x,0.14*s,z,7);return this}
 build(){const grp=new THREE.Group();for(const k of ['body','win','glow','glass']){const L=this.L[k];if(!L.length)continue;
   const gs=L.map(g=>{g=g.index?g.toNonIndexed():g;if(k==='body'){}else if(g.attributes.color)g.deleteAttribute('color');return g});
   const m=new THREE.Mesh(mergeGeometries(gs),MAT[k]);m.castShadow=k==='body';m.receiveShadow=k==='body';m.matrixAutoUpdate=false;m.userData.layer=k;grp.add(m)}
  return grp}}
const pick=(a,r)=>a[Math.floor(r()*a.length)];
// ---------- крыши по стилю ----------
function roof(b,st,w,d,y,r,col){const S=STYLES[st];col=col||pick(S.roofs,r);
 if(st==='eu'||st==='us'){b.gable(w*1.08,w*0.42,d*1.08,col,0,y,0);if(st==='eu'&&r()<0.7)b.box(0.07,0.18,0.07,0x8a5a4a,w*0.25,y+0.05,-d*0.15)}
 else if(st==='sc')b.gable(w*1.06,w*0.62,d*1.06,col,0,y,0);
 else if(st==='ru'){b.gable(w*1.1,w*0.45,d*1.1,col,0,y,0);b.box(w*0.18,0.06,0.02,0xffffff,0,y+w*0.28,d*0.55)}
 else if(st==='as'){b.hip(w*1.35,0.12,d*1.35,col,0,y,0);b.hip(w*0.95,0.22,d*0.95,col,0,y+0.1,0)}
 else if(st==='me'){b.box(w*1.02,0.06,d*1.02,S.trim,0,y,0);if(r()<0.6)b.sph(Math.min(w,d)*0.28,pick([0x2f7f9a,0xd9c49a,0xc9a45a],r),0,y+0.04,0,true)}
 else if(st==='fu'){b.cyl(w*0.45,w*0.5,0.06,0x9fe3e0,0,y,0,16);b.box(w*0.6,0.03,0.02,0x34d1c9,0,y+0.06,0,0,'glow')}}
// ---------- зональные здания ----------
export function zoneModel(zone,lvl,form,st,seed){const r=rng(seed);const S=STYLES[st];const b=new B();const wall=pick(S.walls,r),trim=S.trim;
 const FH=0.17;
 if(zone==='R'){
  if(lvl===1){
   if(st==='fu'){b.cyl(0.3,0.32,0.34,wall,0,0,0,18);b.sph(0.3,wall,0,0.34,0,true);b.box(0.5,0.04,0.02,0x34d1c9,0,0.2,0.31,0,'glow');b.grid(0.4,0.4,0.05,1,0.3,2);return b}
   if(st==='me'){const w=0.6,h=0.36;b.box(w,h,0.55,wall);b.box(w*0.5,0.22,0.4,wall,0.18,h,0.0);roof(b,st,w,0.55,h,r);b.box(0.12,0.2,0.02,0x6a4a2a,0,0,0.28);b.grid(w,0.55,0.08,1,0.3,2);return b}
   const w=form===2?0.8:0.56,d=0.5,h=0.3+(form===1?0.08:0)+(st==='sc'?0.06:0);
   b.box(w,h,d,st==='ru'&&form!==2?0x8b5a2b:wall);roof(b,st,w,d,h,r);b.grid(w,d,0.02,1,0.28,form===2?4:2);b.box(0.11,0.19,0.02,0x5a3a20,form===2?-0.2:0,0,d/2+0.01);if(form===2)b.box(0.11,0.19,0.02,0x5a3a20,0.2,0,d/2+0.01);
   if(form===1){if(st==='us'){b.box(0.28,0.2,0.3,wall,0.42,0,0.05);b.box(0.22,0.16,0.02,0xeeeeee,0.42,0,0.205)}else b.box(w*0.9,0.02,0.16,trim,0,0.15,d/2+0.08);b.box(0.02,0.15,0.02,trim,-w*0.4,0,d/2+0.15);b.box(0.02,0.15,0.02,trim,w*0.4,0,d/2+0.15)}
   if(st==='ru'){for(const x of [-0.36,0.36])b.box(0.02,0.12,0.6,0x9a7a4a,x,0,0);b.box(0.74,0.12,0.02,0x9a7a4a,0,0,0.32)}
   if(r()<0.6)b.tree(-0.36,-0.3,0.8);return b}
  if(lvl===2){
   if(form===0){const n=3;for(let k=0;k<n;k++){const h=0.45+r()*0.2;const x=-0.28+k*0.28;const c=pick(S.walls,r);b.box(0.27,h,0.55,c,x);b.grid(0.27,0.55,0.03,Math.round(h/FH),FH,1,x);
     if(st==='me'||st==='fu'){b.box(0.28,0.03,0.56,trim,x,h)}else roof(b,st,0.27,0.55,h,r,pick(S.roofs,r)),b.L.body.at(-1)&&0;}return b}
   const floors=st==='ru'?5:4,h=floors*FH+0.04;const w=form===1?0.8:0.66,d=form===1?0.5:0.6;
   b.box(w,h,d,st==='ru'?pick([0xd6d0c4,0xc9c3b6,0xe0d6c0],r):wall);b.grid(w,d,0.04,floors,FH,form===1?5:4);
   if(st==='ru'){for(let k=0;k<4;k++)b.box(0.12,0.02,0.06,0x9aa0a8,-0.3+k*0.2,0.2+(k%2)*0.17,d/2+0.03);b.box(w,0.04,d,0x6b6f75,0,h)}
   else if(st==='me'){b.box(w,0.05,d,trim,0,h);for(let k=0;k<4;k++)b.box(0.1,0.14,0.02,0x3a2a1a,-0.27+k*0.18,0,d/2+0.01)}
   else if(st==='fu'){b.box(w+0.06,0.03,d+0.06,0x34d1c9,0,h*0.5,0,0,'glow');b.box(w*0.8,0.08,d*0.8,0x9fe3e0,0,h);b.tree(0.2,0,0.4,0x5ccf6a)}
   else if(st==='as'){roof(b,st,w,d,h,r)}
   else{roof(b,'eu'===st||st==='us'?st:st,w,d,h,r)}
   return b}
  // lvl 3 — высотки
  const floors=10+Math.floor(r()*8);const h=floors*FH;
  if(form===1){for(const x of [-0.2,0.2]){const hh=h*(x<0?1:0.82);b.box(0.32,hh,0.45,wall,x);b.grid(0.32,0.45,0.05,Math.floor(hh/FH)-1,FH,2,x);b.box(0.34,0.05,0.47,trim,x,hh)}b.box(0.1,0.04,0.3,0x9fe0ff,0,h*0.5,0,0,'glass');return b}
  if(form===2){// ступенчатая / стилевая
   if(st==='ru'){b.box(0.7,h*0.45,0.7,0xe3d7bf);b.grid(0.7,0.7,0.05,Math.floor(h*0.45/FH),FH,4);b.box(0.48,h*0.35,0.48,0xe3d7bf,0,h*0.45);b.grid(0.48,0.48,h*0.45,Math.floor(h*0.35/FH),FH,3);
    b.box(0.26,h*0.18,0.26,0xe3d7bf,0,h*0.8);b.cone(0.07,0.45,0xd4a83a,0,h*0.98,0,8);b.sph(0.04,0xff3b30,0,h*0.98+0.48,0);return b}
   if(st==='me'){let y=0,w=0.7;for(let k=0;k<5;k++){const hh=h*0.2;b.box(w,hh,w,wall,0,y,0,k*0.12);b.strips(w,w,y,Math.floor(hh/FH),FH,0,0,k*0.12);y+=hh;w*=0.82}b.cone(0.05,0.8,0xcfd6dc,0,y,0,8);return b}
   if(st==='fu'){let y=0;for(let k=0;k<floors;k++){b.box(0.55,FH,0.55,k%2?wall:0xeef6fb,0,y,0,k*0.09);b.box(0.56,FH*0.4,0.56,0,0,y+FH*0.3,0,k*0.09,'glass');y+=FH}b.sph(0.12,0x34d1c9,0,y,0);return b}
   if(st==='as'){let y=0;for(let k=0;k<4;k++){const hh=h*0.24;b.box(0.56,hh,0.56,wall,0,y);b.strips(0.56,0.56,y,Math.floor(hh/FH),FH);b.hip(0.85,0.1,0.85,0x2c3138,0,y+hh);y+=hh+0.08}b.cone(0.04,0.4,0xd4a83a,0,y);return b}
   // eu/us/sc: ар-деко уступы
   b.box(0.72,h*0.55,0.72,wall);b.grid(0.72,0.72,0.05,Math.floor(h*0.55/FH),FH,4);b.box(0.5,h*0.3,0.5,wall,0,h*0.55);b.grid(0.5,0.5,h*0.55,Math.floor(h*0.3/FH),FH,3);b.box(0.3,h*0.12,0.3,trim,0,h*0.85);b.cone(0.03,0.3,0xcccccc,0,h*0.97);return b}
  // form 0 — пластина с балконами
  const w=0.7,d=0.48;b.box(w,h,d,st==='sc'?0x8b6a4a:wall);b.grid(w,d,0.05,floors-1,FH,4);
  for(let f=1;f<floors;f+=2)b.box(w*0.95,0.02,0.08,st==='sc'?0x5a4a3a:trim,0,f*FH,d/2+0.04);
  if(st==='fu')b.box(w+0.04,h,0.02,0,0,0,d/2+0.02,0,'glass');b.box(w+0.02,0.06,d+0.02,0x6b6f75,0,h);b.box(0.15,0.12,0.15,0x9aa0a8,0.15,h+0.06,0);return b}
 if(zone==='C'){
  if(lvl===1){const w=0.62,d=0.5,h=0.34;b.box(w,h,d,wall);roof(b,st==='us'||st==='fu'?'me':st,w,d,h,r);
   b.box(w*0.8,0.16,0.02,0,0,0.04,d/2+0.01,0,'glass');const ac=pick([0xe0443a,0x2f8fe0,0x2fbf6b,0xf0a030],r);
   for(let k=0;k<5;k++)b.box(w/5,0.03,0.16,k%2?0xffffff:ac,-w/2+w/10+k*w/5,0.24,d/2+0.08);
   b.box(0.3,0.08,0.03,pick([0xffc531,0xff5d73,0x3ec7ff],r),0,h+(st==='eu'||st==='ru'||st==='sc'?0.0:0.02),d/2+0.03,0,'glow');
   if(form===0){for(const x of [-0.18,0.18]){b.cyl(0.06,0.06,0.02,0xffffff,x,0.1,0.42,8);b.cyl(0.01,0.01,0.1,0x666666,x,0,0.42,4);b.cone(0.1,0.06,ac,x,0.2,0.42,8)}}
   if(form===2)b.box(0.06,0.18,0.06,0x8a5a4a,0.2,h,-0.1);return b}
  if(lvl===2){
   if(form===1){b.box(0.86,0.32,0.62,wall,0,0,-0.12);b.box(0.8,0.14,0.02,0,0,0.05,0.19,0,'glass');b.box(0.9,0.04,0.66,0x6b6f75,0,0.32,-0.12);b.box(0.5,0.1,0.02,pick([0xe0443a,0x2fbf6b,0x2f8fe0],r),0,0.24,0.2,0,'glow');
    b.box(0.9,0.01,0.3,0x7b7f86,0,0,0.33);for(let k=0;k<3;k++)b.box(0.1,0.05,0.16,pick([0xe0443a,0x2f8fe0,0xffffff,0x333333],r),-0.3+k*0.3,0.01,0.35);return b}
   const floors=form===2?6:2,h=floors*FH+0.06;b.box(0.74,h,0.58,wall);b.grid(0.74,0.58,0.1,floors,FH,4);roof(b,st==='as'?st:'me',0.74,0.58,h,r);
   b.box(0.6,0.12,0.02,0,0,0.0,0.3,0,'glass');b.box(0.4,0.09,0.03,form===2?0xffd23a:0xff5d73,0,h-0.12,0.3,0,'glow');
   if(form===0){b.box(0.74,0.02,0.2,0x9a7a5a,0,0.0,0.4);for(const x of[-0.25,0,0.25])b.cone(0.09,0.07,0xffffff,x,0.16,0.42,8)}return b}
  // lvl3
  if(form===2){const floors=14+Math.floor(r()*6),h=floors*FH;b.box(0.62,h,0.62,wall);b.strips(0.62,0.62,0.1,floors,FH);b.box(0.9,0.2,0.9,wall);b.box(0.5,0.14,0.04,0xffd23a,0,h-0.2,0.32,0,'glow');roof(b,st==='as'||st==='me'?st:'fu',0.62,0.62,h,r);return b}
  b.box(0.92,0.42,0.92,wall);b.box(0.88,0.18,0.02,0,0,0.08,0.465,0,'glass');b.box(0.02,0.18,0.88,0,0.465,0.08,0,0,'glass');
  if(form===0){b.sph(0.26,0x9fd0f0,0,0.42,0,true,'glass');b.box(0.7,0.1,0.03,0xff5d73,0,0.3,0.47,0,'glow')}else{b.box(0.94,0.04,0.94,0x6b6f75,0,0.42);b.box(0.6,0.1,0.03,0x2fbf6b,0,0.3,0.47,0,'glow')}return b}
 if(zone==='O'){
  const glassy=st!=='ru'&&st!=='me'||lvl===3;
  if(lvl===1){const floors=3,h=floors*FH+0.04;if(form===1){b.box(0.72,h,0.56,0xa0523a);b.grid(0.72,0.56,0.03,floors,FH,4);b.box(0.74,0.04,0.58,0x5b5f66,0,h);return b}
   b.box(0.66,h,0.56,wall);b.strips(0.66,0.56,0.02,floors,FH);b.box(0.68,0.04,0.58,trim,0,h);return b}
  if(lvl===2){const floors=8+Math.floor(r()*3),h=floors*FH;if(form===1){b.box(0.76,h*0.6,0.6,0xe8e2d4);for(let k=0;k<5;k++)b.cyl(0.03,0.03,0.4,0xffffff,-0.3+k*0.15,0,0.33,8);b.box(0.76,0.06,0.1,0xffffff,0,0.4,0.31);b.grid(0.76,0.6,0.45,Math.floor(h*0.6/FH)-3,FH,5);b.box(0.78,0.05,0.62,0x8a7a5a,0,h*0.6);return b}
   b.box(0.68,h,0.6,glassy?0x5f86a8:wall);b.box(0.69,h-0.05,0.61,0,0,0.03,0,0,'glass');for(let f=0;f<floors;f+=2)b.box(0.7,0.025,0.62,0xdfe6ec,0,f*FH);roof(b,'me',0.68,0.6,h,r,0xcfd6dc);return b}
  const floors=20+Math.floor(r()*12),h=floors*FH;
  if(form===1){b.box(0.82,h*0.7,0.7,0x4f6f8f);b.box(0.83,h*0.7-0.05,0.71,0,0,0.02,0,0,'glass');b.box(0.84,0.06,0.72,0xdfe6ec,0,h*0.7);b.cyl(0.18,0.18,0.02,0xff5040,0,h*0.7+0.06,0,16);b.box(0.04,0.12,0.04,0xff3030,0.35,h*0.7+0.06,0.3,0,'glow');return b}
  if(st==='fu'){let y=0;const n=6;for(let k=0;k<n;k++){const hh=h/n;b.cyl(0.32-k*0.025,0.34-k*0.025,hh,0xeef6fb,0,y,0,14);b.cyl(0.33-k*0.025,0.35-k*0.025,hh*0.6,0,0,y+hh*0.2,0,14,'glass');y+=hh}b.cone(0.04,0.6,0x34d1c9,0,y,0,6);return b}
  if(st==='as'){b.box(0.62,h,0.62,0x7f9ab4);b.box(0.63,h-0.05,0.63,0,0,0.02,0,0,'glass');b.box(0.66,0.06,0.66,0xd94b3b,0,h*0.5);b.cone(0.3,0.6,0xc0c8d0,0,h,0,4,Math.PI/4);return b}
  if(st==='ru'||st==='eu'){b.box(0.7,h*0.75,0.7,0x6f8aa6);b.box(0.71,h*0.75-0.05,0.71,0,0,0.02,0,0,'glass');b.box(0.45,h*0.25,0.45,0x6f8aa6,0,h*0.75);b.box(0.46,h*0.25,0.46,0,0,h*0.75,0,0,'glass');b.cone(0.04,0.5,0xcccccc,0,h);return b}
  if(st==='me'){b.cyl(0.36,0.2,h,0xd7dfe6,0,0,0,6);b.cyl(0.37,0.21,h*0.98,0,0,0,0,6,'glass');b.cone(0.05,0.9,0xcfd6dc,0,h,0,6);return b}
  b.box(0.7,h,0.7,0x506b86);b.box(0.71,h-0.05,0.71,0,0,0.02,0,0,'glass');b.box(0.5,0.3,0.5,0x3a4a5a,0,h);b.cone(0.03,0.6,0xcccccc,0,h+0.3);return b}
 // I
 if(lvl===1){if(form===0){b.box(0.8,0.3,0.6,0xb6aca0);for(let k=0;k<3;k++)b.put('body',new THREE.CylinderGeometry(0.001,0.12,0.8,3),0x7f858f,0,0.36,-0.2+k*0.2,Math.PI/2,0,Math.PI/2);b.box(0.24,0.2,0.02,0x55595f,-0.2,0,0.31);return b}
  b.box(0.86,0.36,0.66,0xc4c9cf);b.gable(0.88,0.14,0.68,0x8a8f99,0,0.36,0);for(let k=0;k<3;k++)b.box(0.18,0.22,0.02,0x55595f,-0.28+k*0.28,0,0.335);b.box(0.12,0.1,0.24,0x2f6fe0,0.3,0,0.48);return b}
 if(lvl===2){if(form===0){b.box(0.86,0.44,0.7,0xa89a8a);b.grid(0.86,0.7,0.12,1,0.3,6);for(const [x,z] of [[0.25,0.2],[0.05,0.2]])b.cyl(0.05,0.07,0.9,0xa04a3a,x,0.44,z,10);return b}
  b.box(0.92,0.3,0.6,0xd0d4da,0,0,-0.15);for(let k=0;k<4;k++)b.box(0.2,0.12,0.1,pick([0xd94b3b,0x2f6fe0,0x2fbf6b,0xf0a030],r),-0.33+k*0.22,0,0.3);for(let k=0;k<3;k++)b.box(0.2,0.12,0.1,pick([0xd94b3b,0x2f6fe0,0xf0a030],r),-0.22+k*0.22,0.12,0.3);return b}
 if(form===0){b.box(0.6,0.4,0.6,0x9a9aa0,-0.15,0,-0.1);for(let k=0;k<3;k++)b.cyl(0.11,0.11,0.6,0xcfd3d8,0.32,0,-0.3+k*0.24,12);b.cyl(0.06,0.08,1.2,0x8a3a2a,-0.3,0.4,-0.25,10);b.cyl(0.06,0.08,1.0,0x8a3a2a,-0.05,0.4,-0.25,10);return b}
 b.box(0.5,0.3,0.4,0xb0b4ba,-0.2,0,-0.25);for(const [x,z] of [[0.25,-0.2],[0.25,0.22],[-0.15,0.22]])b.sph(0.15,0xe8eaee,x,0.18,z);b.cyl(0.02,0.02,0.6,0x9aa0a8,0.25,0.18,0,4);b.cyl(0.05,0.07,1.1,0xd8d8d8,-0.35,0.3,-0.3,10);b.box(0.2,0.02,0.02,0xff4040,-0.35,1.38,-0.3,0,'glow');return b}
// ---------- сервисные здания ----------
export function servModel(t,seed){const r=rng(seed);const b=new B();const def={};
 const cross=(x,y,z,col=0xe0443a)=>{b.box(0.16,0.05,0.02,col,x,y,z,0,'glow');b.box(0.05,0.16,0.02,col,x,y-0.055,z,0,'glow')};
 switch(t){
 case 'coal':b.box(0.9,0.5,0.8,0x8f8478,-0.4,0,0.4);b.grid(0.9,0.8,0.08,2,0.2,5,-0.4,0.4);
  for(const x of [0.45]){const lat=new THREE.LatheGeometry([new THREE.Vector2(0.42,0),new THREE.Vector2(0.3,0.5),new THREE.Vector2(0.28,0.8),new THREE.Vector2(0.33,1.05)],16);b.put('body',lat,0xd4d0c8,x,0,-0.4);b.put('body',new THREE.LatheGeometry([new THREE.Vector2(0.42,0),new THREE.Vector2(0.3,0.5),new THREE.Vector2(0.28,0.8),new THREE.Vector2(0.33,1.05)],16),0xd4d0c8,x-0.0,0,0.45)}
  b.cyl(0.07,0.1,1.6,0xa04a3a,-0.7,0.5,0.0,10);b.box(0.6,0.15,0.4,0x2b2b2b,-0.5,0,-0.5);break;
 case 'wind':b.box(0.4,0.04,0.4,0xc9ccd2);b.cyl(0.03,0.05,1.3,0xf4f6f8,0,0,0,8);break;
 case 'solar':for(let i=0;i<4;i++)for(let j=0;j<3;j++){b.put('body',new THREE.BoxGeometry(0.4,0.02,0.4),0x203a6a,-0.72+i*0.48,0.15,-0.6+j*0.6,-0.5,0,0);b.cyl(0.015,0.015,0.13,0x9aa0a8,-0.72+i*0.48,0,-0.6+j*0.6,4)}b.box(0.2,0.15,0.2,0xe8eaee,0.85,0,0.85);break;
 case 'pump':b.box(0.5,0.32,0.45,0x7fa3c4);b.gable(0.52,0.12,0.47,0x3c6fd2,0,0.32,0);for(let k=0;k<3;k++)b.cyl(0.04,0.04,0.5,0x9aa0a8,-0.15+k*0.15,0,0.3,8);break;
 case 'tower':for(const [x,z] of [[-0.15,-0.15],[0.15,-0.15],[-0.15,0.15],[0.15,0.15]])b.cyl(0.02,0.02,0.7,0x8a8f99,x,0,z,5);b.sph(0.24,0x6fa8dc,0,0.85,0);b.cyl(0.24,0.24,0.1,0x6fa8dc,0,0.7,0,12);break;
 case 'sewage':for(const [x,z] of [[-0.45,-0.45],[0.45,-0.45],[-0.45,0.45]]){b.cyl(0.36,0.36,0.12,0xb0b4ba,x,0,z,18);b.cyl(0.32,0.32,0.01,0x6a8a5a,x,0.12,z,18)}b.box(0.5,0.3,0.4,0xd0d4da,0.45,0,0.45);break;
 case 'landfill':b.cone(0.7,0.35,0x7a6a4a,-0.3,0,-0.2,9);b.cone(0.5,0.28,0x6a7a4a,0.4,0,0.3,8);for(let k=0;k<8;k++)b.box(0.1,0.06,0.1,pick([0xd94b3b,0x2f6fe0,0xffffff,0xf0a030,0x55595f],r),-0.6+r()*1.2,0.05+r()*0.2,-0.6+r()*1.2);b.box(1.9,0.12,0.02,0x8a8f99,0,0,0.95);break;
 case 'incin':b.box(1.1,0.55,0.9,0x9aa0a8,-0.2,0,0);b.grid(1.1,0.9,0.1,2,0.22,5,-0.2,0);b.cyl(0.08,0.1,1.8,0xdedede,0.65,0,-0.5,10);b.box(0.2,0.04,0.04,0xff4040,0.65,1.78,-0.5,0,'glow');break;
 case 'heat':b.box(0.55,0.35,0.5,0xb88a6a);b.cyl(0.05,0.07,0.9,0xd0d0d0,0.18,0.35,-0.12,10);b.box(0.12,0.2,0.02,0x55595f,-0.1,0,0.26);break;
 case 'gas':b.sph(0.22,0xf2f2f2,-0.18,0.25,-0.15);b.sph(0.18,0xf2f2f2,0.22,0.2,0.2);b.cyl(0.02,0.02,0.6,0xf0b429,0,0.08,0,4);b.box(0.6,0.02,0.02,0xf0b429,0,0.1,0);break;
 case 'net':for(const [x,z] of [[-0.08,-0.08],[0.08,-0.08],[-0.08,0.08],[0.08,0.08]])b.put('body',new THREE.CylinderGeometry(0.012,0.02,1.6,4),0xd04040,x*0.5,0.8,z*0.5,x*0.08,0,z*0.08);for(let k=1;k<5;k++)b.box(0.18-k*0.02,0.02,0.18-k*0.02,0xffffff,0,k*0.3,0);b.box(0.04,0.04,0.04,0xff3030,0,1.6,0,0,'glow');break;
 case 'repair':b.box(0.7,0.32,0.55,0xf0a030,0,0,-0.1);for(const x of [-0.2,0.15])b.box(0.25,0.22,0.02,0x55595f,x,0,0.18);b.box(0.5,0.06,0.03,0xffffff,0,0.25,0.19,0,'glow');break;
 case 'police':b.box(0.72,0.42,0.6,0xe8eef5,0,0,-0.05);b.box(0.74,0.08,0.62,0x1f4fa8,0,0.32,-0.05);b.grid(0.72,0.6,0.05,2,0.17,4,0,-0.05);b.box(0.3,0.08,0.03,0x2f6fe0,0,0.44,0.26,0,'glow');break;
 case 'fire':b.box(0.75,0.44,0.62,0xc0392b,0,0,-0.05);for(const x of [-0.2,0.2])b.box(0.28,0.26,0.02,0xdcdcdc,x,0,0.265);b.box(0.2,0.8,0.2,0xc0392b,-0.3,0,-0.25);b.box(0.22,0.04,0.22,0x7a1f1a,-0.3,0.8,-0.25);break;
 case 'clinic':b.box(0.72,0.45,0.6,0xf6f6f2);b.grid(0.72,0.6,0.05,2,0.18,4);cross(0,0.62,0.31);b.box(0.25,0.1,0.15,0xffffff,0,0,0.37);break;
 case 'hosp':b.box(1.3,0.9,1.0,0xf4f4f0,-0.1,0,-0.1);b.grid(1.3,1.0,0.05,5,0.17,7,-0.1,-0.1);b.box(0.8,0.4,0.6,0xf4f4f0,0.4,0,0.6);cross(-0.1,0.82,0.41);b.cyl(0.22,0.22,0.02,0x55595f,-0.1,0.9,-0.1,16);b.box(0.25,0.01,0.05,0xffffff,-0.1,0.92,-0.1);break;
 case 'kinder':b.box(0.6,0.3,0.45,0xffd166,0,0,-0.2);b.gable(0.62,0.18,0.47,0xef476f,0,0.3,-0.2);b.box(0.18,0.12,0.18,0x06d6a0,0.25,0,0.3);b.box(0.2,0.02,0.06,0x118ab2,-0.2,0.1,0.3);b.cyl(0.08,0.08,0.03,0xf4a261,-0.25,0,0.3,10);break;
 case 'school':b.box(1.6,0.5,0.45,0xe9c46a,0,0,-0.2);b.grid(1.6,0.45,0.05,2,0.2,8,0,-0.2);b.gable(1.62,0.18,0.47,0xb5482f,0,0.5,-0.2);b.box(0.3,0.25,0.3,0xe9c46a,0,0.5,-0.2);b.cyl(0.08,0.08,0.02,0xffffff,0,0.65,-0.04,12);b.box(1.5,0.01,0.35,0x4d9a5a,0,0,0.27);b.box(1.4,0.012,0.02,0xffffff,0,0.01,0.27);break;
 case 'univ':b.box(1.5,0.6,0.7,0xefe6d0,0,0,-0.4);for(let k=0;k<8;k++)b.cyl(0.035,0.035,0.5,0xffffff,-0.6+k*0.17,0,-0.03,8);b.put('body',new THREE.CylinderGeometry(1,1,1,3),0xefe6d0,0,0.66,-0.02,Math.PI/2,0,Math.PI/2,0.18,0.75,0.14);b.sph(0.28,0x6f9a8a,0,0.6,-0.4,true);b.grid(1.5,0.7,0.06,2,0.24,7,0,-0.4);b.box(1.8,0.01,0.8,0x5cb85c,0,0,0.5);b.tree(-0.7,0.6);b.tree(0.7,0.6);b.tree(0.3,0.75,0.8);break;
 case 'library':b.box(0.7,0.42,0.5,0xe8e0cc,0,0,-0.08);for(let k=0;k<4;k++)b.cyl(0.03,0.03,0.36,0xffffff,-0.24+k*0.16,0,0.22,8);b.put('body',new THREE.CylinderGeometry(1,1,1,3),0xe8e0cc,0,0.47,0.2,Math.PI/2,0,Math.PI/2,0.12,0.72,0.1);break;
 case 'busdep':b.box(1.7,0.36,0.6,0xd0d4da,0,0,-0.15);b.gable(1.72,0.14,0.62,0x5a6a7a,0,0.36,-0.15);for(let k=0;k<4;k++)b.box(0.3,0.26,0.02,0x55595f,-0.6+k*0.4,0,0.16);break;
 case 'tram':b.box(1.7,0.4,0.6,0x9c4a3a,0,0,-0.15);b.put('body',new THREE.CylinderGeometry(0.3,0.3,1.7,12,1,false,0,Math.PI),0x7a8a9a,0,0.4,-0.15,0,0,Math.PI/2);for(let k=0;k<3;k++)b.box(0.36,0.3,0.02,0x55595f,-0.5+k*0.5,0,0.16);break;
 case 'metro':b.box(0.6,0.26,0.4,0xd94b3b,0,0,-0.1);b.box(0.66,0.04,0.46,0xffffff,0,0.26,-0.1);b.box(0.12,0.12,0.02,0xffffff,0,0.3,0.14,0,'glow');b.box(0.3,0.02,0.2,0x55595f,0,0,0.25);break;
 case 'taxi':b.box(0.5,0.28,0.4,0x3a3a3a,-0.2,0,-0.25);b.box(0.3,0.06,0.03,0xffc531,-0.2,0.2,-0.04,0,'glow');for(let k=0;k<4;k++)b.box(0.1,0.05,0.18,0xffc531,-0.3+k*0.17,0,0.3);break;
 case 'station':b.box(2.6,0.5,0.7,0xd8c7a0,0,0,-0.55);b.grid(2.6,0.7,0.08,2,0.2,12,0,-0.55);b.box(0.5,0.9,0.5,0xd8c7a0,0,0,-0.55);b.cyl(0.1,0.1,0.02,0xffffff,0,0.75,-0.29,12);
  b.put('body',new THREE.CylinderGeometry(0.42,0.42,2.8,14,1,true,0,Math.PI),0x7a8a9a,0,0.5,0.35,0,0,Math.PI/2);for(const z of [0.25,0.55])b.box(2.9,0.02,0.04,0x6b4a2a,0,0,z);b.box(2.9,0.08,0.18,0xbfbfbf,0,0,0.05);break;
 case 'airport':b.box(4.8,0.02,0.5,0x3a3d42,0,0,0.9);for(let k=0;k<10;k++)b.box(0.25,0.012,0.04,0xffffff,-2.2+k*0.49,0.02,0.9);b.box(1.8,0.5,0.7,0xdfe6ec,-1,0,-0.8);b.box(1.82,0.4,0.72,0,-1,0.05,-0.8,0,'glass');
  b.cyl(0.07,0.09,1.1,0xe8e8e8,1.0,0,-0.9,8);b.cyl(0.2,0.18,0.18,0x5f86a8,1.0,1.1,-0.9,10);b.box(1.4,0.3,0.6,0xc9ccd2,1.6,0,-0.9);b.box(4.8,0.01,0.6,0x55595f,0,0,0.2);break;
 case 'park':b.box(0.96,0.03,0.96,0x5cc24a);b.box(0.15,0.035,0.96,0xd9c9a0);b.tree(-0.3,-0.3);b.tree(0.3,0.3,0.9);b.tree(0.32,-0.28,0.8);b.box(0.2,0.05,0.06,0x8a5a3c,-0.25,0.03,0.25);break;
 case 'bpark':b.box(1.95,0.03,1.95,0x5cc24a);b.cyl(0.42,0.42,0.02,0x4fb3e8,0.3,0.02,0.3,18);b.box(0.12,0.035,1.9,0xd9c9a0,-0.4);b.box(1.9,0.035,0.12,0xd9c9a0,0,0,-0.4);for(let k=0;k<9;k++)b.tree(-0.8+r()*1.6,-0.8+r()*0.3+(k%3)*0.55,0.8+r()*0.5,pick([0x3f9a3a,0x52b545,0x2f7a3a],r));for(let k=0;k<4;k++)b.box(0.18,0.05,0.06,0x8a5a3c,-0.6+k*0.4,0.03,-0.3);break;
 case 'plaza':b.box(1.95,0.03,1.95,0xcfc6b4);for(let i=0;i<4;i++)b.box(1.95,0.031,0.02,0xb5aa94,0,0,-0.8+i*0.53);b.cyl(0.35,0.38,0.12,0xb9c2cc,0,0.03,0,18);b.cyl(0.3,0.3,0.02,0x4fb3e8,0,0.14,0,18);b.cyl(0.04,0.06,0.35,0xb9c2cc,0,0.14,0,8);for(const [x,z] of [[-0.8,-0.8],[0.8,-0.8],[-0.8,0.8],[0.8,0.8]]){b.cyl(0.015,0.015,0.4,0x333333,x,0,z,4);b.sph(0.04,0xfff2c0,x,0.42,z,false,'glow')}break;
 case 'statue':b.box(0.5,0.03,0.5,0xcfc6b4);b.box(0.22,0.25,0.22,0x9a9aa0,0,0.03);b.cyl(0.04,0.06,0.25,0x7a8a6a,0,0.28,0,8);b.sph(0.05,0x7a8a6a,0,0.58,0);b.box(0.25,0.03,0.03,0x7a8a6a,0,0.45,0);break;
 case 'stadium':{const lat=new THREE.LatheGeometry([new THREE.Vector2(0.95,0),new THREE.Vector2(1.45,0.15),new THREE.Vector2(1.45,0.55),new THREE.Vector2(1.3,0.55),new THREE.Vector2(0.95,0.1)],28);lat.scale(1,1,0.8);b.put('body',lat,0xdfe3e8,0,0,0);
  b.put('body',new THREE.CircleGeometry(0.95,24).rotateX(-Math.PI/2).scale(1,1,0.8),0x3fae4a,0,0.02,0);b.box(1.2,0.005,0.01,0xffffff,0,0.03,0);b.box(0.01,0.005,1.1,0xffffff,0,0.03,0);
  for(const [x,z] of [[-1.3,-1],[1.3,-1],[-1.3,1],[1.3,1]]){b.cyl(0.02,0.02,1.0,0xaaaaaa,x,0,z,4);b.box(0.15,0.08,0.03,0xffffff,x,1.0,z,0,'glow')}break}
 case 'theater':b.box(1.6,0.6,0.6,0xe2c9a6,0,0,-0.1);for(let k=0;k<6;k++)b.cyl(0.04,0.04,0.5,0xffffff,-0.5+k*0.2,0,0.25,8);b.put('body',new THREE.CylinderGeometry(1,1,1,3),0xe2c9a6,0,0.62,0.22,Math.PI/2,0,Math.PI/2,0.16,1.4,0.12);b.box(0.6,0.1,0.02,0xff5d73,0,0.5,0.21,0,'glow');break;
 case 'museum':b.box(1.6,0.55,1.4,0xeae2cf,0,0,-0.2);for(let k=0;k<7;k++)b.cyl(0.04,0.04,0.45,0xffffff,-0.6+k*0.2,0,0.55,8);b.sph(0.35,0x7fa3a0,0,0.55,-0.2,true);b.box(1.6,0.06,0.25,0xeae2cf,0,0.45,0.55);break;
 case 'sport':b.box(1.4,0.4,1.2,0xd7dde3,0,0,-0.2);b.put('body',new THREE.CylinderGeometry(0.6,0.6,1.4,14,1,false,0,Math.PI),0x2f8fe0,0,0.4,-0.2,0,0,Math.PI/2);b.box(1.6,0.01,0.5,0xc0603a,0,0,0.7);b.box(1.4,0.012,0.02,0xffffff,0,0.01,0.7);break;
 case 'hall':b.box(1.4,0.7,1.0,0xf0e6d2,0,0,-0.2);b.grid(1.4,1.0,0.08,3,0.2,6,0,-0.2);for(let k=0;k<6;k++)b.cyl(0.04,0.04,0.6,0xffffff,-0.5+k*0.2,0,0.36,8);b.box(0.4,0.8,0.4,0xf0e6d2,0,0.7,-0.2);b.cyl(0.12,0.12,0.02,0xffffff,0,1.2,0.01,14);b.sph(0.22,0xd4a83a,0,1.5,-0.2,true);b.cyl(0.01,0.01,0.3,0xcccccc,0,1.7,-0.2,4);b.box(0.15,0.09,0.01,0xd52b1e,0.08,1.9,-0.2);break;
 }return b}
// ---------- вращающийся ротор ветряка ----------
export function rotor(){const b=new B();b.box(0.08,0.07,0.14,0xe8eaee,0,-0.035,-0.05);for(let k=0;k<3;k++){const g=new THREE.BoxGeometry(0.045,0.55,0.012);g.translate(0,0.275,0.03);g.rotateZ(k*Math.PI*2/3);b.put('body',g,0xffffff,0,0,0)}const m=b.build();return m}
// ---------- дороги ----------
export function roadModel(type,n,water,lampOn,closed){// n=[N,E,S,W] соседи-дороги (тип>0)
 const b=new B();const asp=type===3?0x3e4146:0x4a4e54;const deg=n.filter(Boolean).length;
 if(water){b.box(1,0.06,1,0x8a8f99,0,-0.04,0);for(const [x,z] of [[0,0]])b.box(0.18,0.5,0.18,0x9aa0a8,x,-0.52,z);
  const rail=(x,z,w,d)=>b.box(w,0.08,d,0xdfe3e8,x,0.02,z);if(!n[1]&&!n[3]){}if(!(n[0]&&n[2]&&!n[1]&&!n[3])){}
  if(n[0]||n[2]){rail(-0.48,0,0.03,1);rail(0.48,0,0.03,1)}if(n[1]||n[3]){rail(0,-0.48,1,0.03);rail(0,0.48,1,0.03)}}
 b.box(1,0.03,1,asp,0,0,0);
 // тротуары по краям, где нет соседа
 const sw=type===1?0.14:0.1;const swc=0xb9bec6;
 if(!water){if(!n[0])b.box(1,0.045,sw,swc,0,0,-0.5+sw/2);if(!n[2])b.box(1,0.045,sw,swc,0,0,0.5-sw/2);if(!n[3])b.box(sw,0.045,1,swc,-0.5+sw/2,0,0);if(!n[1])b.box(sw,0.045,1,swc,0.5-sw/2,0,0)}
 const v=n[0]||n[2],h=n[1]||n[3];
 const mk=(x,z,w,d,c=0xf2f2f2)=>b.box(w,0.006,d,c,x,0.03,z);
 if(deg>=3){// перекрёсток: зебры
  for(let k=0;k<5;k++){if(n[0])mk(-0.3+k*0.15,-0.42,0.08,0.12);if(n[2])mk(-0.3+k*0.15,0.42,0.08,0.12);if(n[3])mk(-0.42,-0.3+k*0.15,0.12,0.08);if(n[1])mk(0.42,-0.3+k*0.15,0.12,0.08)}}
 else if(v&&!h){if(type===1){mk(0,-0.25,0.03,0.22);mk(0,0.25,0.03,0.22)}else{mk(-0.02,0,0.02,1,0xf0c030);mk(0.02,0,0.02,1,0xf0c030);for(const x of [-0.22,0.22]){mk(x,-0.25,0.02,0.2);mk(x,0.25,0.02,0.2)}if(type===3){mk(-0.47,0,0.02,1);mk(0.47,0,0.02,1)}}}
 else if(h&&!v){if(type===1){mk(-0.25,0,0.22,0.03);mk(0.25,0,0.22,0.03)}else{mk(0,-0.02,1,0.02,0xf0c030);mk(0,0.02,1,0.02,0xf0c030);for(const z of [-0.22,0.22]){mk(-0.25,z,0.2,0.02);mk(0.25,z,0.2,0.02)}if(type===3){mk(0,-0.47,1,0.02);mk(0,0.47,1,0.02)}}}
 // фонари
 if(lampOn&&!water&&type<3){const lx=0.44,lz=0.44;b.cyl(0.012,0.016,0.32,0x3a3d42,lx,0,lz,5);b.box(0.09,0.012,0.012,0x3a3d42,lx-0.045,0.32,lz);b.box(0.05,0.018,0.04,0xfff2c0,lx-0.08,0.305,lz,0,'glow')}
 if(water){b.cyl(0.012,0.016,0.32,0x3a3d42,0.45,0,0,5);b.box(0.05,0.018,0.04,0xfff2c0,0.42,0.305,0,0,'glow')}
 if(closed){for(let k=0;k<4;k++)b.cone(0.04,0.1,0xff7a1a,-0.3+k*0.2,0.03,0,6);b.box(0.6,0.06,0.02,0xff7a1a,0,0.12,-0.2)}
 return b.build()}
// ---------- руины и пожар ----------
export function ruinModel(seed){const r=rng(seed);const b=new B();for(let k=0;k<9;k++)b.box(0.12+r()*0.2,0.04+r()*0.1,0.12+r()*0.2,pick([0x5a5550,0x3a3532,0x7a706a],r),-0.35+r()*0.7,0,-0.35+r()*0.7,r()*3);return b.build()}
