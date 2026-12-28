import {SIZE,SITES,ROCKS,placesAt,goneAt,BOSS_CELLS,MIN_MARCH,at,zone,canLive,pointOf,squadOf,marchOffer,headGold,BOSS,BOSS_HEALTH,bossRound,bossDamage,bossWounds,bossReward,walk,STRIKE,strikeBlock,strikeGold,strikeLoad,strikeWalk} from "./map-world.mjs";
import {MOON,moonOf,moonRoad,moonWords} from "./moon.mjs";
import {clanError,crestColor,crestNode,paintCrest} from "./clan-view.mjs";
import {raidChance} from "./wall-world.mjs";
import {bossDust,dustText,mapDust} from "./dust-world.mjs";
import {FORT,FORTS,fortOf,landOf} from "./fort-world.mjs";
import {fortAlarm,fortCard,fortReport,fortTrip,fortWords} from "./fort-view.mjs";
import {iconNode} from "./camp-art.mjs";
import {duration} from "./lair-view.mjs";
import {calmText,confirmPay,serviceWords} from "./services.mjs";
import {armyMessage,lootText,unitNames} from "./army-view.mjs";
// The world map: a drawn night land that can be dragged and zoomed. Who lives
// where, what is taken and every march come from the server; paths around the
// mountains and the steps of a squad are only drawn here.
const CELL=128,WORLD=SIZE*CELL,RELOAD=20000;
const size={den0:136,den1:168,den2:208,den3:232,mine:148,wood:148,vault:148,ruins:140,beast:144,boss:240,fort:200,firs:120,trees:128,fir:76,bush:80,rock:112,stones:88,mount:196,lake:176,log:96,down0:76,down1:76,up0:76,up1:76};
const words={
 ru:{home:"К логову",land:"Карта мира",area:"Земли Первой Стаи",giftWarning:"Это единственный бесплатный перенос. Следующий будет стоить кристаллов.",heart:"в центр",fades:"Точка исчезнет через",level:"ур.",units:"Воины",
  kinds:{mine:["Железный рудник","Отряд добывает золото и руду. Здесь безопасно."],wood:["Лесная делянка","Отряд заготовит дерево для построек. Здесь безопасно."],beast:["Логово зверей","Стаю придётся победить. Можно добыть мясо, шкуры и когти."],ruins:["Забытый храм","Внутри золото и материалы. Бывают засады."],vault:["Рунное хранилище","Самая ценная добыча под охраной."]},
  boss:["Логово мирового босса","Он проснётся позже: охотиться на него будут все вместе."],mine:["Твоё логово","Отсюда отряды уходят на карту."],free:"Свободное место",
  moveOnce:"Один раз логово можно перенести бесплатно: нажми на свободное место в зелёных землях.",move:"Перенести логово сюда · бесплатно, один раз",enter:"В лагерь",
  neighbour:"Сосед. Нападать друг на друга пока нельзя.",closed:"Сюда уже идёт отряд. Потом точка исчезнет, а новая появится в другом месте.",away:"Твой отряд уже в пути. Одновременно по карте ходит один.",few:"Нужно свободных воинов",hire:"Нанять воинов",
  path:"В одну сторону",work:"на месте",back:"вернётся через",chance:"Шанс успеха",safe:"без риска",loot:"Добыча",head:"Золота за каждого воина",today:"осталось на сегодня",none:"на сегодня карта отдала всё",energy:"Энергия",send:"Отправить отряд",tired:"Не хватает энергии",
  going:"дойдёт через",there:"на месте ещё",coming:"дома через",collect:"Отряд вернулся! Забрать добычу",offline:"Карта не загрузилась. Повторяю…",settling:"Выбираем место для логова…",close:"Закрыть",d:"д",h:"ч",m:"мин"},
 uk:{home:"До лігва",land:"Мапа світу",area:"Землі Першої Зграї",giftWarning:"Це єдине безкоштовне переміщення. Наступне коштуватиме кристалів.",heart:"до центру",fades:"Точка зникне через",level:"рів.",units:"Воїни",
  kinds:{mine:["Залізна копальня","Загін видобуває золото й руду. Тут безпечно."],wood:["Лісова ділянка","Загін заготує деревину для будівель. Тут безпечно."],beast:["Лігво звірів","Зграю доведеться перемогти. Можна здобути м’ясо, шкури та кігті."],ruins:["Забутий храм","Усередині золото й матеріали. Бувають засідки."],vault:["Рунне сховище","Найцінніша здобич під охороною."]},
  boss:["Лігво світового боса","Він прокинеться пізніше: полюватимуть на нього всі разом."],mine:["Твоє лігво","Звідси загони вирушають на мапу."],free:"Вільне місце",
  moveOnce:"Один раз лігво можна перенести безкоштовно: натисни на вільне місце в зелених землях.",move:"Перенести лігво сюди · безкоштовно, один раз",enter:"До табору",
  neighbour:"Сусід. Нападати одне на одного поки не можна.",closed:"Сюди вже йде загін. Потім точка зникне, а нова з’явиться в іншому місці.",away:"Твій загін уже в дорозі. Мапою одночасно ходить один.",few:"Потрібно вільних воїнів",hire:"Найняти воїнів",
  path:"В один бік",work:"на місці",back:"повернеться через",chance:"Шанс успіху",safe:"без ризику",loot:"Здобич",head:"Золота за кожного воїна",today:"залишилося на сьогодні",none:"на сьогодні мапа віддала все",energy:"Енергія",send:"Відправити загін",tired:"Бракує енергії",
  going:"дійде через",there:"на місці ще",coming:"вдома через",collect:"Загін повернувся! Забрати здобич",offline:"Мапа не завантажилася. Повторюю…",settling:"Обираємо місце для лігва…",close:"Закрити",d:"д",h:"год",m:"хв"},
 en:{home:"To my lair",land:"World map",area:"Lands of the First Pack",giftWarning:"This is your only free move. The next one will cost crystals.",heart:"to the centre",fades:"This place vanishes in",level:"lv.",units:"Warriors",
  kinds:{mine:["Iron mine","The squad digs gold and ore. It is safe here."],wood:["Timber plot","The squad gathers wood for buildings. It is safe here."],beast:["Beast den","The pack must be beaten. It yields meat, hides and claws."],ruins:["Forgotten temple","Gold and materials inside. Beware of ambushes."],vault:["Rune vault","The best loot, and it is guarded."]},
  boss:["Den of the world boss","It wakes later: everybody will hunt it together."],mine:["Your lair","Squads leave for the map from here."],free:"Open ground",
  moveOnce:"You may move your lair once for free: tap open ground in the green lands.",move:"Move my lair here · free, once",enter:"To the camp",
  neighbour:"A neighbour. Attacks are not possible yet.",closed:"A squad is already on its way here. Then this place vanishes and a new one appears elsewhere.",away:"Your squad is already on the road. Only one walks the map at a time.",few:"Free warriors needed",hire:"Hire warriors",
  path:"One way",work:"on site",back:"returns in",chance:"Chance of success",safe:"no risk",loot:"Loot",head:"Gold for every warrior",today:"left for today",none:"the map has nothing more for today",energy:"Energy",send:"Send the squad",tired:"Not enough energy",
  going:"arrives in",there:"on site for",coming:"home in",collect:"The squad is back! Collect the loot",offline:"The map did not load. Trying again…",settling:"Choosing a place for your lair…",close:"Close",d:"d",h:"h",m:"min"}
};
// Choosing another place for the lair.
const moving={
 ru:{out:"Сначала дождись, пока отряды вернутся домой и закончится нападение.",how:"Нажми на свободное место на зелёной земле. Чужие логова, рудники и храмы заняты.",bad:"Здесь селиться нельзя. Выбери свободное место на зелёной земле.",refused:"Место уже заняли или сейчас переезд невозможен. Ничего не списано.",done:"Логово перенесено!",calm:"Твоё логово недавно переехало. Новый набег можно начать через"},
 uk:{out:"Спершу дочекайся, поки загони повернуться додому й закінчиться напад.",how:"Натисни на вільне місце на зеленій землі. Чужі лігва, рудники й храми зайняті.",bad:"Тут селитися не можна. Вибери вільне місце на зеленій землі.",refused:"Місце вже зайняли або зараз переїзд неможливий. Нічого не списано.",done:"Лігво перенесено!",calm:"Твоє лігво нещодавно переїхало. Новий набіг можна почати через"},
 en:{out:"First wait until your squads are home and the attack is over.",how:"Tap a free place in the green lands. Other lairs, mines and temples are taken.",bad:"Nobody can live here. Choose a free place in the green lands.",refused:"This place has been taken, or moving is not possible now. Nothing was charged.",done:"The lair has moved!",calm:"Your lair has just moved. A new raid can start in"}
};
// Raids on neighbours, kept apart from the words of the land.
const war={
 ru:{own:"Набеги откроются, когда твоё логово дорастёт до ур. 3.",young:"Это логово ещё маленькое. До ур. 3 на него нападать нельзя.",weak:"Этот волк слишком слаб для тебя. Нападать можно, если его логово ниже твоего не больше чем на 2 ур.",shield:"Логово под щитом ещё",busy:"К этому логову уже идёт чей-то отряд.",
  open:"Можно совершить набег: забрать часть дерева и получить золото за победу.",spy:"Разведать",again:"Разведать ещё раз",poor:"Не хватает золота",seen:"Разведка",ago:"назад",now:"только что",units:"Воины дома",power:"Оборона",wood:"Можно унести дерева до",blind:"сначала разведай",
  path:"Дойдёт через",attack:"Начать набег",away:"Твой отряд уже в набеге.",lose:"Твой щит исчезнет.",going:"Набег",
  coming:"К твоему логову идёт отряд",at:"будет через",home:"Держи воинов дома: они защищают логово.",mine:"Твой щит действует ещё",logs:"Последние набеги",hitWon:"твоё логово разграблено",hitLost:"нападение отбито",weWon:"победа",weLost:"набег не удался",taken:"дерево",traps:"капканы",hurt:"ранено",safe:"Воины дома защищают логово. Склад всегда бережёт четверть своего места."},
 uk:{own:"Набіги відкриються, коли твоє лігво доросте до рів. 3.",young:"Це лігво ще маленьке. До рів. 3 на нього нападати не можна.",weak:"Цей вовк заслабкий для тебе. Нападати можна, якщо його лігво нижче твого не більше ніж на 2 рів.",shield:"Лігво під щитом ще",busy:"До цього лігва вже йде чийсь загін.",
  open:"Можна здійснити набіг: забрати частину деревини й отримати золото за перемогу.",spy:"Розвідати",again:"Розвідати ще раз",poor:"Бракує золота",seen:"Розвідка",ago:"тому",now:"щойно",units:"Воїни вдома",power:"Оборона",wood:"Можна забрати деревини до",blind:"спершу розвідай",
  path:"Дійде через",attack:"Почати набіг",away:"Твій загін уже в набігу.",lose:"Твій щит зникне.",going:"Набіг",
  coming:"До твого лігва йде загін",at:"буде через",home:"Тримай воїнів удома: вони захищають лігво.",mine:"Твій щит діє ще",logs:"Останні набіги",hitWon:"твоє лігво пограбовано",hitLost:"напад відбито",weWon:"перемога",weLost:"набіг не вдався",taken:"деревина",traps:"капкани",hurt:"поранено",safe:"Воїни вдома захищають лігво. Склад завжди береже чверть свого місця."},
 en:{own:"Raids open when your lair reaches lv. 3.",young:"This lair is still small. It cannot be attacked before lv. 3.",weak:"This wolf is too weak for you. A target may be at most 2 levels below your lair.",shield:"The lair is shielded for",busy:"Somebody's squad is already on the way here.",
  open:"You can raid it: take some of the wood and earn gold for a victory.",spy:"Scout",again:"Scout again",poor:"Not enough gold",seen:"Scouted",ago:"ago",now:"just now",units:"Warriors at home",power:"Defense",wood:"Wood to carry off, up to",blind:"scout first",
  path:"Arrives in",attack:"Start the raid",away:"Your squad is already raiding.",lose:"Your shield will be gone.",going:"Raid",
  coming:"A squad is marching on your lair",at:"arrives in",home:"Keep warriors at home: they defend the lair.",mine:"Your shield lasts another",logs:"Recent raids",hitWon:"your lair was plundered",hitLost:"attack beaten off",weWon:"victory",weLost:"the raid failed",taken:"wood",traps:"traps",hurt:"wounded",safe:"Warriors at home defend the lair. The storehouse always keeps a quarter of its room safe."}
};
// Clans on the map.
const banner={
 ru:{clan:"Клан",mate:"Твой соклановец. Своих не грабят.",call:"Пригласить в клан",sent:"Приглашение отправлено",none:"Без клана"},
 uk:{clan:"Клан",mate:"Твій соклановець. Своїх не грабують.",call:"Запросити до клану",sent:"Запрошення надіслано",none:"Без клану"},
 en:{clan:"Clan",mate:"Your clanmate. Wolves of one clan do not raid each other.",call:"Invite to the clan",sent:"The invitation is sent",none:"No clan"}
};
// The world boss.
const hunt={
 ru:{about:"Его бьют все игроки вместе. Здоровье общее, а награду получит каждый, кто ударил.",left:"Уйдёт через",wakes:"Проснётся через",fallen:"Босс повержен!",gone:"Босс ушёл отдыхать.",health:"Здоровье",stage:"Этап",hunters:"Охотников",mine:"Твой урон",tries:"Походы",used:"Все походы этого раза сделаны.",late:"Отряд уже не успеет дойти.",away:"Твой отряд уже у босса.",
  hit:"Урон",hurt:"ранено будет",attack:"Напасть",going:"Босс",claim:"Забрать награду",reward:"Награда за босса",done:"Отряд вернулся от босса! Встретить",back:"Отряд вернулся. Урон боссу",wounded:"ранено",top:"Лучшие охотники",you:"ты"},
 uk:{about:"Його б’ють усі гравці разом. Здоров’я спільне, а нагороду отримає кожен, хто вдарив.",left:"Піде через",wakes:"Прокинеться через",fallen:"Боса подолано!",gone:"Бос пішов відпочивати.",health:"Здоров’я",stage:"Етап",hunters:"Мисливців",mine:"Твоя шкода",tries:"Походи",used:"Усі походи цього разу зроблено.",late:"Загін уже не встигне дійти.",away:"Твій загін уже біля боса.",
  hit:"Шкода",hurt:"поранено буде",attack:"Напасти",going:"Бос",claim:"Забрати нагороду",reward:"Нагорода за боса",done:"Загін повернувся від боса! Зустріти",back:"Загін повернувся. Шкода босові",wounded:"поранено",top:"Найкращі мисливці",you:"ти"},
 en:{about:"Everybody fights it together. The health is shared, and all who struck get a reward.",left:"Leaves in",wakes:"Wakes in",fallen:"The boss has fallen!",gone:"The boss went to rest.",health:"Health",stage:"Stage",hunters:"Hunters",mine:"Your damage",tries:"Marches",used:"All your marches of this round are used.",late:"A squad would arrive too late.",away:"Your squad is already at the boss.",
  hit:"Damage",hurt:"wounded",attack:"Attack",going:"Boss",claim:"Collect the reward",reward:"Reward for the boss",done:"The squad is back from the boss! Welcome it",back:"The squad is back. Damage to the boss",wounded:"wounded",top:"Best hunters",you:"you"}
};
export const threatText=(threat,now,language)=>{const v=war[language]??war.ru;return "⚔️ "+v.coming+": "+threat.name+", "+v.at+" "+duration(Math.max(1000,threat.there-now),words[language]??words.ru)+".";};
export const stageOf=level=>level<2?"den0":level<4?"den1":level<10?"den2":"den3";
const middle=cell=>{const p=at(cell);return {x:(p.x+.5)*CELL,y:(p.y+.5)*CELL};};
const boss={cell:BOSS_CELLS[0],x:WORLD/2,y:WORLD/2+40,kind:"boss"};
// Nothing tall grows on the quiet sites; in the middle woods step aside for a place.
const clearings=[...SITES.filter(c=>zone(c)==="green").map(middle),boss];
const strongholds=FORTS.map(f=>({kind:"fort",fort:f.id,cell:f.cell,...middle(f.cell)}));
// How far a squad is along its road, 0 at home and 1 on the spot.
export function progress(m,now){
 if(now<m.there)return {k:Math.max(0,(now-m.start)/Math.max(1,m.there-m.start)),back:false};
 if(now<m.leave)return {k:1,back:false,busy:true};
 return {k:Math.max(0,1-(now-m.leave)/Math.max(1,m.end-m.leave)),back:true};
}
let grown=null;
function nature(){
 if(grown)return grown;
 grown=ROCKS.map(r=>({k:r.kind,...middle(r.cell),r:r.kind==="lake"?78:88}));
 let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 for(let i=0;i<7000&&grown.length<720;i++){
  const x=24+rnd()*(WORLD-48),y=48+rnd()*(WORLD-64),wood=Math.sin(x/210)+Math.cos(y/250+x/480),q=rnd();
  if(wood<0&&q>.14)continue;
  const k=wood>.25?(q<.42?"firs":q<.72?"trees":q<.92?"fir":"log"):(q<.05?"bush":q<.08?"stones":q<.1?"rock":"fir"),r=size[k]*.36;
  if(clearings.some(p=>Math.hypot(p.x-x,(p.y-y)*1.2)<(p.kind==="boss"?130:78)+r)||grown.some(n=>Math.hypot(n.x-x,(n.y-y)*1.4)<(n.r+r)*.8))continue;
  grown.push({k,x,y,r});
 }
 return grown;
}
// Shortest way over a 64-pixel grid; woods are slow and mountains slower.
const STEP=64,N=WORLD/STEP;let rough=null;
function route(a,b){
 if(!rough){
  rough=new Uint8Array(N*N).fill(1);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++)for(const n of nature()){
   const solid=n.k==="mount"||n.k==="lake",slow=solid?90:5,x=n.x-(i+.5)*STEP,y=n.y-size[n.k]*(solid?.3:.14)-(j+.5)*STEP;
   if(rough[j*N+i]<slow&&Math.hypot(x,y*(solid?1.15:1.5))<(solid?size[n.k]*.62:n.r+8))rough[j*N+i]=slow;
  }
 }
 const id=p=>Math.min(N-1,Math.floor((p.y+16)/STEP))*N+Math.min(N-1,Math.floor(p.x/STEP)),s=id(a),t=id(b),cost=new Float64Array(N*N).fill(Infinity),from=new Int32Array(N*N).fill(-1),open=[s];cost[s]=0;
 const h=n=>Math.hypot(n%N-t%N,Math.floor(n/N)-Math.floor(t/N));
 while(open.length){
  let m=0;for(let i=1;i<open.length;i++)if(cost[open[i]]+h(open[i])<cost[open[m]]+h(open[m]))m=i;
  const n=open.splice(m,1)[0];if(n===t)break;
  const x=n%N,y=Math.floor(n/N);
  for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){
   const X=x+dx,Y=y+dy;if(!dx&&!dy||X<0||Y<0||X>=N||Y>=N)continue;
   const q=Y*N+X,c=cost[n]+Math.hypot(dx,dy)*(q===t?1:rough[q]);
   if(c<cost[q]){if(cost[q]===Infinity)open.push(q);cost[q]=c;from[q]=n;}
  }
 }
 let p=[];for(let n=t;n!==-1;n=from[n])p.unshift([(n%N+.5)*STEP,(Math.floor(n/N)+.5)*STEP]);
 if(p.length<2)p=[[0,0],[0,0]];
 p[0]=[a.x,a.y+24];p[p.length-1]=[b.x,b.y+32];
 for(let k=0;k<3;k++)p=p.map((q,i)=>i&&i<p.length-1?[(p[i-1][0]+2*q[0]+p[i+1][0])/4,(p[i-1][1]+2*q[1]+p[i+1][1])/4]:q);
 const d=[0];for(let i=1;i<p.length;i++)d.push(d[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
 return {p,d,length:d.at(-1)};
}
function along(r,k){
 const s=k*r.length;let i=1;while(i<r.d.length-1&&r.d[i]<s)i++;
 const a=r.p[i-1],b=r.p[i],f=Math.min(1,Math.max(0,(s-r.d[i-1])/(r.d[i]-r.d[i-1]||1)));
 return {x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,dx:b[0]-a[0],dy:b[1]-a[1]};
}
export function mountMap({doc,read,act,open,onError=()=>{}}){
 const root=doc.getElementById("world");
 if(!root||typeof read!=="function")return null;
 const win=doc.defaultView,make=(tag,cls,to)=>{const n=doc.createElement(tag);if(cls)n.className=cls;to.append(n);return n;};
 root.replaceChildren();
 const canvas=make("canvas","world-land",root),c=canvas.getContext?.("2d");
 if(!c)return null;
 canvas.setAttribute("role","img");
 const log=make("div","world-log",root),news=make("p","world-news",log),mine=make("button","world-march",log),target=make("button","world-home",root),card=make("section","world-card",root);
 news.setAttribute("role","status");mine.type="button";target.type="button";target.append(iconNode(doc,"home"));
 const area=make("button","world-march world-area",log);area.type="button";area.onclick=()=>center(boss,.8);log.prepend(area);
 for(const n of [news,mine,card])n.hidden=true;
 const calm=win.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
 const alarm=make("p","world-news world-alarm",log),raid=make("button","world-march",log),pack=make("button","world-march",log);pack.type="button";pack.hidden=true;const guard=make("button","world-march",log);guard.type="button";guard.hidden=true;
 area.after(alarm);alarm.setAttribute("role","status");raid.type="button";alarm.hidden=raid.hidden=true;
 let mv=moving.ru,sv=serviceWords("ru"),v=war.ru,b=hunt.ru,f=banner.ru,refusal="",readAt=0;
 const READ="clan-empire:raids-read";
 // Which report was read is only a convenience of this device.
 const readUntil=()=>{try{return Math.max(readAt,Number(win.localStorage.getItem(READ))||0);}catch{return readAt;}};
 const markRead=at=>{if(at<=readUntil())return;readAt=at;try{win.localStorage.setItem(READ,String(at));}catch{}};
 let snapshot=null,state={},language="ru",t=words.ru,clock=()=>0,world=null,failed=false,loading=false,asked=0,tried=false,closed=false,seen=null;
 let view=null,w=0,h=0,dpr=1,frame=0,last=0,dirty=true,picked=null,chosen={},drawn="",update=()=>{},timer=0,ground=null;
 const img={},routes=new Map(),halo={};
 const shown=()=>!closed&&!root.hidden&&doc.body?.dataset?.view==="map";
 const own=()=>snapshot?.lair?.map??null,march=()=>snapshot?.lair?.army?.march??null,strike=()=>snapshot?.lair?.army?.strike??null,squad=()=>snapshot?.lair?.army?.boss??null;
 const denLevel=()=>snapshot?.lair?.buildings?.find(b=>b.id==="den")?.level??1;
 // The list of the map is fresher than the last snapshot, so it warns first.
 const holds=()=>world?.forts?.list??null,garrison=()=>snapshot?.lair?.army?.fort??null;
 const threatsAt=now=>{const all=new Map((own()?.threats??[]).map(x=>[x.name,x.there]));if(own()?.strikes)for(const p of world?.players??[])if(!p.me&&p.strike?.home===own().home)all.set(p.name,p.strike.there);return [...all].map(([name,there])=>({name,there})).filter(x=>x.there>now).sort((a,b)=>a.there-b.there);};
 // The own home and march come with every action, so they are fresher than the list.
 function players(){
  const list=(world?.players??[]).filter(p=>!p.me);
  if(Number.isInteger(own()?.home)){const m=march(),k=strike(),h=squad();const clan=(world?.players??[]).find(p=>p.me)?.clan;list.push({me:true,...(clan?{clan}:{}),name:snapshot.character.nickname,home:own().home,level:snapshot.lair.buildings.find(b=>b.id==="den")?.level??1,...(m&&m.end>clock()?{march:m}:{}),...(k&&k.end>clock()?{strike:k}:{}),...(h&&h.end>clock()?{hunt:h}:{})});}
  return list;
 }
 // Until when a squad keeps a place busy. After that the place is gone.
 const until=id=>{const now=clock();return players().reduce((n,p)=>p.march?.p===id&&p.march.leave>now?Math.max(n,p.march.leave):n,0);};
 // What stands on the map now: free places of this wave and those with a squad.
 function spots(){
  const now=clock(),taken=new Set((world?.closed??[]).filter(c=>c[1]>now).map(c=>c[0])),busy=new Set(players().filter(p=>p.march?.leave>now).map(p=>p.march.p));
  if(march())taken.add(march().p);
  return [...placesAt(now).filter(p=>!taken.has(p.id)&&!busy.has(p.id)),...[...busy].map(pointOf)].map(p=>({...p,...middle(p.cell)}));
 }
 const wake=()=>{dirty=true;if(!frame&&shown())frame=win.requestAnimationFrame(paint);};
 function pictures(){
  if(ground!==null)return;
  ground="#22382c";
  const load=(name,done)=>{const i=doc.createElement("img");i.onload=()=>{done?.(i);wake();};i.src=new URL("./assets/map/"+name+".webp",import.meta.url).href;return i;};
  for(const name of Object.keys(size))img[name]=load(name);
  load("ground",i=>{ground=c.createPattern(i,"repeat");});
  for(const [name,color] of [["fire","#ffa64a55"],["cold","#4aa0c855"],["boss","#ff3a2060"]]){
   const o=halo[name]=doc.createElement("canvas");o.width=o.height=160;const g=o.getContext("2d"),r=g.createRadialGradient(80,80,6,80,80,80);
   r.addColorStop(0,color);r.addColorStop(1,color.slice(0,7)+"00");g.fillStyle=r;g.fillRect(0,0,160,160);
  }
 }
 function clamp(){view.z=Math.min(1.6,Math.max(w/WORLD,h/WORLD,.3,view.z));const a=w/2/view.z,b=h/2/view.z;view.x=Math.min(WORLD-a,Math.max(a,view.x));view.y=Math.min(WORLD-b,Math.max(b,view.y));}
 function center(p,z){view={x:p.x,y:p.y,z:z??view?.z??.8};if(w)clamp();wake();}
 function fit(){
  if(!shown())return;
  const nw=root.clientWidth,nh=root.clientHeight;if(!nw||!nh)return;
  const d=Math.min(2,win.devicePixelRatio||1);
  if(nw!==w||nh!==h||d!==dpr){w=nw;h=nh;dpr=d;canvas.width=w*dpr;canvas.height=h*dpr;}
  if(!view)center(Number.isInteger(own()?.home)?middle(own().home):boss,.8);
  clamp();wake();
 }
 function sprite(k,x,y,flip){
  const i=img[k];if(!i?.naturalWidth)return;
  const sw=size[k],sh=sw*i.naturalHeight/i.naturalWidth;
  if(flip){c.save();c.translate(x,0);c.scale(-1,1);c.drawImage(i,-sw/2,y-sh,sw,sh);c.restore();}else c.drawImage(i,x-sw/2,y-sh,sw,sh);
 }
 function tag(text,x,y,color,crest){
  const f=Math.max(1,.85/view.z);c.font="700 "+14*f+"px Georgia,serif";
  const tw=c.measureText(text).width+16*f;c.fillStyle="#14110cd9";c.beginPath();
  if(c.roundRect)c.roundRect(x-tw/2,y,tw,22*f,8*f);else c.rect(x-tw/2,y,tw,22*f);
  c.fill();c.fillStyle=color;c.textAlign="center";c.textBaseline="middle";c.fillText(text,x,y+11.5*f);
  if(crest)paintCrest(c,crest,x,y+20*f,24*f);
 }
 function way(home,cell){const key=home+"-"+cell;if(!routes.has(key)){if(routes.size>400)routes.clear();routes.set(key,route(middle(home),cell===boss.cell?{x:boss.x,y:boss.y-24}:middle(cell)));}return routes.get(key);}
 const lord=()=>own()?.boss&&world?.boss?world.boss:null;
 const awake=now=>{const l=lord();return !l||!l.dead&&now<l.until&&l.n===bossRound(now).n;};
 const share=l=>Math.max(l.dead?0:1,Math.ceil(100*(BOSS_HEALTH-l.damage)/BOSS_HEALTH));
 const bossTag=now=>{const l=lord();return !l?t.boss[0]:awake(now)?"❤ "+share(l)+"%":"⏳ "+duration(Math.max(1000,bossRound(now).next-now),t);};
 function paint(stamp){
  frame=0;if(!shown()||!view||!w)return;
  // Squads walk slowly: thirty pictures a second are plenty, a finger gets all.
  const list=players(),sieges=(world?.forts?.moving??[]).filter(m=>m.end>clock()),moving=sieges.length>0||list.some(p=>p.march||p.strike||p.hunt);
  if(!dirty&&stamp-last<(calm?1000:33)){frame=win.requestAnimationFrame(paint);return;}
  last=stamp;dirty=false;const now=clock();
  c.setTransform(dpr*view.z,0,0,dpr*view.z,dpr*(w/2-view.x*view.z),dpr*(h/2-view.y*view.z));
  c.fillStyle=ground;c.fillRect(0,0,WORLD,WORLD);
  // The land of a stronghold wears the colour of its clan.
  for(const f of holds()??[]){
   const q=f.id-1,x=(q%2?15:8)*CELL,y=(q>1?15:8)*CELL,s=7*CELL;
   if(f.owner){c.globalAlpha=.22;c.fillStyle=crestColor(f.owner.crest);c.fillRect(x,y,s,s);c.globalAlpha=1;}
   c.strokeStyle=f.owner?crestColor(f.owner.crest):"#d8c7a055";c.lineWidth=4;c.setLineDash([24,16]);c.strokeRect(x+6,y+6,s-12,s-12);c.setLineDash([]);
  }
  // Nobody settles on the land of the clan war: it is shaded while a place is being chosen.
  if(choosing){c.fillStyle="#5a14147a";c.fillRect(8*CELL,8*CELL,14*CELL,14*CELL);}
  const x0=view.x-w/2/view.z-130,x1=view.x+w/2/view.z+130,y0=view.y-h/2/view.z-60,y1=view.y+h/2/view.z+260,on=o=>o.x>x0&&o.x<x1&&o.y>y0&&o.y<y1;
  const homes=list.map(p=>({...p,...middle(p.home)})),places=[...spots(),...(holds()?strongholds:[]),boss],items=[],crowd=[...homes,...places.filter(p=>p.kind!=="boss")];
  for(const n of nature())if(on(n)&&!crowd.some(p=>Math.abs(p.x-n.x)<100&&n.y>p.y-70&&n.y<p.y+110))items.push({y:n.y,f:()=>sprite(n.k,n.x,n.y)});
  const base=(o,k)=>{if(o.cell===picked?.cell||o.me){c.strokeStyle=o.cell===picked?.cell?"#ffe29a":"#d6b66eaa";c.lineWidth=o.cell===picked?.cell?4:2;c.beginPath();c.ellipse(o.x,o.y+4,size[k]*.56,size[k]*.27,0,0,7);c.stroke();}};
  for(const p of places)if(on(p)){
   const shut=p.kind==="boss"?!awake(now):p.id&&until(p.id),r=p.kind==="boss"?220:p.kind==="fort"?190:150;
   if(!shut)c.drawImage(halo[p.kind==="boss"?"boss":p.kind==="vault"||p.kind==="ruins"||p.kind==="fort"?"cold":"fire"],p.x-r,p.y-24-r,2*r,2*r);
   base(p,p.kind);
   items.push({y:p.y+32,f:()=>{c.globalAlpha=shut?.5:1;sprite(p.kind,p.x,p.y+40);c.globalAlpha=1;}});
  }
  for(const p of homes)if(on(p)){p.cell=p.home;c.drawImage(halo.fire,p.x-160,p.y-184,320,320);base(p,stageOf(p.level));items.push({y:p.y+32,f:()=>sprite(stageOf(p.level),p.x,p.y+40)});}
  if(picked?.free){const p=middle(picked.cell);c.strokeStyle="#ffe29a";c.lineWidth=4;c.setLineDash([12,10]);c.strokeRect(p.x-60,p.y-60,120,120);c.setLineDash([]);}
  const squads=[];
  for(const p of homes)for(const m of [p.march,p.strike,p.hunt,sieges.find(x=>x.home===p.home)])if(m&&now<m.end){
   const war=!m.p,r=way(p.home,m.p?pointOf(m.p).cell:m===p.hunt?boss.cell:m.f?fortOf(m.f).cell:m.home),{k,back,busy}=progress(m,now),q=along(r,k),dx=back?-q.dx:q.dx,dy=back?-q.dy:q.dy;
   c.strokeStyle=war?"#e0705acc":p.me?"#ffe29acc":"#d8c7a066";c.lineWidth=4;c.lineCap="round";c.setLineDash([4,12]);c.beginPath();r.p.forEach((v,i)=>i?c.lineTo(v[0],v[1]):c.moveTo(v[0],v[1]));c.stroke();c.setLineDash([]);
   const walking=calm||busy?0:Math.floor(stamp/280)%2;squads.push({p,q,war});
   items.push({y:q.y+(busy?40:0),f:()=>{const y=q.y+(busy?16:0);c.fillStyle="#0006";c.beginPath();c.ellipse(q.x,y-4,30,10,0,0,7);c.fill();sprite((dy<-3?"up":"down")+walking,q.x,y-2*walking,dx<0);}});
  }
  items.sort((a,b)=>a.y-b.y);for(const i of items)i.f();
  for(const p of places)if(on(p)&&p.fort){
   const f=holds()[p.fort-1],foe=f.coming.some(s=>s.there>now&&(f.owner?.mine?!s.clan?.mine:s.clan?.name!==f.owner?.name));
   tag((foe?"⚔️ ":"")+(f.owner?.name??fortWords(language).names[p.fort-1]),p.x,p.y+44,f.owner?.mine?"#ffe29a":f.owner?"#ffb3a1":"#e0d3b4",f.owner?.crest);
  }
  for(const p of places)if(on(p)&&!p.fort&&(p.kind==="boss"||view.z>.55)){const shut=p.id&&until(p.id);tag(p.kind==="boss"?bossTag(now):shut?"⏳ "+duration(shut-now,t):t.level+" "+p.level,p.x,p.y+44,shut?"#b9b09b":p.kind==="boss"?"#ffb3a1":"#e0d3b4");}
  for(const p of homes)if(on(p))tag((p.shield>now?"🛡 ":"")+p.name+" · "+p.level,p.x,p.y+44,p.me||p.clan?.mine?"#ffe29a":"#cfe3ee",p.clan?.crest);
  for(const {p,q,war} of squads)if(!p.me&&view.z>.55&&!homes.some(o=>Math.hypot(o.x-q.x,o.y-q.y)<90))tag((war?"⚔️ ":"")+p.name,q.x,q.y+20,war?"#ffb3a1":"#cfe3ee");
  if(moving)frame=win.requestAnimationFrame(paint);
 }
 const left=(end,now)=>duration(Math.max(1000,end-now),t);
 // Texts that depend on the clock; the buttons under a finger stay as they are.
 function tick(){
  if(!shown())return;
  const now=clock(),m=march(),busy=!!(state.busy||state.pending||state.refreshRequired);
  mine.hidden=!m;
  if(m){
   const done=m.end<=now,name=t.kinds[pointOf(m.p).kind][0];
   mine.classList.toggle("world-done",done);mine.disabled=done&&busy;
   mine.textContent=done?t.collect:name+": "+(now<m.there?t.going+" "+left(m.there,now):now<m.leave?t.there+" "+left(m.leave,now):t.coming+" "+left(m.end,now));
  }
  const k=strike(),danger=threatsAt(now)[0];
  raid.hidden=!k;
  if(k){
   const done=k.end<=now;
   raid.classList.toggle("world-done",done);raid.disabled=done&&busy;
   raid.textContent=done?t.collect:"⚔️ "+v.going+", "+k.name+": "+(now<k.there?t.going+" "+left(k.there,now):now<k.leave?t.there+" "+left(k.leave,now):t.coming+" "+left(k.end,now));
  }
  const h=squad();pack.hidden=!h;
  if(h){
   const done=h.end<=now;
   pack.classList.toggle("world-done",done);pack.disabled=done&&busy;
   pack.textContent=done?b.done:"🐺 "+b.going+": "+(now<h.there?t.going+" "+left(h.there,now):now<h.leave?t.there+" "+left(h.leave,now):t.coming+" "+left(h.end,now));
  }
  const g=garrison();guard.hidden=!g;
  if(g){const trip=fortTrip(g,world?.forts?.me?.f===g.f?world.forts.me:null,now,language,t);guard.classList.toggle("world-done",trip.done);guard.disabled=trip.done&&busy;guard.textContent=trip.text;}
  const warning=danger?threatText(danger,now,language)+" "+v.home:fortAlarm(world?.forts,now,language,t);
  alarm.hidden=!warning;if(alarm.textContent!==warning)alarm.textContent=warning;
  const r=state.result;
  const text=failed?t.offline:own()?.home===null?t.settling:back(r)&&seen!==r?r.command==="rally"?b.back+": "+r.dmg+(r.wounded?" · "+b.wounded+": "+r.wounded:""):r.command.startsWith("trophy:")?b.reward+": "+lootText(r.loot,language,true)+(r.dust?" · "+dustText(r.dust,t):""):r.command==="fort-home"?fortReport(r,language):armyMessage(r,language):refusal.startsWith("fort:")?fortWords(language)[refusal==="fort:insufficient_energy"?"tiredNow":"refused"]:r?.command?.startsWith("clan-invite:")&&seen!==r?f.sent:r?.command?.startsWith("move:")&&seen!==r?mv.done:["lair_unavailable","insufficient_crystals"].includes(refusal)?mv.refused:clanError(refusal,language);
  news.hidden=!text;if(news.textContent!==text)news.textContent=text;
  update(now);
  // A place that has just appeared or gone is drawn at once, and its card closes.
  const here=spots().map(p=>p.id),sign=here.join();
  if(sign!==standing){standing=sign;wake();}
  if(picked?.id&&!here.includes(picked.id)){picked=null;draw(true);}
 }
 const back=r=>["collect","regroup","rally","fort-home"].includes(r?.command)||!!r?.command?.startsWith("trophy:");
 function pick(p){picked=p;refusal="";if(back(state.result)||/^(clan-invite|move):/.test(state.result?.command??""))seen=state.result;draw(true);wake();}
 // A paid move: free ground answers a tap only while a place is being chosen.
 let choosing=false,standing="";
 const price=()=>snapshot?.lair?.prices?.move??0,tied=()=>!!(march()||strike()||squad()||garrison()||threatsAt(clock()).length);
 function choose(){
  if(!Number.isInteger(own()?.home)){open("map");return;}
  open("map");choosing=!tied();center(middle(own().home),.8);pick({choose:true});
 }
 const facing=()=>picked&&!picked.me&&!picked.free&&!picked.choose&&!picked.war&&!picked.id&&!picked.fort&&picked.kind!=="boss"?(world?.players??[]).find(p=>!p.me&&p.home===picked.cell)??null:null;
 function draw(force){
  if(!shown())return;
  const busy=!!(state.busy||state.pending||state.refreshRequired),a=snapshot?.lair?.army,m=march();
  const key=JSON.stringify([picked,language,busy,m?.p,a?.units.map(u=>u.ready),own(),strike()?.home,!!squad(),garrison(),picked?.fort&&[holds(),world?.forts?.me,holds()?.[picked.fort-1]?.truce>clock()],picked?.kind==="boss"&&[lord(),awake(clock())],facing(),facing()?.shield>clock(),own()?.calm>clock(),tied(),snapshot?.wallet.crystals,world?.clan,snapshot?.wallet.gold,snapshot?.character.energy,picked?.id&&until(picked.id),picked?.name,picked?.level]);
  if(!force&&key===drawn){tick();return;}
  drawn=key;update=()=>{};card.hidden=!picked;card.replaceChildren();
  if(!picked||!snapshot){tick();return;}
  const add=(tag,text,cls,to=card)=>{const n=make(tag,cls,to);if(text!==undefined)n.textContent=text;return n;};
  const button=(text,run,off=false,cls="")=>{const b=add("button",text,cls);b.type="button";b.disabled=off;b.onclick=()=>{if(!b.disabled){b.disabled=true;run();}};return b;};
  const order=async command=>{try{return await act(command);}catch(e){onError(e);}};
  const shut=add("button","✕","world-close");shut.type="button";shut.setAttribute("aria-label",t.close);shut.onclick=()=>{choosing=false;pick(null);};
  if(picked.kind==="boss"){add("h2",t.boss[0]);if(lord())bossCard(add,button,order,busy);else add("p",t.boss[1]);}
  else if(picked.fort){
   if(!holds()){picked=null;card.hidden=true;tick();return;}
   update=fortCard({doc,add,button,sliders,language,t,now:clock(),busy,fort:holds()[picked.fort-1],forts:world.forts,own:garrison(),home:own().home,army:a,den:denLevel(),energy:snapshot.character.energy,clan:world.clan,open,
    run:command=>{pick(null);void order(command).then(why=>{if(why){refusal="fort:"+why;tick();}void load();});}});
  }
  else if(picked.war){
   const fw=fortWords(language),f=holds()?.[picked.war-1];
   add("h2","⚔️ "+fw.land);add("p",fw.noHome);
   if(f)add("p","🏰 "+fw.names[f.id-1]+": "+(f.owner?fw.held+" «"+f.owner.name+"»":fw.nobody)+". "+fw.more,"world-facts");
   if(picked.choosing)add("p",mv.how);
  }
  else if(picked.choose){
   const free=own().moved===false;add("h2",sv.move);add("p",tied()?mv.out:picked.bad?mv.bad:mv.how);
   add("p",sv.cost+": "+(free?sv.free:price()+" 💎 · "+sv.have+": "+snapshot.wallet.crystals+" 💎"),"world-facts");
  }
  else if(picked.me){add("h2",t.mine[0]+" · "+t.level+" "+picked.level);add("p",t.mine[1]);if(own().strikes)reports(add);if(!own().moved)add("p",t.moveOnce);else if(price())button(sv.move+" · "+price()+" 💎",()=>choose(),busy);button(t.enter,()=>open("home"));}
  else if(picked.free){
   const cell=picked.cell,go=command=>{choosing=false;pick(null);void order(command).then(why=>{if(why){refusal=why;tick();}});};
   add("h2",t.free);
   const point=n=>{const {x,y}=at(n);return "X "+x+" · Y "+y;};
   const route=point(own().home)+" → "+point(cell);
   const calm=snapshot.lair.prices?.calm;
   const lines=[sv.moveAsk,route];
   // Only a paid move pauses the own raids.
   if(own().moved&&calm>0)lines.push(calmText(language,calm));
   if(!own().moved){
    const b=button(t.move,()=>{
     b.disabled=false;
     confirmPay(doc,{title:sv.move,lines:[...lines,t.giftWarning],price:0,crystals:0,language,freeAction:sv.here,run:()=>go("move:"+cell)});
    },busy);
   }
   else{
    const cost=price(),crystals=snapshot.wallet.crystals,poor=crystals<cost;
    add("p",sv.cost+": "+cost+" 💎 · "+sv.have+": "+crystals+" 💎","world-facts");
    const b=button(poor?sv.lack:sv.here+" · "+cost+" 💎",()=>{b.disabled=false;confirmPay(doc,{title:sv.move,lines,price:cost,crystals,language,run:()=>go("move:"+cell+":"+cost)});},busy||poor);
   }
  }
  else if(!picked.id){add("h2",picked.name+" · "+t.level+" "+picked.level);if(!own()?.strikes)add("p",t.neighbour);else{kin(add,button,order,busy);if(!facing()?.clan?.mine)neighbour(add,button,order,busy);}}
  else{
   const point=pointOf(picked.id),[name,about]=t.kinds[point.kind],units=a?.units??[],ready=units.reduce((n,u)=>n+u.ready,0),closedAt=until(point.id);
   add("h2",name+" · "+t.level+" "+point.level);add("p",about);if(headGold(point)&&!m&&!closedAt)add("p",t.head+": "+headGold(point)+" · "+t.today+": "+own().left.gold,"world-facts");
   if(m)add("p",t.away);
   else if(closedAt)add("p",t.closed);
   else if(ready<MIN_MARCH){add("p",t.few+": "+ready+" / "+MIN_MARCH);button(t.hire,()=>open("barracks"));}
   else{
    const facts=add("p","","world-facts"),loot=add("p","","world-facts"),fades=add("p","","world-facts");
    update=now=>{fades.textContent=t.fades+" "+left(goneAt(point.id),now);};
    const team=sliders(add,units,()=>count());
    const send=button("",()=>{const sent=team.order();pick(null);void order("march:"+point.id+":"+sent);},false,"world-send");
    const land=landOf(point.cell),bonus=land&&holds()?.[land-1].owner?.mine?FORT.bonus:0;
    const gift=Math.min(mapDust(point.level),snapshot.lair.dust?.left??0);
    const count=()=>{
     const n=team.show(),o=marchOffer(point,own().home,team.power(a.bonus),own().left,n,clock(),bonus),tired=snapshot.character.energy<o.energy;
     facts.textContent=t.path+" "+duration(o.walk,t)+mist()+" · "+t.work+" "+duration(o.work,t)+" · "+(o.chance===100?t.safe:t.chance+" "+o.chance+"%")+(o.energy?" · "+t.energy+" −"+o.energy:"");
     const what=lootText(o.loot,language,true);loot.textContent=t.loot+": "+(what||t.none)+(bonus?" · 🏰 +"+bonus+"%":"")+(gift?" · "+dustText({q:gift},t):"");
     send.disabled=busy||n<MIN_MARCH||tired;send.textContent=tired?t.tired:n<MIN_MARCH?t.few+": "+n+" / "+MIN_MARCH:t.send+" · "+t.back+" "+duration(2*o.walk+o.work,t);
    };
    count();
   }
  }
  tick();
 }
 // The misty moon shortens the road, and the card says so.
 const mist=()=>{const w=moonWords(language);return moonOf(clock())==="fog"?" ("+w.fog[1]+" −"+MOON.road+"%)":"";};
 // One slider per kind of warrior, the same for a place and for a neighbour.
 function sliders(add,units,changed){
  const names=unitNames(language),rows=units.filter(u=>u.ready).map(u=>{
   const row=add("label",undefined,"world-unit"),text=add("span","","",row),slider=add("input",undefined,"",row);
   slider.type="range";slider.min=0;slider.max=u.ready;slider.step=1;slider.value=Math.min(u.ready,chosen[u.id]??u.ready);
   slider.oninput=()=>{chosen[u.id]=Number(slider.value);changed();};
   return {u,text,slider};
  }),value=id=>Number(rows.find(r=>r.u.id===id)?.slider.value??0);
  return {show(){let n=0;for(const r of rows){n+=value(r.u.id);r.text.textContent=names[r.u.id]+": "+value(r.u.id)+" / "+r.u.ready;}return n;},
   power:bonus=>squadOf(rows.map(r=>({...r.u,n:value(r.u.id)})),bonus),order:()=>units.map(u=>value(u.id)).join(".")};
 }
 const since=(at,now)=>now-at<60000?v.now:duration(now-at,t)+" "+v.ago;
 function reports(add){
  const now=clock(),{shield,log}=own();
  add("p",v.safe,"world-facts");
  if(shield>now)add("p","🛡 "+v.mine+" "+duration(shield-now,t),"world-facts");
  if(!log.length)return;
  const box=add("p","","world-facts");add("b",v.logs,"",box);
  for(const e of log)add("span",(e.in?(e.won?"🔥 ":"🛡 ")+e.name+": "+(e.won?v.hitWon:v.hitLost):(e.won?"🏆 ":"💢 ")+e.name+": "+(e.won?v.weWon:v.weLost))+(e.wood?" · "+v.taken+" "+(e.in?"−":"+")+e.wood:"")+(e.traps?" · 🪤 "+v.traps+" "+e.traps:"")+(e.hurt?" · "+v.hurt+" "+e.hurt:"")+" · "+since(e.at,now),"world-log-line",box);
  markRead(Math.max(...log.map(e=>e.at)));
 }
 // Whose banner flies over this lair, and an invitation from those who may send it.
 function kin(add,button,order,busy){
  if(!world?.clan)return;
  const clan=facing()?.clan,cell=picked.cell,line=add("p","","world-facts world-clan");
  if(clan)line.append(crestNode(doc,clan.crest));
  add("span",clan?f.clan+" «"+clan.name+"»":f.none,"",line);
  if(clan?.mine)add("p",f.mate);
  else if(!clan&&["leader","officer"].includes(world.clan.role))button(f.call,()=>{pick(null);void order("clan-invite:"+cell).then(why=>{refusal=why??"";tick();});},busy);
 }
 function neighbour(add,button,order,busy){
  const now=clock(),p=facing(),a=snapshot.lair.army,cell=picked.cell,target={level:p?.level??picked.level,shield:p?.shield??0,busy:!!p?.busy},block=strikeBlock(denLevel(),target,now);
  const line=add("p","");update=time=>{line.textContent=block?v[block]+(block==="shield"?" "+left(target.shield,time):""):v.open;};
  if(["own","young","weak"].includes(block))return;
  const spy=own().spy?.home===cell?own().spy:null;
  if(spy){
   const names=unitNames(language);
   add("p","👁 "+v.seen+" ("+since(spy.at,now)+"): "+v.power+" "+spy.defense+(spy.traps?" · 🪤 "+v.traps+" "+spy.traps:"")+" · "+v.wood+" "+spy.wood,"world-facts");
   add("p",v.units+": "+a.units.map((u,i)=>names[u.id]+" "+spy.units[i]).join(" · "),"world-facts");
  }
  const calm=own().calm>now?own().calm:0;
  if(calm&&!block){update=time=>{line.textContent=mv.calm+" "+left(calm,time);};}
  const ready=a.units.reduce((n,u)=>n+u.ready,0),free=!block&&!calm&&!strike(),rich=snapshot.wallet.gold>=STRIKE.spy;
  const scout=()=>button(rich?(spy?v.again:v.spy)+" · 💰 "+STRIKE.spy:v.poor+": 💰 "+STRIKE.spy,()=>void order("spy:"+cell),busy||!rich);
  if(strike())add("p",v.away);
  if(!free||ready<MIN_MARCH){
   if(free)add("p",t.few+": "+ready+" / "+MIN_MARCH);
   scout();if(free)button(t.hire,()=>open("barracks"));return;
  }
  const facts=add("p","","world-facts"),team=sliders(add,a.units,()=>count());
  scout();
  const send=button("",()=>{const units=team.order();pick(null);void order("strike:"+cell+":"+units);},false,"world-send"),road=strikeWalk(own().home,cell);
  const count=()=>{
   const n=team.show(),power=team.power(a.bonus),tired=snapshot.character.energy<STRIKE.energy;
   facts.textContent=v.path+" "+duration(road,t)+" · "+t.chance+": "+(spy?raidChance(power.attack,n,spy)+"%":v.blind)+" · "+t.loot+": 💰\u00a0"+strikeGold(target.level,own().left.gold)+", 🪵\u00a0≤\u00a0"+(spy?Math.min(spy.wood,strikeLoad(power.carry)):strikeLoad(power.carry))+" · "+t.energy+" −"+STRIKE.energy+(own().shield>now?" · "+v.lose:"");
   send.disabled=busy||n<MIN_MARCH||tired;send.textContent=tired?t.tired:n<MIN_MARCH?t.few+": "+n+" / "+MIN_MARCH:v.attack+" · "+t.back+" "+duration(2*road+STRIKE.fight,t);
  };
  count();
 }
 function bossCard(add,button,order,busy){
  const now=clock(),l=lord(),a=snapshot.lair.army,up=awake(now),next=l.n===bossRound(now).n?l.next:bossRound(now).next,road=moonRoad(walk(own().home,boss.cell),now);
  add("p",up?b.about:l.dead?b.fallen:b.gone);
  const time=add("p","","world-facts");update=n=>{time.textContent=(up?b.left:b.wakes)+" "+left(up?l.until:next,n)+" · "+b.hunters+": "+l.hunters;};
  if(up){
   const bar=add("progress",undefined,"world-health"),rest=BOSS_HEALTH-l.damage;bar.max=BOSS_HEALTH;bar.value=rest;bar.setAttribute("aria-label",b.health);
   add("p","❤ "+rest+" / "+BOSS_HEALTH+" · "+b.stage+" "+l.stage+" / "+BOSS.stages.length,"world-facts");
  }
  if(l.top.length)add("p",b.top+": "+l.top.map((x,i)=>i+1+". "+(x.me?b.you:x.name)+" "+x.dmg).join(" · "),"world-facts");
  if(l.reward){
   add("p","🏆 "+b.reward+" ("+b.stage+" "+l.reward.stage+" / "+BOSS.stages.length+"): "+lootText(bossReward(l.reward.stage,l.reward.own),language,true)+(snapshot.lair.dust?" · "+dustText(bossDust(l.reward.stage),t):""));
   button(b.claim,()=>{pick(null);void order("trophy:"+l.reward.n);},busy,"world-send");
  }
  if(!up)return;
  const ready=a.units.reduce((n,u)=>n+u.ready,0);
  add("p",b.mine+": "+l.mine+" · "+b.tries+": "+l.tries+" / "+BOSS.tries,"world-facts");
  if(squad()||l.tries>=BOSS.tries||now+road>=l.until){add("p",squad()?b.away:l.tries>=BOSS.tries?b.used:b.late);return;}
  if(ready<MIN_MARCH){add("p",t.few+": "+ready+" / "+MIN_MARCH);button(t.hire,()=>open("barracks"));return;}
  const facts=add("p","","world-facts"),group=sliders(add,a.units,()=>count());
  const send=button("",()=>{const units=group.order();pick(null);void order("hunt:"+units);},false,"world-send");
  const count=()=>{
   const n=group.show(),power=group.power(a.bonus),hit=bossDamage(power),tired=snapshot.character.energy<BOSS.energy;
   facts.textContent=t.path+" "+duration(road,t)+mist()+" · "+b.hit+" ≈ "+hit+" · "+b.hurt+" "+(n?bossWounds(power,n):0)+" · "+t.energy+" −"+BOSS.energy;
   send.disabled=busy||n<MIN_MARCH||tired;send.textContent=tired?t.tired:n<MIN_MARCH?t.few+": "+n+" / "+MIN_MARCH:b.attack+" · "+t.back+" "+duration(2*road+BOSS.fight,t);
  };
  count();
 }
 async function load(){
  if(loading||!shown()||doc.hidden||own()===null)return;
  loading=true;asked=Date.now();
  try{const next=await read();if(closed)return;world=next;failed=false;}
  catch(e){if(closed)return;if(e?.message==="authentication_required")onError(e);else failed=true;}
  finally{loading=false;if(!closed){if(!card.querySelector("input:active,button:active"))draw();wake();}}
 }
 // A new player gets a home the first time the map is opened, once per visit.
 function settle(){
  if(tried||!shown()||own()?.home!==null||state.busy||state.pending||state.refreshRequired)return;
  tried=true;void Promise.resolve(act("settle")).catch(onError);
 }
 function enter(){
  root.hidden=doc.body?.dataset?.view!=="map"||!own();
  if(!shown()){picked=null;choosing=false;clearInterval(timer);timer=0;return;}
  pictures();fit();settle();
  if(!timer){timer=setInterval(()=>{if(Date.now()-asked>=RELOAD)void load();tick();},1000);void load();}
  draw();wake();seek();
 }
 target.onclick=()=>{if(Number.isInteger(own()?.home)){center(middle(own().home),.8);pick({cell:own().home,me:true,level:players().at(-1).level});}};
 mine.onclick=()=>{
  const m=march();if(!m)return;
  if(m.end<=clock()){mine.disabled=true;void Promise.resolve(act("collect")).catch(onError);return;}
  const q=along(way(own().home,pointOf(m.p).cell),progress(m,clock()).k);center(q);
 };
 raid.onclick=()=>{
  const k=strike();if(!k)return;
  if(k.end<=clock()){raid.disabled=true;void Promise.resolve(act("regroup")).catch(onError);return;}
  center(along(way(own().home,k.home),progress(k,clock()).k));
 };
 pack.onclick=()=>{
  const h=squad();if(!h)return;
  if(h.end<=clock()){pack.disabled=true;void Promise.resolve(act("rally")).catch(onError);return;}
  center(along(way(own().home,boss.cell),progress(h,clock()).k));
 };
 guard.onclick=()=>{
  const g=garrison();if(!g)return;const me=world?.forts?.me;
  if(me?.phase==="back"&&me.at<=clock()){guard.disabled=true;void Promise.resolve(act("fort-home")).then(why=>{if(why){refusal="fort:"+why;tick();}}).catch(onError);return;}
  const p=strongholds[g.f-1];center(p);if(holds())pick(p);
 };
 const fingers=new Map();let moved=0,gap=0;
 function zoom(k,x,y){const X=view.x+(x-w/2)/view.z,Y=view.y+(y-h/2)/view.z;view.z*=k;clamp();view.x=X-(x-w/2)/view.z;view.y=Y-(y-h/2)/view.z;clamp();wake();}
 const spot=e=>{const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];};
 canvas.onpointerdown=e=>{try{canvas.setPointerCapture(e.pointerId);}catch{}fingers.set(e.pointerId,spot(e));moved=fingers.size===1?0:99;gap=0;};
 canvas.onpointermove=e=>{
  const was=fingers.get(e.pointerId);if(!was||!view)return;
  const now=spot(e);fingers.set(e.pointerId,now);
  if(fingers.size===1){moved+=Math.hypot(now[0]-was[0],now[1]-was[1]);if(moved>8){view.x-=(now[0]-was[0])/view.z;view.y-=(now[1]-was[1])/view.z;clamp();wake();}}
  else{const [a,b]=[...fingers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)zoom(d/gap,(a[0]+b[0])/2,(a[1]+b[1])/2);gap=d;}
 };
 canvas.onpointercancel=e=>{fingers.delete(e.pointerId);gap=0;};
 canvas.onpointerup=e=>{
  const known=fingers.delete(e.pointerId);gap=0;if(!known||moved>8||!view)return;
  const [px,py]=spot(e),x=view.x+(px-w/2)/view.z,y=view.y+(py-h/2)/view.z;
  const things=[...[...spots(),...(holds()?strongholds:[]),boss].map(p=>({...p,s:size[p.kind]})),...players().map(p=>({...middle(p.home),cell:p.home,name:p.name,level:p.level,...(p.me?{me:true}:{}),s:size[stageOf(p.level)]}))];
  const hit=things.filter(p=>Math.abs(p.x-x)<p.s*.5&&y<p.y+66&&y>p.y+40-p.s*.85).sort((a,b)=>b.y-a.y)[0];
  if(hit){const {cell,id,kind,name,level,me,fort}=hit;pick({cell,id,kind,name,level,me,...(fort?{fort}:{})});return;}
  const cell=Math.floor(y/CELL)*SIZE+Math.floor(x/CELL);
  const may=(own()?.moved===false||choosing)&&!tied();
  if(landOf(cell)){pick({war:landOf(cell),...(choosing?{choosing:true}:{})});return;}
  pick(may&&canLive(cell)?{cell,free:true}:choosing?{choose:true,bad:true}:null);
 };
 canvas.addEventListener("wheel",e=>{if(!view)return;e.preventDefault();const [x,y]=spot(e);zoom(Math.exp(-e.deltaY*.0015),x,y);},{passive:false});
 const watch=win.ResizeObserver?new win.ResizeObserver(fit):null;watch?.observe(root);
 // A wolf chosen in the camp: the map opens right above its lair.
 let wanted=null;
 const seek=()=>{if(!wanted||!view||!shown())return;const p=wanted;wanted=null;center(middle(p.cell),.8);pick(p);};
 const wakeUp=()=>{if(!doc.hidden&&shown()){void load();wake();}};
 doc.addEventListener("clan-view",enter);doc.addEventListener("visibilitychange",wakeUp);
 return Object.freeze({
  render(next){
   const before=state.result,home=own()?.home;
   ({snapshot,state,language,now:clock}=next);t=words[language]??words.ru;v=war[language]??war.ru;mv=moving[language]??moving.ru;sv=serviceWords(language);b=hunt[language]??hunt.ru;f=banner[language]??banner.ru;
   canvas.setAttribute("aria-label",t.land+". "+t.area);area.textContent=t.area+" · "+t.heart;target.setAttribute("aria-label",t.home);
   enter();if(!shown())return;
   if(own()?.home!==home&&Number.isInteger(own()?.home))center(middle(own().home),.8);
   if(state.result&&state.result!==before)void load();
  },
  choose,
  look(p){wanted=p;open("map");seek();},
  // For the camp: an attack on its way and a report nobody has opened yet.
  news(lair,now,language){
   const m=lair?.map,threat=m?.threats?.filter(x=>x.there>now).sort((a,b)=>a.there-b.there)[0];
   return {threat:threat?threatText(threat,now,language):null,raided:!!threat||(m?.log??[]).some(e=>e.in&&e.at>readUntil())};
  },
  close(){closed=true;clearInterval(timer);win.cancelAnimationFrame(frame);watch?.disconnect();doc.removeEventListener("clan-view",enter);doc.removeEventListener("visibilitychange",wakeUp);root.hidden=true;root.replaceChildren();}
 });
}
