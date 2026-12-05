// ===== Мегаполис: данные =====
export const N=56;
export const STYLES={
 eu:{name:'Европейский',walls:[0xf2e2c4,0xe8c9a0,0xf0d0c8,0xdcd2bd,0xf5ecd9,0xe3b98f],roofs:[0xb5482f,0x9c3b25,0x6e4a3a,0x4f5a66],trim:0xffffff,win:0x2c3e50},
 us:{name:'Американский',walls:[0xd8dde3,0xb9c7d6,0xe9e3d3,0xc9b79c,0xf4f4f0,0xa9b8a0],roofs:[0x3b3f45,0x5a4a3f,0x2f3a46],trim:0xffffff,win:0x1f3347},
 ru:{name:'Российский',walls:[0xd9cfbf,0xc7bba8,0xe6dccb,0xb7a58c,0xd4c39b,0xa8b2b8],roofs:[0x3c7a45,0x4f5a66,0x8a3b2f,0x2f5f8a],trim:0xf4efe6,win:0x24323f},
 as:{name:'Азиатский',walls:[0xf3efe6,0xe6d5c3,0xd94b3b,0xf2f2f2,0xc9d6c8],roofs:[0x2c3138,0x8a2a22,0x3d5a4a],trim:0xb2332a,win:0x223344},
 me:{name:'Ближневосточный',walls:[0xead7b5,0xf1e4cc,0xdcc39a,0xf7f1e4,0xcfae7f],roofs:[0xd9c49a,0x2f7f9a,0xc9a45a],trim:0xb88a4a,win:0x2b2f3a},
 sc:{name:'Скандинавский',walls:[0xa83a2c,0xe0b33a,0x3a6ea5,0xf2f2ee,0x5b8a5a,0x2f3a46],roofs:[0x2b2b2b,0x3a3a3a,0x5a2e24],trim:0xffffff,win:0x1f2a33},
 fu:{name:'Футуристический',walls:[0xf4f7fa,0xdfe9f0,0xc8e6ea,0xe8edf2,0xb9d3ff],roofs:[0x9fe3e0,0x7fb8ff,0xffffff],trim:0x34d1c9,win:0x0e2a3a}};
export const STYLE_KEYS=Object.keys(STYLES);
// зоны: R жилая, C коммерция, O офисы, I промышленность
export const ZONES={
 R:{name:'Жилая',color:0x4caf50,levels:3,forms:3},
 C:{name:'Коммерческая',color:0x2f8fe0,levels:3,forms:3},
 O:{name:'Офисная',color:0x00acc1,levels:3,forms:2},
 I:{name:'Промышленная',color:0xf0b429,levels:3,forms:2}};
// названия типов зданий для зон (по уровню и форме)
export const ZNAMES={
 R:[['Частный дом','Коттедж','Дуплекс'],['Таунхаус','Малоэтажный дом','Дом с мансардой'],['Многоэтажка','Жилой комплекс','Жилой небоскрёб']],
 C:[['Кафе','Магазин у дома','Пекарня'],['Ресторан','Супермаркет','Гостиница'],['Торговый центр','Гипермаркет','Отель-башня']],
 O:[['Офис','Коворкинг'],['Бизнес-центр','Банк'],['Небоскрёб','Штаб-квартира']],
 I:[['Мастерская','Склад'],['Фабрика','Логистический центр'],['Завод','Химкомбинат']]};
