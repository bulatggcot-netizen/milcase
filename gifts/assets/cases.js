
(()=>{'use strict';
const G=window.GV;const {D,BY,P,NAV,ic,esc,gname,toast,modal,$,$$,plural}=G;
const FL=window.GV_FLOOR||{};const RTP=.9,OKUP=.3;
const price=g=>FL[g.col];const POOL=D.filter(g=>price(g)!=null);
const fmt=v=>v>=100?Math.round(v).toLocaleString('ru-RU'):(Math.round(v*10)/10).toLocaleString('ru-RU');
const TONI='<svg class="tonic" viewBox="0 0 24 24"><path d="M12 2 3 7.5 12 22l9-14.5z" fill="currentColor" opacity=".25"/><path d="M12 2 3 7.5 12 22l9-14.5zM12 2v20M3 7.5h18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
const ton=v=>`<span class="ton">${TONI}${fmt(v)}</span>`;
window.GVPRICE=g=>price(g)!=null?ton(price(g)):'<span class="ton off">нет на Fragment</span>';
const S=()=>G.S;const MOB=()=>innerWidth<760||document.documentElement.classList.contains('tg');const VOL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>',MUT='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="m23 9-6 6M17 9l6 6"/></svg>';
function init(){const s=S();if(s.bal==null)s.bal=150;s.inv=s.inv||[];s.cs=Object.assign({opened:0,spent:0,won:0,best:null,uw:0,ul:0,bw:0,bl:0,con:0,sold:0},s.cs||{});s.bonusAt=s.bonusAt||0;s.mute=!!s.mute;s.fast=!!s.fast;s.inv=s.inv.filter(x=>BY[x.id])}
init();
const API=(window.GV_API_URL||'').replace(/\/$/,'');const TGW=window.Telegram&&Telegram.WebApp;const SRV=!!(API&&TGW&&TGW.initData);let STOCK={},SETT={cdDays:7};
function applyState(st){const s=S();s.bal=st.bal;s.inv=(st.inv||[]).filter(x=>BY[x.id]);s.cs=Object.assign(s.cs||{},st.cs||{});s.pend=st.pend||{};s.done=st.done||[];G.save();window.GVBALUPD&&GVBALUPD()}
async function api(action,body={}){let j;const ac=new AbortController();const tm=setTimeout(()=>ac.abort(),15000);try{const r=await fetch(API+'/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,initData:TGW.initData}),signal:ac.signal});j=await r.json()}catch(e){j={error:e&&e.name==='AbortError'?'Сервер не отвечает (нет связи с сервером игры). Проверьте интернет или VPN и попробуйте ещё раз':'Сервер недоступен, попробуйте позже'}}finally{clearTimeout(tm)}if(j.error){toast(j.error);throw new Error(j.error)}if(j.state)applyState(j.state);if(j.stock)STOCK=j.stock;if(j.settings)SETT=j.settings;return j}
const save=()=>G.save();
/* sounds (Mixkit, из MILCASE) */
const AU={};const snd=(n,v=.5)=>{if(S().mute)return;try{const a=(AU[n]=AU[n]||new Audio('assets/snd/'+n+'.mp3')).cloneNode();a.volume=v;a.play().catch(()=>{})}catch(e){}};
/* balance */
const setBal=d=>{const s=S();s.bal=Math.round((s.bal+d)*100)/100;save();GVBALUPD()};
window.GVBAL=()=>`<div class="bal" id="balBox"><span class="bv" id="balV">${ton(S().bal)}</span></div><button class="mute" id="muteB" title="Звук">${S().mute?MUT:VOL}</button>`;
window.GVBALUPD=()=>{const e=$('#balV');if(e){e.innerHTML=ton(S().bal);e.classList.remove('flash');void e.offsetWidth;e.classList.add('flash')}};
document.addEventListener('click',e=>{if(e.target.closest('#muteB')){S().mute=!S().mute;save();e.target.closest('#muteB').innerHTML=S().mute?MUT:VOL}});
function bonus(){const s=S(),cd=3*60e3,left=s.bonusAt+cd-Date.now();if(left>0){toast(`Бонус будет доступен через ${Math.ceil(left/1000)} с`);return}const amt=s.bal<20?100:50;s.bonusAt=Date.now();setBal(amt);G.log('bonus',null,`Демо-бонус +${amt} TON`);snd('sell');toast(`+${amt} виртуальных TON на баланс`)}
/* weights: w ~ v^-a, EV = target */
function solveW(vals,target){const vmin=Math.min(...vals),vmax=Math.max(...vals);target=Math.min(vmax*.999,Math.max(vmin*1.001,target));const ev=a=>{let s=0,e=0;for(const v of vals){const w=Math.pow(v/vmin,-a);s+=w;e+=w*v}return e/s};let lo=-8,hi=14;for(let i=0;i<80;i++){const m=(lo+hi)/2;ev(m)>target?lo=m:hi=m}const a=(lo+hi)/2,w=vals.map(v=>Math.pow(v/vmin,-a)),t=w.reduce((x,y)=>x+y,0);return w.map(x=>x/t)}
const pickW=(items,w)=>{let r=Math.random();for(let i=0;i<items.length;i++){r-=w[i];if(r<=0)return items[i]}return items[items.length-1]};
const nice=p=>p<10?Math.round(p*2)/2:p<100?Math.round(p):p<1000?Math.round(p/5)*5:Math.round(p/50)*50;
const byCols=cols=>POOL.filter(g=>cols.includes(g.col));
const DEF=[
 {id:'start',name:'Стартовый',c1:'#c6ff3d',c2:'#3d5a00',cols:['CloverPin','DeskCalendar','FreshSocks','IceCream','JackintheBox','JesterHat','PetSnake','RestlessJar','SantaHat','SnoopDogg','InputKey','EternalCandle','JellyBunny','SakuraFlower','SkyStilettos','EternalRose']},
 {id:'mystic',name:'Мистика',c1:'#ff3b5c',c2:'#3a0a18',cols:['VoodooDoll','MadPumpkin','ScaredCat','CrystalBall','EternalCandle','MagicPotion','JesterHat','PetSnake']},
 {id:'love',name:'Любовь',c1:'#ff5c9a',c2:'#4a0d2a',cols:['HeartLocket','EternalRose','ValentineBox','PerfumeBottle','RestlessJar','KissedFrog','SkyStilettos','SakuraFlower']},
 {id:'gamer',name:'Геймер',c1:'#3ec5ff',c2:'#0b2a4a',cols:['ArtisanBrick','InputKey','IonicDryer','DeskCalendar','LootBag','JackintheBox','MightyArm','ToyBear']},
 {id:'winter',name:'Зимний',c1:'#bfe8ff',c2:'#18324d',cols:['SantaHat','JellyBunny','MadPumpkin','PetSnake','ToyBear','IceCream','LootBag','FreshSocks']},
 {id:'celeb',name:'Звёзды',c1:'#ffb347',c2:'#4a2600',cols:['SnoopDogg','KhabibsPapakha','DurovsCap','MightyArm','HeroicHelmet','VintageCigar']},
 {id:'royal',name:'Королевский',c1:'#b18cff',c2:'#2a1260',cols:['DurovsCap','HeroicHelmet','KhabibsPapakha','SignetRing','SwissWatch','VintageCigar','MightyArm','ArtisanBrick']},
 {id:'diamond',name:'Бриллиант',c1:'#d8ff5a',c2:'#1b3a3a',cols:['IonGem','DiamondRing','SignetRing','CrystalBall','HeartLocket','PerfumeBottle','SwissWatch']},
 {id:'pepe',name:'Pepe Hunt',c1:'#57ff7a',c2:'#0d3a16',cols:['PlushPepe','KissedFrog','CloverPin','IceCream','FreshSocks','JellyBunny','SantaHat','SnoopDogg','DeskCalendar','SakuraFlower']},
 {id:'peach',name:'Сочный',c1:'#ff9d5c',c2:'#4a1d00',cols:['PreciousPeach','ScaredCat','LootBag','IonGem','MagicPotion','KissedFrog','VoodooDoll','SkyStilettos']},
 {id:'legend',name:'Легенда',c1:'#ffc94a',c2:'#3a2a00',cols:['PlushPepe','HeartLocket','DurovsCap','PreciousPeach','ScaredCat','HeroicHelmet','LootBag','IonGem','MagicPotion']},
];
const CASES=DEF.map(c=>{const items=byCols(c.cols);const vals=items.map(price);const mn=Math.min(...vals),mx=Math.max(...vals);const sv=[...new Set(vals)].sort((a,b)=>a-b);const cands=[];for(let i=0;i<sv.length;i++){cands.push(sv[i]);if(sv[i+1])cands.push((sv[i]+sv[i+1])/2)}
 let best=null;for(const p of cands){if(p*RTP<=mn*1.01||p*RTP>=mx*.99)continue;const w=solveW(vals,p*RTP),ok=w.reduce((s,x,i)=>s+(vals[i]>=p?x:0),0),d=Math.abs(ok-OKUP);if(!best||d<best.d)best={p,d}}
 const P0=nice(best?best.p:(mn+mx)/2);const w=solveW(vals,P0*RTP);const order=items.map((g,i)=>({g,w:w[i],v:vals[i]})).sort((a,b)=>b.v-a.v);
 return Object.assign({},c,{price:P0,items:order.map(o=>o.g),w:order.map(o=>o.w),ev:order.reduce((s,o)=>s+o.w*o.v,0),okup:order.reduce((s,o)=>s+(o.v>=P0?o.w:0),0)})}).sort((a,b)=>a.price-b.price);
const CB={};CASES.forEach(c=>CB[c.id]=c);window.GV_CASES=CASES;
const rcls=(v,p)=>v>=p*5?'r5':v>=p*1.5?'r4':v>=p?'r3':v>=p*.5?'r2':'r1';
const pct=x=>x>=.1?(x*100).toFixed(1).replace('.',',')+'%':x>=.001?(x*100).toFixed(2).replace('.',',')+'%':'<0,1%';
function caseCover(c,big){const top=c.items.slice(0,3);return `<div class="cover ${big?'big':''}" style="--c1:${c.c1};--c2:${c.c2}"><div class="cv-glow"></div><div class="cv-rays"></div><img class="cv b1" src="${top[2]?.img||top[0].img}" alt=""><img class="cv b2" src="${top[1]?.img||top[0].img}" alt=""><img class="cv m" src="${top[0].img}" alt=""><div class="cv-lid"><span>MILCASE</span></div></div>`}
function caseCard(c,i){return `<a class="case reveal" href="#/case/${c.id}" style="--c1:${c.c1};--c2:${c.c2};transition-delay:${(i%6)*50}ms">${caseCover(c)}<div class="cs-b"><b>${esc(c.name)}</b><span class="cs-p">${ton(c.price)}</span></div><div class="cs-hint">до ${ton(price(c.items[0]))}</div></a>`}
/* ---------- feed (demo) ---------- */
const BOTS=['Алекс','Mira','ton_whale','Кирилл','Neo','pepe_fan','Даша','Viktor','Lucky7','Саня','CryptoCat','Мила'];
const FEED=[];
function feedItem(f){return `<a class="fd ${rcls(price(f.g),f.p)}" href="#/gift/${f.g.id}" title="${esc(gname(f.g))} · ${f.who}"><img src="${f.g.th||f.g.img}" alt=""><div><b>${esc(f.g.cn)}</b><span>${f.you?'<em>Вы</em>':esc(f.who)+' · бот'} · ${fmt(price(f.g))}</span></div></a>`}
function pushFeed(f){FEED.unshift(f);FEED.length=Math.min(FEED.length,30);const tr=$('#feedTr');if(!tr)return;tr.insertAdjacentHTML('afterbegin',feedItem(f));const n=tr.firstElementChild;n.classList.add('in');while(tr.children.length>30)tr.lastElementChild.remove()}
function renderFeed(){const t=$('#ticker');if(!t)return;t.classList.add('feedbar');t.innerHTML=`<div class="fd-lab"><i></i>LIVE<small>демо-лента</small></div><div class="fd-tr" id="feedTr">${FEED.map(feedItem).join('')}</div>`}
function botDrop(){const c=CASES[Math.floor(Math.random()*CASES.length)];pushFeed({g:pickW(c.items,c.w),p:c.price,who:BOTS[Math.floor(Math.random()*BOTS.length)]})}

/* ---------- inventory ---------- */
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const addInv=(g,src)=>{const it={u:uid(),id:g.id,t:Date.now(),src};S().inv.unshift(it);const v=price(g);if(!S().cs.best||v>price(BY[S().cs.best]))S().cs.best=g.id;return it};
const invVal=u=>{const it=S().inv.find(x=>x.u===u);return it?price(BY[it.id]):0};
const rmInv=us=>{S().inv=S().inv.filter(x=>!us.includes(x.u))};
async function sell(us){if(SRV){const r=await api('sell',{us});snd('sell');return r.sold}const v=us.reduce((s,u)=>s+invVal(u),0);rmInv(us);S().cs.sold+=v;setBal(v);G.updNav&&G.updNav();snd('sell');return v}
const sndWin=cls=>(hap(cls==='r1'||cls==='r2'?'tap':'win'),snd({r5:'jack',r4:'w4',r3:'w3',r2:'w1',r1:'w0'}[cls]||'w0',.6));
function ri(g,p,extra=''){return `<div class="ri ${rcls(price(g),p)}" ${extra}><div class="ri-im"><img src="${g.th||g.img}" alt="" loading="lazy"></div><b>${esc(g.cn)}</b><span>${ton(price(g))}</span></div>`}
async function playAnim(box,g){if(!g.anim||!box||MOB())return;try{if(!window.lottie)await G.loadScript('assets/lottie.min.js');const data=await G.animData(g.id);const d=document.createElement('div');d.className='lot';box.appendChild(d);lottie.loadAnimation({container:d,renderer:'svg',loop:true,autoplay:true,animationData:data})}catch(e){}}
function winModal(items,p,title){const tot=items.reduce((s,it)=>s+price(BY[it.id]),0);const best=items.map(it=>BY[it.id]).sort((a,b)=>price(b)-price(a))[0];
 const m=modal(`<div class="win-h"><span class="eyebrow">${title||'Ваш дроп'}</span><h3>${items.length>1?`${items.length} ${plural(items.length,'подарок','подарка','подарков')} на ${fmt(tot)} TON`:esc(gname(best))}</h3></div>
 <div class="win-g ${items.length>1?'multi':''}">${items.map(it=>{const g=BY[it.id];return `<div class="win-it ${rcls(price(g),p)}" data-u="${it.u}"><div class="win-im" ${g===best?'id="winAnim"':''}><img src="${g.img}" alt=""></div><b>${esc(gname(g))}</b><small>${esc(g.model)} · ${esc(g.backdrop)}</small><div class="win-p">${ton(price(g))}</div><div class="win-bb"><button class="btn btn-g btn-sm" data-sell1="${it.u}">Продать</button><button class="btn btn-g btn-sm" data-wd1="${it.u}">Вывести</button></div></div>`}).join('')}</div>
 <div class="fld" style="justify-content:center;margin-top:20px"><button class="btn btn-p" id="sellAll">Продать всё за ${fmt(tot)} TON</button><button class="btn btn-g" data-close>Забрать в инвентарь</button></div>`,items.length>1);
 m.querySelector('.mbox').classList.add('winbox');sndWin(rcls(price(best),p));playAnim($('#winAnim',m),best);
 $('#sellAll',m).onclick=async()=>{const us=items.map(i=>i.u).filter(u=>S().inv.some(x=>x.u===u));const v=await sell(us);toast(`Продано на ${fmt(v)} TON`);m.close();if(location.hash.startsWith('#/profile'))G.go(true)};
 $$('[data-wd1]',m).forEach(b=>b.onclick=()=>withdrawDlg(b.dataset.wd1,()=>{b.closest('.win-it').classList.add('sold');b.textContent='Заявка отправлена';b.disabled=true;m.close()}));
 $$('[data-sell1]',m).forEach(b=>b.onclick=async()=>{const u=b.dataset.sell1;if(!S().inv.some(x=>x.u===u))return;const v=await sell([u]);b.closest('.win-it').classList.add('sold');b.textContent='Продано · '+fmt(v);b.disabled=true})}

function withdrawDlg(u,done){const it=S().inv.find(x=>x.u===u);if(!it)return toast('Подарок уже не в инвентаре');const g=BY[it.id];
 if(!SRV)return toast('Вывод доступен только в Telegram: откройте @milcase_gifts_bot');
 const left=STOCK[g.col]||0;const cd=SETT.cdDays||0;
 const m=modal(`<h3>Вывод подарка</h3><div class="wd-it"><img src="${g.img}" alt=""><div><b>${esc(gname(g))}</b>${ton(price(g))}</div></div>
 <div class="wd-rules"><p>Заявку проверит администратор и отправит подарок на ваш аккаунт Telegram. Пока заявка на рассмотрении, подарок нельзя продать или поставить в апгрейд.</p><p>Вывод доступен только для подарков из наличия.${cd?` Один вывод раз в ${cd} ${plural(cd,'день','дня','дней')}.`:''}</p><p>В наличии ${esc(g.cn)}: <b>${left}</b></p></div>
 <div class="fld"><button class="btn btn-g btn-sm" data-close>Отмена</button><button class="btn btn-p btn-sm" id="wdGo" ${left>0?'':'disabled'}>${left>0?'Отправить заявку':'Нет в наличии'}</button></div>`);
 $('#wdGo',m).onclick=async()=>{$('#wdGo',m).disabled=true;try{const r=await api('withdraw',{u});G.log('withdraw',g.id,`Заявка на вывод #${r.req}`);snd('uwin',.4);toast(`Заявка #${r.req} отправлена администратору`,g);m.close();done&&done()}catch(e){$('#wdGo',m).disabled=false}}}
/* ---------- home ---------- */
const oldHomeAfter=P.home.after;
P.home=()=>{const heroIds=['PlushPepe-17','DurovsCap-101','HeartLocket-101','PreciousPeach-17','IonGem-101'].filter(i=>BY[i]);
 const pos=[{l:'26%',t:'18%',w:230,r0:'-4deg',r1:'3deg',z:60,d:0},{l:'2%',t:'4%',w:150,r0:'-10deg',r1:'-4deg',z:20,d:-2},{l:'66%',t:'2%',w:140,r0:'6deg',r1:'12deg',z:10,d:-4},{l:'0%',t:'60%',w:160,r0:'4deg',r1:'-3deg',z:30,d:-1},{l:'64%',t:'58%',w:170,r0:'-6deg',r1:'2deg',z:40,d:-3}];
 const groups=[['Дешёвые',c=>c.price<50],['Средние',c=>c.price>=50&&c.price<300],['Премиум',c=>c.price>=300]];
 return `<section class="hero"><div class="hero-grid"></div><span class="geo g1"></span><span class="geo g2"></span><span class="geo g3"></span>
 <div class="hero-l"><span class="badge"><i>NEW</i>${CASES.length} кейсов с NFT-подарками Telegram</span>
 <h1><span class="l"><span>ОТКРЫВАЙ</span></span><span class="l"><span>КЕЙСЫ С</span></span><span class="l"><span><em>NFT-ПОДАРКАМИ</em></span></span></h1>
 <p>${CASES.length} кейсов с настоящими коллекционными подарками Telegram, апгрейды до 75%, батлы с ботами и контракты. Цены — floor коллекций на Fragment, шансы каждого подарка открыты.</p>
 <div class="cta"><a class="btn btn-p" href="#cases">${ic('grid')}Выбрать кейс</a><a class="btn btn-g" href="#/upgrade">${ic('spark')}Апгрейд</a></div>
 <div class="hero-stats"><div><b data-count="${CASES.length}">0</b><span>кейсов</span></div><div><b data-count="${POOL.length}">0</b><span>NFT в кейсах</span></div><div><b data-count="90">0</b><span>% RTP</span></div></div></div>
 <div class="hero-r" id="heroR"><div class="stage" id="stage"><div class="orbit o1"></div><div class="orbit o2"></div><div class="hx"></div>
 ${heroIds.map((id,i)=>{const g=BY[id],p=pos[i];return `<div class="fl" data-depth="${p.z}" style="left:${p.l};top:${p.t};width:${p.w}px;height:${p.w}px"><div class="fi" style="--gc:${g.bg};--r0:${p.r0};--r1:${p.r1};animation-delay:${p.d}s;width:100%;height:100%" data-go="#/gift/${g.id}"><img src="${g.img}" alt="">${i===0?`<span class="cap">${esc(g.cn)} · ${fmt(price(g))} TON</span>`:''}</div></div>`}).join('')}<div class="shadow-floor"></div></div></div></section>
 <div class="modes">${[['#/upgrade','spark','Апгрейд','Шанс до 75%, x1.5–x10'],['#/battles','layers','Батлы','До 4 игроков, до 6 раундов'],['#/contracts','model','Контракты','3–10 подарков → один новый'],['#/catalog','grid','Все подарки',POOL.length+' NFT с ценами Fragment']].map(([h,i,a,b])=>`<a class="mode reveal" href="${h}"><span class="ic">${ic(i)}</span><div><b>${a}</b><span>${b}</span></div>${ic('arrow')}</a>`).join('')}</div>
 <div id="cases"></div>${groups.map(([n,f])=>{const cs=CASES.filter(f);return cs.length?`<section class="sec"><div class="sh reveal"><div><span class="eyebrow">Кейсы MILCASE</span><h2>${n}</h2></div></div><div class="cases">${cs.map(caseCard).join('')}</div></section>`:''}).join('')}
 <p class="note" style="margin-top:40px">Каждый кейс: средний возврат 90% от цены (RTP) и около 30% шанс получить подарок дороже кейса. Шансы показаны на странице кейса.</p>`};
P.home.after=()=>{oldHomeAfter&&oldHomeAfter();const a=$('a[href="#cases"]');if(a)a.onclick=e=>{e.preventDefault();$('#cases').scrollIntoView({behavior:'smooth'})}};
/* ---------- case page ---------- */
let openN=1,busy=false;
P.case=id=>{const c=CB[id];if(!c)return P.home();return `<a class="back" href="#/home">${ic('back')}Все кейсы</a>
 <section class="case-hero" style="--c1:${c.c1};--c2:${c.c2}"><div class="ch-l">${caseCover(c,1)}</div><div class="ch-r"><span class="eyebrow" style="color:${c.c1}">Кейс · ${c.items.length} ${plural(c.items.length,'подарок','подарка','подарков')}</span><h1>${esc(c.name)}</h1>
 <div class="ch-stats"><div><small>Цена</small><b>${ton(c.price)}</b></div><div><small>Максимум</small><b>${ton(price(c.items[0]))}</b></div><div><small>Шанс окупа</small><b>${pct(c.okup)}</b></div></div>
 <div class="ch-n"><span>Открыть сразу:</span>${[1,2,3,4,5].map(n=>`<button class="pill ${openN===n?'on':''}" data-n="${n}">x${n}</button>`).join('')}<label class="fast"><input type="checkbox" id="fastC" ${S().fast?'checked':''}> Быстро</label></div>
 <div class="ch-btns"><button class="btn btn-p big" id="openB">${ic('play')}Открыть за ${fmt(c.price*openN)} TON</button></div></div></section>
 <div id="reels" class="reels"></div>
 <section class="sec" style="margin-top:40px"><div class="sh"><div><span class="eyebrow">Содержимое и шансы</span><h2>Что внутри</h2></div></div><div class="cgrid2">${c.items.map((g,i)=>`<a class="ci ${rcls(price(g),c.price)}" href="#/gift/${g.id}"><span class="ci-ch">${pct(c.w[i])}</span><div class="ci-im"><img src="${g.img}" alt="" loading="lazy"></div><b>${esc(g.cn)} #${g.num}</b><small>${esc(g.model)}</small>${ton(price(g))}</a>`).join('')}</div></section>`};
P.case.title='Кейс';
P.case.after=id=>{const c=CB[id];if(!c)return;$$('[data-n]').forEach(b=>b.onclick=()=>{openN=+b.dataset.n;$$('[data-n]').forEach(x=>x.classList.toggle('on',x===b));$('#openB').innerHTML=ic('play')+`Открыть за ${fmt(c.price*openN)} TON`;snd('ui',.3)});
 $('#fastC').onchange=e=>{S().fast=e.target.checked;save()};$('#openB').onclick=()=>openCase(c,openN)};
let CW=148;const RN=()=>MOB()?36:50,RA=()=>MOB()?30:42;
function buildReel(items,w,win,n=50,at=42){const arr=[];for(let i=0;i<n;i++)arr.push(i===at?win:(Math.random()<.25?items[Math.floor(Math.random()*Math.min(4,items.length))]:pickW(items,w)));return arr}
async function openCase(c,n){if(busy)return;const cost=c.price*n;if(S().bal<cost){toast('Недостаточно TON на балансе — продайте подарки из инвентаря');return}
 busy=true;let srvIts=null,wins;if(SRV){const ob=$('#openB');const obh=ob&&ob.innerHTML;if(ob){ob.disabled=true;ob.innerHTML='Открываем…'}try{const r=await api('open',{case:c.id,n});if(ob)ob.innerHTML=obh;srvIts=r.wins;wins=r.wins.map(x=>BY[x.id])}catch(e){busy=false;if(ob){ob.disabled=false;ob.innerHTML=obh}return}}else{setBal(-cost);const s0=S();s0.cs.opened+=n;s0.cs.spent+=cost;wins=Array.from({length:n},()=>pickW(c.items,c.w))}const s=S();
 const box=$('#reels');
 CW=MOB()?126:148;const AT=RA();box.innerHTML=wins.map((g,i)=>`<div class="reel"><div class="mark"></div><div class="rtrack" id="rt${i}">${buildReel(c.items,c.w,g,RN(),AT).map(x=>ri(x,c.price)).join('')}</div></div>`).join('');
 box.scrollIntoView({behavior:'smooth',block:'center'});snd('open',.5);$('#openB').disabled=true;
 const dur=S().fast?1600:6000;const tracks=wins.map((_,i)=>$('#rt'+i));
 requestAnimationFrame(()=>{tracks.forEach(t=>{const W=t.parentElement.clientWidth;const x=-(AT*CW+CW/2-W/2+(Math.random()*.8-.4)*CW);t.style.transition=`transform ${dur}ms cubic-bezier(.08,.72,.12,1)`;t.style.transform=`translateX(${x}px)`});
  let last=-1;const t0=performance.now();const loop=()=>{const m=new DOMMatrix(getComputedStyle(tracks[0]).transform);const idx=Math.floor((-m.m41+tracks[0].parentElement.clientWidth/2)/CW);if(idx!==last){last=idx;snd('tick',.18)}if(performance.now()-t0<dur)requestAnimationFrame(loop)};requestAnimationFrame(loop)});
 setTimeout(()=>{tracks.forEach(t=>t.children[AT]&&t.children[AT].classList.add('won'));const its=srvIts||wins.map(g=>addInv(g,'case'));if(!srvIts)s.cs.won+=wins.reduce((a,g)=>a+price(g),0);wins.forEach(g=>{G.log('case',g.id,`Выпал из кейса «${c.name}»`);pushFeed({g,p:c.price,who:S().nick,you:true})});save();G.updNav();busy=false;$('#openB').disabled=false;setTimeout(()=>{if(MOB())tracks.forEach(t=>{const w=t.children[AT];if(w){t.style.transition='none';t.style.transform='none';t.parentElement.classList.add('done');t.innerHTML='';t.appendChild(w)}});winModal(its,c.price)},350)},dur+150)}

/* ---------- upgrade ---------- */
const UP={st:[],tg:null,q:'',mult:0};
const stakeV=()=>UP.st.reduce((s,u)=>s+invVal(u),0);
const upChance=()=>{const sv=stakeV();if(!UP.tg||!sv)return 0;return Math.min(.75,sv/price(UP.tg)*RTP)};
function wheelSVG(ch){const R=110,C=2*Math.PI*R;return `<svg viewBox="0 0 260 260" class="wheel"><defs><linearGradient id="wg" x1="0" x2="1"><stop offset="0" stop-color="#d8ff5a"/><stop offset="1" stop-color="#9be21f"/></linearGradient></defs><circle cx="130" cy="130" r="${R}" fill="none" stroke="#1a1e2a" stroke-width="26"/><circle id="wArc" cx="130" cy="130" r="${R}" fill="none" stroke="url(#wg)" stroke-width="26" stroke-dasharray="${C*ch} ${C}" transform="rotate(-90 130 130)" style="filter:drop-shadow(0 0 10px rgba(198,255,61,.55));transition:stroke-dasharray .5s"/>${Array.from({length:60},(_,i)=>`<line x1="130" y1="8" x2="130" y2="${i%5?14:20}" stroke="#2f3545" stroke-width="2" transform="rotate(${i*6} 130 130)"/>`).join('')}<g id="wPtr" style="transform-origin:130px 130px"><path d="M130 30 L139 52 L121 52Z" fill="#fff" style="filter:drop-shadow(0 0 6px #fff)"/></g></svg>`}
P.upgrade=()=>`<section style="margin-top:36px"><span class="eyebrow">Апгрейд</span><h2>Улучши свои <span class="grad">подарки</span></h2><p class="sub">Поставь от 1 до 6 подарков из инвентаря и выбери более дорогой. Шанс = стоимость ставки / цена цели × 0,9, максимум 75%.</p></section>
 <div class="upg"><div class="up-col glass"><div class="up-h"><b>Ваша ставка</b><span id="upStake">${ton(0)}</span></div><div class="up-slots" id="upSlots"></div><div class="up-inv" id="upInv"></div></div>
 <div class="up-mid glass"><div class="wheel-w">${wheelSVG(0)}<div class="wheel-c"><b id="upCh">0%</b><small>шанс</small></div></div><div class="up-mult">${[1.5,2,3,5,10].map(m=>`<button class="pill" data-mult="${m}">x${m}</button>`).join('')}</div><button class="btn btn-p big" id="upGo">${ic('spark')}Апгрейд</button><label class="fast"><input type="checkbox" id="fastU" ${S().fast?'checked':''}> Быстро</label><div class="up-hist" id="upHist"></div></div>
 <div class="up-col glass"><div class="up-h"><b>Цель</b><span id="upTg">—</span></div><div class="sbox" style="margin-bottom:10px">${ic('search')}<input class="inp" id="upQ" placeholder="Поиск подарка…"></div><div class="up-inv" id="upList"></div></div></div>`;
P.upgrade.title='Апгрейд';
function upRender(){const s=S();UP.st=UP.st.filter(u=>s.inv.some(x=>x.u===u));const sv=stakeV();
 $('#upStake').innerHTML=ton(sv);$('#upSlots').innerHTML=Array.from({length:6},(_,i)=>{const u=UP.st[i];const it=u&&s.inv.find(x=>x.u===u);return it?`<div class="slot f" data-unst="${u}"><img src="${BY[it.id].th}" alt=""><span>${fmt(price(BY[it.id]))}</span></div>`:'<div class="slot">+</div>'}).join('');
 $('#upInv').innerHTML=s.inv.length?[...s.inv].sort((a,b)=>price(BY[b.id])-price(BY[a.id])).map(it=>ri(BY[it.id],sv||10,`data-st="${it.u}" class="${UP.st.includes(it.u)?'sel':''}"`).replace('class="ri ','class="ri '+(UP.st.includes(it.u)?'sel ':''))).join(''):`<div class="empty" style="padding:24px">Инвентарь пуст — <a href="#/home" style="color:#c6ff3d">откройте кейс</a></div>`;
 const q=UP.q.toLowerCase();const list=POOL.filter(g=>price(g)>sv&&(!q||(gname(g)+' '+g.model).toLowerCase().includes(q))).sort((a,b)=>price(a)-price(b));
 if(UP.tg&&price(UP.tg)<=sv)UP.tg=null;
 $('#upList').innerHTML=sv?list.map(g=>ri(g,sv,`data-tg="${g.id}"`).replace('class="ri ','class="ri '+(UP.tg===g?'sel ':''))).join('')||'<div class="empty" style="padding:24px">Нет подарков дороже ставки</div>':'<div class="empty" style="padding:24px">Сначала выберите ставку слева</div>';
 $('#upTg').innerHTML=UP.tg?ton(price(UP.tg)):'—';const ch=upChance();$('#upCh').textContent=(ch*100).toFixed(1).replace('.',',')+'%';const C=2*Math.PI*110;$('#wArc').setAttribute('stroke-dasharray',`${C*ch} ${C}`);$('#upGo').disabled=!ch}
P.upgrade.after=()=>{upRender();let spinning=false;
 $('#upInv').onclick=e=>{if(spinning)return;const b=e.target.closest('[data-st]');if(!b)return;const u=b.dataset.st;UP.st.includes(u)?UP.st=UP.st.filter(x=>x!==u):UP.st.length<6?UP.st.push(u):toast('Максимум 6 подарков');snd('ui',.25);upRender()};
 $('#upSlots').onclick=e=>{const b=e.target.closest('[data-unst]');if(b&&!spinning){UP.st=UP.st.filter(x=>x!==b.dataset.unst);upRender()}};
 $('#upList').onclick=e=>{if(spinning)return;const b=e.target.closest('[data-tg]');if(!b)return;UP.tg=BY[b.dataset.tg];snd('ui',.25);upRender()};
 $('#upQ').oninput=e=>{UP.q=e.target.value;upRender()};$('#fastU').onchange=e=>{S().fast=e.target.checked;save()};
 $$('[data-mult]').forEach(b=>b.onclick=()=>{const sv=stakeV();if(!sv)return toast('Сначала выберите ставку');const want=sv*+b.dataset.mult;const c=POOL.filter(g=>price(g)>sv).sort((a,b)=>Math.abs(price(a)-want)-Math.abs(price(b)-want))[0];if(c){UP.tg=c;upRender()}});
 let rot=0;$('#upGo').onclick=async()=>{let ch=upChance();if(!ch||spinning)return;spinning=true;$('#upGo').disabled=true;let win,srvR=null;const tg0=UP.tg;if(SRV){try{srvR=await api('upgrade',{us:UP.st,target:UP.tg.id});win=srvR.win;ch=srvR.chance}catch(e){spinning=false;upRender();return}}else win=Math.random()<ch;const ang=win?Math.random()*ch*360*.96+ch*360*.02:ch*360+Math.random()*(360-ch*360)*.96+ (360-ch*360)*.02;
  const dur=S().fast?1500:4600;rot=rot-rot%360+360*(S().fast?3:6)+ang;const p=$('#wPtr');p.style.transition=`transform ${dur}ms cubic-bezier(.12,.75,.15,1)`;p.style.transform=`rotate(${rot}deg)`;snd('open',.4);
  setTimeout(()=>{const s=S();const stake=[...UP.st],tg=tg0;if(!srvR)rmInv(stake);let res;if(win){res=srvR?srvR.item:addInv(tg,'upgrade');if(!srvR)s.cs.uw++;snd('uwin',.6);G.log('upgrade',tg.id,`Апгрейд успешен (${(ch*100).toFixed(1)}%)`);pushFeed({g:tg,p:price(tg)/2,who:s.nick,you:true})}else{if(!srvR)s.cs.ul++;snd('ulose',.6);hap('lose');G.log('upgrade',null,`Апгрейд не удался (${(ch*100).toFixed(1)}%)`)}
   UP.st=[];save();G.updNav();$('#upHist').insertAdjacentHTML('afterbegin',`<div class="uh ${win?'w':'l'}"><img src="${tg.th}" alt="">${win?'Успех':'Неудача'} · ${(ch*100).toFixed(1)}%</div>`);
   spinning=false;upRender();if(win)winModal([res],price(tg)/2,'Апгрейд успешен');else toast('Не повезло — ставка сгорела')},dur+100)}};
/* ---------- battles ---------- */
const BT={cases:[],n:2,run:false};
P.battles=()=>`<section style="margin-top:36px"><span class="eyebrow">Батлы</span><h2>Битва <span class="grad">кейсов</span></h2><p class="sub">Выберите до 6 кейсов и число игроков. Все открывают одни и те же кейсы; у кого сумма дропа больше — забирает все подарки. Соперники — боты.</p></section>
 <div id="btWrap"></div>`;
P.battles.title='Батлы';
function btSetup(){const cost=BT.cases.reduce((s,id)=>s+CB[id].price,0);$('#btWrap').innerHTML=`<div class="bt-set"><div class="glass bt-pick"><div class="up-h"><b>Кейсы</b><span>нажмите, чтобы добавить</span></div><div class="bt-cases">${CASES.map(c=>`<button class="bt-c" data-addc="${c.id}" style="--c1:${c.c1};--c2:${c.c2}">${caseCover(c)}<b>${esc(c.name)}</b>${ton(c.price)}</button>`).join('')}</div></div>
 <div class="glass bt-sum"><div class="up-h"><b>Раунды · ${BT.cases.length}/6</b><span>${ton(cost)}</span></div><div class="bt-rounds">${BT.cases.map((id,i)=>`<div class="bt-r" data-rmc="${i}"><img src="${CB[id].items[0].th}" alt=""><span>${i+1}. ${esc(CB[id].name)}</span>${ic('x')}</div>`).join('')||'<div class="empty" style="padding:20px">Добавьте кейсы слева</div>'}</div>
 <div class="up-h" style="margin-top:16px"><b>Игроки</b></div><div class="pills">${[2,3,4].map(n=>`<button class="pill ${BT.n===n?'on':''}" data-pn="${n}">${n===2?'1 на 1':n===3?'1 на 1 на 1':'1×1×1×1'}</button>`).join('')}</div>
 <button class="btn btn-p big" id="btGo" style="margin-top:18px;width:100%;justify-content:center" ${BT.cases.length?'':'disabled'}>${ic('layers')}Начать батл за ${fmt(cost)} TON</button></div></div>`;
 $$('[data-addc]').forEach(b=>b.onclick=()=>{if(BT.cases.length>=6)return toast('Максимум 6 раундов');BT.cases.push(b.dataset.addc);snd('ui',.25);btSetup()});
 $$('[data-rmc]').forEach(b=>b.onclick=()=>{BT.cases.splice(+b.dataset.rmc,1);btSetup()});
 $$('[data-pn]').forEach(b=>b.onclick=()=>{BT.n=+b.dataset.pn;btSetup()});$('#btGo').onclick=btStart}
P.battles.after=()=>btSetup();
const VH=124;
async function btStart(){const cost=BT.cases.reduce((s,id)=>s+CB[id].price,0);if(S().bal<cost)return toast('Недостаточно TON на балансе');let plan=null;if(SRV){try{plan=await api('battle',{cases:BT.cases,n:BT.n})}catch(e){return}}else setBal(-cost);
 const bots=plan?plan.bots:[...BOTS].sort(()=>Math.random()-.5).slice(0,BT.n-1);const pl=[{name:S().nick,you:true,tot:0,items:[]},...bots.map(b=>({name:b,tot:0,items:[]}))];
 $('#btWrap').innerHTML=`<div class="arena" style="--n:${pl.length}">${pl.map((p,i)=>`<div class="pcol ${p.you?'you':''}" id="pc${i}"><div class="ph"><span class="pav">${esc(p.name[0].toUpperCase())}</span><b>${esc(p.name)}${p.you?' (вы)':' · бот'}</b><span class="ptot" id="pt${i}">${ton(0)}</span></div><div class="vreel"><div class="vmark"></div><div class="vtrack" id="vt${i}"></div></div><div class="pdrops" id="pd${i}"></div></div>`).join('')}</div><div class="bt-round" id="btRound"></div>`;
 const w=ms=>new Promise(r=>setTimeout(r,ms));const fast=S().fast,dur=fast?1100:2800;
 for(let r=0;r<BT.cases.length;r++){const c=CB[BT.cases[r]];$('#btRound').innerHTML=`Раунд ${r+1} из ${BT.cases.length} · ${esc(c.name)}`;snd('open',.35);
  const res=plan?plan.rounds[r].map(id=>BY[id]):pl.map(()=>pickW(c.items,c.w));
  pl.forEach((p,i)=>{const t=$('#vt'+i);const arr=buildReel(c.items,c.w,res[i],34,28);t.style.transition='none';t.style.transform='translateY(0)';t.innerHTML=arr.map(x=>`<div class="vi ${rcls(price(x),c.price)}"><img src="${x.th||x.img}" alt=""><span>${fmt(price(x))}</span></div>`).join('');
   requestAnimationFrame(()=>requestAnimationFrame(()=>{const H=t.parentElement.clientHeight;t.style.transition=`transform ${dur}ms cubic-bezier(.1,.75,.15,1)`;t.style.transform=`translateY(${-(28*VH+VH/2-H/2)}px)`}))});
  await w(dur+120);
  pl.forEach((p,i)=>{p.tot+=price(res[i]);p.items.push(res[i]);$('#pt'+i).innerHTML=ton(p.tot);$('#pd'+i).insertAdjacentHTML('beforeend',`<div class="pdi ${rcls(price(res[i]),c.price)}"><img src="${res[i].th||res[i].img}" alt=""><span>${fmt(price(res[i]))}</span></div>`)});
  sndWin(rcls(Math.max(...res.map(price)),c.price));await w(fast?250:700)}
 const mx=Math.max(...pl.map(p=>p.tot));const top=pl.filter(p=>p.tot===mx);const winner=plan?pl[plan.winner]:top[Math.floor(Math.random()*top.length)];const wi=pl.indexOf(winner);$('#pc'+wi).classList.add('winner');
 const all=pl.flatMap(p=>p.items);const total=all.reduce((s,g)=>s+price(g),0);const s=S();
 if(winner.you){const its=plan?plan.items:all.map(g=>addInv(g,'battle'));if(!plan)s.cs.bw++;snd('bwin',.6);G.log('battle',null,`Победа в батле: ${all.length} подарков на ${fmt(total)} TON`);save();G.updNav();
  $('#btRound').innerHTML=`<b class="bt-win">Победа! Вы забираете ${all.length} ${plural(all.length,'подарок','подарка','подарков')} на ${fmt(total)} TON</b> <button class="btn btn-g btn-sm" id="btAgain">Новый батл</button>`;setTimeout(()=>winModal(its,cost/ BT.n,'Победа в батле'),600)}
 else{if(!plan)s.cs.bl++;snd('ulose',.5);G.log('battle',null,`Поражение в батле, победил ${winner.name}`);save();$('#btRound').innerHTML=`<b class="bt-lose">Победил ${esc(winner.name)} · ${fmt(winner.tot)} TON</b> <button class="btn btn-g btn-sm" id="btAgain">Новый батл</button>`}
 $('#btAgain').onclick=btSetup}
/* ---------- contracts ---------- */
const CT={sel:[]};
P.contracts=()=>`<section style="margin-top:36px"><span class="eyebrow">Контракты</span><h2>Обмен <span class="grad">3–10 подарков</span></h2><p class="sub">Выберите от 3 до 10 подарков из инвентаря. Взамен выпадет один подарок стоимостью от 25% до 400% от суммы; средний результат — 90% суммы.</p></section>
 <div class="ct"><div class="glass ct-inv"><div class="up-h"><b>Инвентарь</b><span>выбрано <b id="ctN">0</b>/10</span></div><div class="up-inv" id="ctInv"></div></div>
 <div class="glass ct-sum"><div class="ct-card" id="ctCard"><div class="ct-q">?</div></div><div class="up-h"><b>Сумма</b><span id="ctS">${ton(0)}</span></div><div class="up-h"><b>Возможный результат</b><span id="ctR">—</span></div><button class="btn btn-p big" id="ctGo" style="width:100%;justify-content:center" disabled>${ic('model')}Подписать контракт</button></div></div>`;
P.contracts.title='Контракты';
function ctRange(sv){let c=POOL.filter(g=>price(g)>=sv*.25&&price(g)<=sv*4);if(c.length<2)c=POOL;return c}
function ctRender(){const s=S();CT.sel=CT.sel.filter(u=>s.inv.some(x=>x.u===u));const sv=CT.sel.reduce((a,u)=>a+invVal(u),0);
 $('#ctInv').innerHTML=s.inv.length?[...s.inv].sort((a,b)=>price(BY[b.id])-price(BY[a.id])).map(it=>ri(BY[it.id],sv||10,`data-ct="${it.u}"`).replace('class="ri ','class="ri '+(CT.sel.includes(it.u)?'sel ':''))).join(''):`<div class="empty" style="padding:24px">Инвентарь пуст — <a href="#/home" style="color:#c6ff3d">откройте кейс</a></div>`;
 $('#ctN').textContent=CT.sel.length;$('#ctS').innerHTML=ton(sv);const r=sv?ctRange(sv).map(price):[];$('#ctR').innerHTML=r.length?`${fmt(Math.min(...r))} – ${fmt(Math.max(...r))} TON`:'—';$('#ctGo').disabled=CT.sel.length<3}
P.contracts.after=()=>{ctRender();let busyC=false;
 $('#ctInv').onclick=e=>{if(busyC)return;const b=e.target.closest('[data-ct]');if(!b)return;const u=b.dataset.ct;CT.sel.includes(u)?CT.sel=CT.sel.filter(x=>x!==u):CT.sel.length<10?CT.sel.push(u):toast('Максимум 10 подарков');snd('ui',.25);ctRender()};
 $('#ctGo').onclick=async()=>{if(CT.sel.length<3||busyC)return;busyC=true;const sv=CT.sel.reduce((a,u)=>a+invVal(u),0);let g,srvC=null;if(SRV){try{srvC=await api('contract',{us:CT.sel});g=BY[srvC.item.id]}catch(e){busyC=false;return}}else{const cand=ctRange(sv);const w=solveW(cand.map(price),sv*RTP);g=pickW(cand,w)}
  const card=$('#ctCard');card.classList.add('spin');snd('open',.4);rmInv([...CT.sel]);CT.sel=[];save();ctRender();
  setTimeout(()=>{card.classList.remove('spin');card.innerHTML=`<img src="${g.img}" alt=""><b>${esc(gname(g))}</b>${ton(price(g))}`;card.classList.add('done');const it=srvC?srvC.item:addInv(g,'contract');if(!srvC)S().cs.con++;G.log('contract',g.id,`Контракт на ${fmt(sv)} TON`);pushFeed({g,p:sv,who:S().nick,you:true});save();G.updNav();busyC=false;setTimeout(()=>winModal([it],sv,'Результат контракта'),500)},S().fast?900:2200)}};
/* ---------- profile: inventory ---------- */
const oldProf=P.profile,oldProfAfter=P.profile.after;let invSort='price';
P.profile=()=>{const s=S(),inv=[...s.inv].sort(invSort==='price'?(a,b)=>price(BY[b.id])-price(BY[a.id]):(a,b)=>b.t-a.t);const tot=inv.reduce((a,it)=>a+price(BY[it.id]),0);const cs=s.cs;
 return oldProf()+`<section class="sec" style="margin-top:30px"><div class="sh"><div><span class="eyebrow">Инвентарь</span><h2>Мои подарки · ${inv.length}</h2><p class="sub">На ${fmt(tot)} TON. Продажа возвращает floor-цену на баланс.</p></div><div class="my-tools"><select class="sel" id="invSort" style="width:auto"><option value="price" ${invSort==='price'?'selected':''}>Сначала дорогие</option><option value="new" ${invSort==='new'?'selected':''}>Сначала новые</option></select>${inv.length?`<button class="btn btn-g btn-sm" id="sellAllInv">Продать всё · ${fmt(tot)}</button>`:''}</div></div>
 <div class="kpis">${[['Открыто кейсов',cs.opened,'#c6ff3d'],['Апгрейды',cs.uw+' / '+(cs.uw+cs.ul),'#8b5cff'],['Батлы',cs.bw+' / '+(cs.bw+cs.bl),'#ffc94a'],['Лучший дроп',cs.best&&BY[cs.best]?fmt(price(BY[cs.best]))+' TON':'—','#9be21f']].map(([a,b,c])=>`<div class="kpi glass" style="--kc:${c}"><small>${a}</small><b style="font-size:26px">${b}</b></div>`).join('')}</div>
 ${Object.keys(s.pend||{}).length?`<div class="wd-pend glass"><b>Заявки на вывод</b>${Object.values(s.pend).filter(x=>BY[x.id]).map(x=>`<div><img src="${BY[x.id].th}" alt="">${esc(gname(BY[x.id]))}<span>на рассмотрении</span></div>`).join('')}</div>`:''}<div class="inv-g" style="margin-top:18px">${inv.map(it=>{const g=BY[it.id];return `<div class="inv-it ${rcls(price(g),20)}"><a href="#/gift/${g.id}"><img src="${g.img}" alt=""></a><b>${esc(gname(g))}</b>${ton(price(g))}<div class="inv-b"><button class="ibtn" data-sellinv="${it.u}">Продать</button><button class="ibtn" data-wdinv="${it.u}">Вывести</button><a class="ibtn" href="#/upgrade" data-upinv="${it.u}">Апгрейд</a></div></div>`}).join('')||'<div class="empty" style="grid-column:1/-1"><b>Инвентарь пуст</b><p style="margin-bottom:16px">Откройте первый кейс</p><a class="btn btn-p btn-sm" href="#/home">К кейсам</a></div>'}</div></section>`};
P.profile.after=()=>{oldProfAfter&&oldProfAfter();const so=$('#invSort');if(so)so.onchange=e=>{invSort=e.target.value;G.go(true)};
 const sa=$('#sellAllInv');if(sa)sa.onclick=()=>{const m=modal(`<h3>Продать весь инвентарь?</h3><div class="fld"><button class="btn btn-g btn-sm" data-close>Отмена</button><button class="btn btn-p btn-sm" id="ok">Продать</button></div>`);$('#ok',m).onclick=async()=>{const v=await sell(S().inv.map(x=>x.u));toast(`Продано на ${fmt(v)} TON`);m.close();G.go(true)}};
 $$('[data-wdinv]').forEach(b=>b.onclick=()=>withdrawDlg(b.dataset.wdinv,()=>G.go(true)));
 $$('[data-sellinv]').forEach(b=>b.onclick=async()=>{const v=await sell([b.dataset.sellinv]);toast(`Продано за ${fmt(v)} TON`);G.go(true)});
 $$('[data-upinv]').forEach(b=>b.onclick=()=>{UP.st=[b.dataset.upinv];UP.tg=null})};
/* gift page: price */
const oldGiftAfter=P.gift.after;P.gift.after=id=>{oldGiftAfter&&oldGiftAfter(id);const g=BY[id];const kv=$('.kv');if(g&&kv)kv.insertAdjacentHTML('afterbegin',`<div><small>Цена (floor Fragment)</small><b>${price(g)!=null?ton(price(g)):'нет листингов'}</b></div>`);
 const inC=CASES.filter(c=>c.items.includes(g));if(g&&inC.length)$('.det-act').insertAdjacentHTML('beforeend',`<div class="inc">Выпадает из: ${inC.map(c=>`<a href="#/case/${c.id}">${esc(c.name)}</a>`).join(', ')}</div>`)};

/* ---------- Telegram Mini App ---------- */
const TG=window.Telegram&&Telegram.WebApp&&Telegram.WebApp.initData!==undefined&&Telegram.WebApp.platform!=='unknown'?Telegram.WebApp:null;
const hap=t=>{try{TG&&TG.HapticFeedback&&(t==='win'?TG.HapticFeedback.notificationOccurred('success'):t==='lose'?TG.HapticFeedback.notificationOccurred('error'):TG.HapticFeedback.impactOccurred('light'))}catch(e){}};
if(TG){try{TG.ready();TG.expand();TG.setHeaderColor&&TG.setHeaderColor('#08090d');TG.setBackgroundColor&&TG.setBackgroundColor('#06070a');TG.disableVerticalSwipes&&TG.disableVerticalSwipes();document.documentElement.classList.add('tg');
 const u=TG.initDataUnsafe&&TG.initDataUnsafe.user;if(u&&(S().nick==='Collector'||!S().nick)){S().nick=u.username||u.first_name||'Collector';save()}
 if(u&&u.photo_url&&!S().avatar){S().avatar=null}
 TG.BackButton&&(TG.BackButton.onClick(()=>history.back()),addEventListener('hashchange',()=>{const h=location.hash;(h&&h!=='#/home'&&h!=='#/'&&h!=='#')?TG.BackButton.show():TG.BackButton.hide()}));
}catch(e){}}
/* ---------- boot ---------- */
window.GVNAVMAP={case:'home',gift:'catalog',collection:'collections',favorites:'profile',my:'profile',stats:'profile'};
NAV.splice(0,NAV.length,['home','Кейсы'],['upgrade','Апгрейд'],['battles','Батлы'],['contracts','Контракты'],['catalog','Подарки'],['collections','Коллекции'],['profile','Профиль']);
window.GV_BOOT=()=>{if(SRV)api('state').then(()=>{if(/^#\/(profile|upgrade|contracts)/.test(location.hash))G.go(true)}).catch(()=>{});for(let i=0;i<14;i++)botDrop();setTimeout(()=>{renderFeed();G.updNav()},50);(function loop(){setTimeout(()=>{botDrop();loop()},3500+Math.random()*4500)})()};
})();
