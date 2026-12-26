import {duration} from "./lair-view.mjs";
import {materialDescription} from "./materials.mjs";
// The barracks, the squad and its raids, exactly as the server reported them.
const words={
 ru:{title:"Казармы и отряд",intro:"Построй казармы, чтобы нанимать воинов. Они ходят в вылазки за деревом и добычей, пока ты охотишься.",
  units:{scout:["🐾","Следопыт"],guard:["🛡","Страж"],fang:["⚔️","Клык"]},raids:{grove:["🌲","Ближний лес"],pass:["⛰","Горный перевал"],ruins:["🏚","Старые руины"]},
  attack:"Атака",defense:"Защита",carry:"Добыча",places:"Мест занято",hero:"Герой усиливает отряд",room:"мест",ready:"готовы",hurt:"ранены",
  train:"Нанять",opens:"Нужны казармы ур.",noRoom:"Нет свободных мест",training:"Идёт обучение",left:"осталось",done:"Готово! Обнови данные",
  squad:"Отряд в логове",power:"Сила отряда",raid:"Вылазка",chance:"Шанс успеха",loot:"При победе",send:"Отправить всех",need:"Нужно воинов",
  back:"Отряд вернулся! Забрать добычу",road:"Отряд в пути",heal:"Первые раненые вернутся через",hint:"Воины не погибают: раненые выздоравливают за 3 часа. При неудаче добыча вчетверо меньше.",
  trained:"Обучение началось. Можно выйти из игры, оно продолжится.",sent:"Отряд вышел в путь.",won:"Победа! Отряд вернулся с добычей.",lost:"Отряд отступил.",wounded:"Ранено",gold:"Золото",wood:"Дерево",built:"Стройка началась. Можно выйти из игры, она продолжится."},
 uk:{title:"Казарми й загін",intro:"Збудуй казарми, щоб наймати воїнів. Вони ходять у вилазки по деревину та здобич, поки ти полюєш.",
  units:{scout:["🐾","Слідопит"],guard:["🛡","Вартовий"],fang:["⚔️","Ікло"]},raids:{grove:["🌲","Ближній ліс"],pass:["⛰","Гірський перевал"],ruins:["🏚","Старі руїни"]},
  attack:"Атака",defense:"Захист",carry:"Здобич",places:"Місць зайнято",hero:"Герой підсилює загін",room:"місць",ready:"готові",hurt:"поранені",
  train:"Найняти",opens:"Потрібні казарми рів.",noRoom:"Немає вільних місць",training:"Триває навчання",left:"залишилось",done:"Готово! Онови дані",
  squad:"Загін у лігві",power:"Сила загону",raid:"Вилазка",chance:"Шанс успіху",loot:"За перемоги",send:"Відправити всіх",need:"Потрібно воїнів",
  back:"Загін повернувся! Забрати здобич",road:"Загін у дорозі",heal:"Перші поранені повернуться через",hint:"Воїни не гинуть: поранені одужують за 3 години. За невдачі здобич учетверо менша.",
  trained:"Навчання почалося. Можна вийти з гри, воно триватиме.",sent:"Загін вирушив у дорогу.",won:"Перемога! Загін повернувся зі здобиччю.",lost:"Загін відступив.",wounded:"Поранено",gold:"Золото",wood:"Деревина",built:"Будівництво почалося. Можна вийти з гри, воно триватиме."},
 en:{title:"Barracks and squad",intro:"Build the barracks to hire warriors. They raid for wood and loot while you hunt.",
  units:{scout:["🐾","Pathfinder"],guard:["🛡","Guard"],fang:["⚔️","Fang"]},raids:{grove:["🌲","Near forest"],pass:["⛰","Mountain pass"],ruins:["🏚","Old ruins"]},
  attack:"Attack",defense:"Defense",carry:"Loot",places:"Places taken",hero:"Your hero strengthens the squad",room:"places",ready:"ready",hurt:"wounded",
  train:"Hire",opens:"Requires barracks Lv.",noRoom:"No free places",training:"In training",left:"left",done:"Done! Refresh your data",
  squad:"Squad at home",power:"Squad power",raid:"Raid",chance:"Chance of success",loot:"On victory",send:"Send everyone",need:"Warriors needed",
  back:"The squad is back! Collect the loot",road:"The squad is away",heal:"First wounded return in",hint:"Warriors never die: the wounded recover in 3 hours. A defeat brings a quarter of the loot.",
  trained:"Training has begun. It continues even if you close the game.",sent:"The squad has set out.",won:"Victory! The squad returned with loot.",lost:"The squad retreated.",wounded:"Wounded",gold:"Gold",wood:"Wood",built:"Building has begun. It continues even if you close the game."}
};
const wordsFor=language=>words[language]??words.ru;
// What the last barracks command brought, or an empty string.
export function armyMessage(r,language){
 const w=wordsFor(language),command=r?.command??"";
 return command.startsWith("build:barracks")?w.built:command.startsWith("train")?w.trained:command.startsWith("raid")?w.sent:
  command==="return"?(r.won?w.won:w.lost)+" "+lootText(r.loot,language)+(r.wounded?" · "+w.wounded+": "+r.wounded:""):"";
}
function lootText(l,language){
 const w=wordsFor(language);
 return ["💰 "+w.gold+" +"+l.gold,"🪵 "+w.wood+" +"+l.wood,materialDescription(l.materials,language)].filter(Boolean).join(" · ");
}
// The barracks card with the squad, hiring and raids, below the scene.
export function renderArmy(kit,{snapshot,now,language}){
 const a=snapshot.lair.army,w=wordsFor(language),{t,add,button,status,bar}=kit,loot=l=>lootText(l,language);
 if(!a.barracks.level)add("p",w.intro);
 else{
  if(a.raid){
   const left=a.raid.end-now,[icon,name]=w.raids[a.raid.id];
   status(icon+" "+name+" · "+a.raid.n+" · "+w.chance+" "+a.raid.chance+"%"+(left>0?" · "+w.left+" "+duration(left,t):""));
   bar(w.road,now-a.raid.start,a.raid.end-a.raid.start,"wild-you");
   button(left>0?w.road:w.back,"return",left>0);
  }
  if(a.train){
   const left=a.train.end-now;
   status(w.units[a.train.unit].join(" ")+" ×"+a.train.n+" · "+(left>0?w.left+" "+duration(left,t):w.done));
   bar(w.training,now-a.train.start,a.train.end-a.train.start,"wild-rank");
  }
  const free=Math.max(0,a.capacity-a.used);
  add("p","👥 "+w.places+": "+a.used+" / "+a.capacity);
  add("p","🐺 "+w.hero+": "+w.attack+" +"+a.bonus.attack+"%, "+w.defense+" +"+a.bonus.defense+"%, "+w.room+" +"+a.bonus.places);
  const ready=a.units.reduce((n,u)=>n+u.ready,0);
  // A squad that can leave comes first; otherwise hiring does.
  const hire=()=>{
  for(const u of a.units){
   const card=add("article",undefined,"lair-card");
   add("h3",w.units[u.id].join(" ")+" · "+w.ready+" "+u.ready+(u.hurt?" · "+w.hurt+" "+u.hurt:""),"",card);
   add("p",w.attack+" "+u.attack+" · "+w.defense+" "+u.defense+" · "+w.carry+" "+u.carry,"",card);
   const missing=kit.price(u,card);
   const reason=a.barracks.level<u.opens?w.opens+" "+u.opens:a.train?w.training:!free?w.noRoom:missing;
   if(reason){button(reason,"train:"+u.id+":1",true,card);continue;}
   const max=Math.min(free,200,Math.floor(snapshot.wallet.gold/u.gold),Math.floor(kit.wood/u.wood),...Object.entries(u.materials).map(([id,n])=>Math.floor((snapshot.materials[id]??0)/n)));
   const row=add("div",undefined,"army-orders",card);
   for(const n of [...new Set([1,Math.min(5,max),max])].sort((x,y)=>x-y))button(w.train+" "+n,"train:"+u.id+":"+n,false,row);
  }
  };
  const raids=()=>{
  if(a.healAt)add("p","🩹 "+w.heal+" "+duration(Math.max(0,a.healAt-now),t));
  add("p","🏕 "+w.squad+": "+ready+" · "+w.power+": "+w.attack+" "+a.power.attack+", "+w.defense+" "+a.power.defense);
  if(!a.raid)for(const o of a.raids){
   const card=add("article",undefined,"lair-card"),[icon,name]=w.raids[o.id];
   add("h3",icon+" "+w.raid+": "+name+" · "+duration(o.ms,t),"",card);
   const few=ready<a.minSquad;
   if(!few)add("p",w.chance+": "+o.chance+"% · "+w.loot+": "+loot(o.loot),"",card);
   button(few?w.need+": "+a.minSquad:w.send+" · "+o.chance+"%","raid:"+o.id,few,card);
  }
  add("p",w.hint);
  };
  for(const part of !a.raid&&ready>=a.minSquad?[raids,hire]:[hire,raids])part();
 }
 kit.building(a.barracks);
}