// жители и рабочие места по уровню
export const ZCAP={R:[6,24,90],C:[5,16,45],O:[8,30,110],I:[10,28,70]};
// сервисные и особые здания. w,h — размер в клетках
export const SERV={
 // энергия
 coal:{cat:'pow',name:'Угольная ТЭС',w:2,h:2,cost:9000,up:180,pow:120,poll:9,jobs:30,desc:'Много энергии, сильно загрязняет воздух'},
 wind:{cat:'pow',name:'Ветряк',w:1,h:1,cost:1800,up:25,pow:14,jobs:2,desc:'Чистая энергия, немного'},
 solar:{cat:'pow',name:'Солнечная станция',w:2,h:2,cost:6000,up:60,pow:45,jobs:6,desc:'Чистая энергия, ночью слабее'},
 // вода
 pump:{cat:'wat',name:'Насосная станция',w:1,h:1,cost:2500,up:40,wat:60,jobs:6,needWater:true,desc:'Ставится у воды'},
 tower:{cat:'wat',name:'Водонапорная башня',w:1,h:1,cost:1500,up:25,wat:20,jobs:2,desc:'Немного воды где угодно'},
 sewage:{cat:'wat',name:'Очистные сооружения',w:2,h:2,cost:7000,up:110,sew:140,jobs:15,needWater:true,desc:'Канализация, у воды'},
 // мусор, отопление, газ, связь
 landfill:{cat:'util',name:'Мусорный полигон',w:2,h:2,cost:3000,up:50,trash:80,poll:5,jobs:10,veh:'garbage',desc:'Вывоз мусора, мусоровозы'},
 incin:{cat:'util',name:'Мусоросжигательный завод',w:2,h:2,cost:8000,up:120,trash:160,pow:20,poll:6,jobs:18,veh:'garbage',desc:'Мусор и немного энергии'},
 heat:{cat:'util',name:'Котельная',w:1,h:1,cost:2600,up:40,heat:70,poll:2,jobs:6,desc:'Отопление (важно зимой)'},
 gas:{cat:'util',name:'Газораспределительная станция',w:1,h:1,cost:2200,up:30,gasv:90,jobs:4,desc:'Газоснабжение'},
 net:{cat:'util',name:'Вышка связи',w:1,h:1,cost:1200,up:20,netv:100,jobs:2,desc:'Интернет'},
 repair:{cat:'util',name:'Инженерная служба',w:1,h:1,cost:2400,up:45,rad:14,veh:'repair',jobs:12,desc:'Ремонтные бригады устраняют аварии'},
 // безопасность и здоровье
 police:{cat:'safe',name:'Полицейский участок',w:1,h:1,cost:3000,up:60,rad:10,veh:'police',cov:'crime',jobs:20,desc:'Снижает преступность, выезжает на вызовы'},
 fire:{cat:'safe',name:'Пожарная часть',w:1,h:1,cost:3000,up:60,rad:10,veh:'fire',cov:'fire',jobs:20,desc:'Тушит пожары'},
 clinic:{cat:'safe',name:'Поликлиника',w:1,h:1,cost:2500,up:50,rad:8,veh:'amb',cov:'health',jobs:15,desc:'Здоровье жителей'},
 hosp:{cat:'safe',name:'Больница',w:2,h:2,cost:9000,up:160,rad:16,veh:'amb',cov:'health',jobs:60,desc:'Большой радиус, скорая помощь'},
 // образование
 kinder:{cat:'edu',name:'Детский сад',w:1,h:1,cost:1800,up:35,rad:7,cov:'edu',edu:1,jobs:8,desc:'Нужен молодым семьям'},
 school:{cat:'edu',name:'Школа',w:2,h:1,cost:4000,up:70,rad:10,cov:'edu',edu:2,jobs:25,desc:'Среднее образование'},
 univ:{cat:'edu',name:'Университет',w:2,h:2,cost:15000,up:250,rad:22,cov:'edu',edu:3,jobs:60,desc:'Высшее образование для офисов'},
 library:{cat:'edu',name:'Библиотека',w:1,h:1,cost:1600,up:25,rad:9,cov:'edu',edu:1,happy:3,jobs:5,desc:'Образование и досуг'},
 // транспорт
 busdep:{cat:'tr',name:'Автобусный парк',w:2,h:1,cost:4000,up:80,rad:16,veh:'bus',cov:'transit',jobs:30,desc:'Автобусы, меньше пробок'},
 tram:{cat:'tr',name:'Трамвайное депо',w:2,h:1,cost:6000,up:100,rad:14,veh:'tram',cov:'transit',jobs:30,desc:'Трамваи ездят по улицам'},
 metro:{cat:'tr',name:'Станция метро',w:1,h:1,cost:8000,up:120,rad:9,cov:'transit',jobs:12,desc:'Пассажиры уходят под землю'},
 taxi:{cat:'tr',name:'Таксопарк',w:1,h:1,cost:2000,up:30,rad:12,veh:'taxi',cov:'transit',jobs:20,desc:'Такси по городу'},
 station:{cat:'tr',name:'Ж/д вокзал',w:3,h:2,cost:16000,up:200,rad:20,cov:'transit',tour:15,jobs:40,train:true,desc:'Поезда, туристы, экспорт'},
 airport:{cat:'tr',name:'Аэропорт',w:5,h:3,cost:60000,up:600,tour:60,jobs:150,plane:true,desc:'Самолёты, туризм, экспорт'},
 // досуг
 park:{cat:'fun',name:'Сквер',w:1,h:1,cost:600,up:10,happy:6,lv:4,desc:'Деревья и скамейки'},
 bpark:{cat:'fun',name:'Городской парк',w:2,h:2,cost:3000,up:40,happy:16,lv:9,desc:'Большой парк с прудом'},
 plaza:{cat:'fun',name:'Городская площадь',w:2,h:2,cost:2500,up:20,happy:10,lv:8,tour:5,desc:'Площадь с фонтаном'},
 statue:{cat:'fun',name:'Памятник',w:1,h:1,cost:1500,up:5,happy:5,lv:6,tour:3,desc:'Достопримечательность'},
 stadium:{cat:'fun',name:'Стадион',w:3,h:3,cost:25000,up:300,happy:20,tour:25,jobs:60,ev:'match',desc:'Матчи и концерты'},
 theater:{cat:'fun',name:'Театр',w:2,h:1,cost:8000,up:90,happy:10,tour:10,jobs:25,desc:'Культура'},
 museum:{cat:'fun',name:'Музей',w:2,h:2,cost:10000,up:100,happy:8,tour:18,jobs:20,desc:'Туристы'},
 sport:{cat:'fun',name:'Спорткомплекс',w:2,h:2,cost:7000,up:80,happy:12,jobs:20,cov:'health',rad:8,desc:'Здоровье и досуг'},
 // администрация
 hall:{cat:'adm',name:'Мэрия',w:2,h:2,cost:12000,up:100,happy:5,jobs:40,unique:true,desc:'Открывает законы и выборы'}};
export const CATS={road:'Дороги',zone:'Зоны',pow:'Энергия',wat:'Вода',util:'Коммуналка',safe:'Безопасность',edu:'Образование',tr:'Транспорт',fun:'Досуг',adm:'Мэрия',tool:'Инструменты'};
export const ROADS={street:{name:'Улица',cost:40,cap:6,lanes:2},avenue:{name:'Проспект',cost:110,cap:14,lanes:4},highway:{name:'Магистраль',cost:220,cap:24,lanes:6}};
export const LAWS={
 eco:{name:'Экологический контроль',desc:'Загрязнение −35%, доход промышленности −10%',cost:30},
 freebus:{name:'Бесплатный проезд',desc:'Пассажиров транспорта больше, машин меньше, расходы растут',cost:80},
 wages:{name:'Повышенные зарплаты бюджетникам',desc:'Службы работают на 25% эффективнее',cost:120},
 smallbiz:{name:'Льготы малому бизнесу',desc:'Спрос на коммерцию +20%, налог с неё −3%',cost:0},
 energy:{name:'Энергосбережение',desc:'Потребление энергии и воды −15%, счастье −2',cost:10},
 housing:{name:'Доступное жильё',desc:'Спрос на жильё +20%, стоимость жилья ниже',cost:60},
 social:{name:'Социальная программа',desc:'Счастье +6, преступность −20%',cost:90},
 night:{name:'Ночная экономика',desc:'Коммерция ночью +15% дохода, шум +',cost:0}};
const FN=['Александр','Мария','Дмитрий','Анна','Иван','Елена','Сергей','Ольга','Михаил','Наталья','Андрей','Татьяна','Алексей','Ирина','Никита','Полина','Артём','Дарья','Егор','Ксения','Максим','Виктория','Кирилл','София','Роман','Алина','Павел','Юлия','Олег','Вера'];
const LN=['Иванов','Смирнов','Кузнецов','Попов','Васильев','Петров','Соколов','Михайлов','Новиков','Фёдоров','Морозов','Волков','Алексеев','Лебедев','Семёнов','Егоров','Павлов','Козлов','Степанов','Николаев','Орлов','Андреев','Макаров','Никитин','Захаров'];
const JOBS={R:['Пенсионер','Студент','Школьник','Безработный'],C:['Продавец','Повар','Официант','Администратор','Бариста','Кассир'],O:['Программист','Бухгалтер','Менеджер','Юрист','Аналитик','Дизайнер'],I:['Рабочий','Инженер','Оператор станка','Водитель погрузчика','Технолог','Сварщик'],S:['Врач','Учитель','Полицейский','Пожарный','Водитель автобуса','Медсестра']};
const EDU=['Без образования','Школа','Колледж','Высшее'];
export function rng(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return ((s>>>0)%100000)/100000}}
export function person(seed,eduLevel){const r=rng(seed*7919+13);const fem=r()<0.5;const fn=FN[Math.floor(r()*FN.length)];let ln=LN[Math.floor(r()*LN.length)];
 const femName=['Мария','Анна','Елена','Ольга','Наталья','Татьяна','Ирина','Полина','Дарья','Ксения','Виктория','София','Алина','Юлия','Вера'].includes(fn);if(femName)ln+='а';
 const age=Math.floor(4+r()*80);let edu=Math.min(3,Math.max(0,Math.round(eduLevel+r()*1.2-0.6)));if(age<17)edu=Math.min(edu,1);
 let job;if(age<7)job='Дошкольник';else if(age<18)job='Школьник';else if(age>66)job='Пенсионер';else{const k=edu>=3?(r()<0.6?'O':'S'):edu==2?(r()<0.5?'C':'I'):(r()<0.6?'I':'C');const L=JOBS[k];job=L[Math.floor(r()*L.length)]}
 const inc=job==='Пенсионер'?18000+Math.floor(r()*8000):job.match(/кольник|Студент|Дошкольник/)?0:Math.floor((28000+edu*22000)*(0.7+r()*0.7));
 return {name:fn+' '+ln,age,edu:EDU[edu],job,inc,sat:Math.floor(40+r()*55)}}
export const MONTHS=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
