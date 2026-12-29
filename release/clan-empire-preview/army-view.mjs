import {foldCard} from "./fold.mjs";
import {duration,words as lairWords} from "./lair-view.mjs";
import {materialDescription} from "./materials.mjs";
import {dustText} from "./dust-world.mjs";
import {names as bossNames} from "./boss-names.mjs";
// The barracks, the squad and its raids, exactly as the server reported them.
const words={
 ru:{tabs:{raids:"Вылазки",hire:"Воины",leaders:"Командиры"},who:"Кто поведёт отряд",alone:"Без командира",
  leaders:{wind:["🌬","Ветер","Разведчик. Молодой и дерзкий.","Вылазка быстрее на N%"],granite:["🗿","Гранит","Защитник. Молчаливый и надёжный.","Защита +N%, раненых меньше на N%"],snarl:["🩸","Рык","Боец. Вспыльчивый, бьёт первым.","Атака отряда +N%"],sage:["🌿","Седая","Знахарка. Старая и мудрая.","Раненые встают через N"]},
  recruit:"Позвать в отряд",joined:"теперь в твоём отряде.",needBarracks:"Нужны казармы ур.",needBoss:"Победи босса",xp:"Опыт",level:"Ур.",best:"на 5 уровне",top:"Максимальный уровень",leads:"ведёт",onRoad:"В пути",promoted:"новый уровень",grow:"Командиры получают опыт за вылазки: час пути даёт 1, при неудаче вдвое меньше.",
  title:"Казармы и отряд",intro:"Построй казармы, чтобы нанимать воинов. Они ходят в вылазки за деревом и добычей, пока ты охотишься.",
  units:{scout:["🐾","Следопыт"],guard:["🛡","Страж"],fang:["⚔️","Клык"]},raids:{grove:["🌲","Ближний лес"],pass:["⛰","Горный перевал"],ruins:["🏚","Старые руины"]},
  attack:"Атака",defense:"Защита",carry:"Добыча",places:"Мест занято",hero:"Герой усиливает отряд",room:"мест",ready:"готовы",hurt:"ранены",
  train:"Нанять",opens:"Нужны казармы ур.",noRoom:"Нет свободных мест",training:"Идёт обучение",left:"осталось",done:"Готово! Обнови игру",
  squad:"Отряд в логове",power:"Сила отряда",raid:"Вылазка",chance:"Шанс успеха",loot:"При победе",send:"Отправить всех",need:"Нужно воинов",
  onMap:"На карте мира",back:"Отряд вернулся! Забрать добычу",road:"Отряд в пути",heal:"Первые раненые вернутся через",hint:"Воины не погибают: раненые выздоравливают за 3 часа. При неудаче добыча вчетверо меньше.",
  trained:"Обучение началось. Можно выйти из игры, оно продолжится.",sent:"Отряд вышел в путь.",won:"Победа! Отряд вернулся с добычей.",lost:"Отряд отступил.",wounded:"Ранено",gold:"Золото",wood:"Дерево",built:"Стройка началась. Можно выйти из игры, она продолжится."},
 uk:{tabs:{raids:"Вилазки",hire:"Воїни",leaders:"Командири"},who:"Хто поведе загін",alone:"Без командира",
  leaders:{wind:["🌬","Вітер","Розвідник. Молодий і зухвалий.","Вилазка швидша на N%"],granite:["🗿","Граніт","Захисник. Мовчазний і надійний.","Захист +N%, поранених менше на N%"],snarl:["🩸","Рик","Боєць. Запальний, б’є першим.","Атака загону +N%"],sage:["🌿","Сива","Знахарка. Стара й мудра.","Поранені встають через N"]},
  recruit:"Покликати в загін",joined:"тепер у твоєму загоні.",needBarracks:"Потрібні казарми рів.",needBoss:"Переможи боса",xp:"Досвід",level:"Рів.",best:"на 5 рівні",top:"Максимальний рівень",leads:"веде",onRoad:"У дорозі",promoted:"новий рівень",grow:"Командири отримують досвід за вилазки: година шляху дає 1, за невдачі вдвічі менше.",
  title:"Казарми й загін",intro:"Збудуй казарми, щоб наймати воїнів. Вони ходять у вилазки по деревину та здобич, поки ти полюєш.",
  units:{scout:["🐾","Слідопит"],guard:["🛡","Вартовий"],fang:["⚔️","Ікло"]},raids:{grove:["🌲","Ближній ліс"],pass:["⛰","Гірський перевал"],ruins:["🏚","Старі руїни"]},
  attack:"Атака",defense:"Захист",carry:"Здобич",places:"Місць зайнято",hero:"Герой підсилює загін",room:"місць",ready:"готові",hurt:"поранені",
  train:"Найняти",opens:"Потрібні казарми рів.",noRoom:"Немає вільних місць",training:"Триває навчання",left:"залишилось",done:"Готово! Онови гру",
  squad:"Загін у лігві",power:"Сила загону",raid:"Вилазка",chance:"Шанс успіху",loot:"За перемоги",send:"Відправити всіх",need:"Потрібно воїнів",
  onMap:"На мапі світу",back:"Загін повернувся! Забрати здобич",road:"Загін у дорозі",heal:"Перші поранені повернуться через",hint:"Воїни не гинуть: поранені одужують за 3 години. За невдачі здобич учетверо менша.",
  trained:"Навчання почалося. Можна вийти з гри, воно триватиме.",sent:"Загін вирушив у дорогу.",won:"Перемога! Загін повернувся зі здобиччю.",lost:"Загін відступив.",wounded:"Поранено",gold:"Золото",wood:"Деревина",built:"Будівництво почалося. Можна вийти з гри, воно триватиме."},
 en:{tabs:{raids:"Raids",hire:"Warriors",leaders:"Commanders"},who:"Who leads the squad",alone:"No commander",
  leaders:{wind:["🌬","Wind","Scout. Young and bold.","Raids are N% faster"],granite:["🗿","Granite","Defender. Silent and steady.","Defense +N%, N% fewer wounded"],snarl:["🩸","Snarl","Fighter. Hot-tempered, strikes first.","Squad attack +N%"],sage:["🌿","Grey","Healer. Old and wise.","The wounded recover in N"]},
  recruit:"Invite to the squad",joined:"has joined your squad.",needBarracks:"Requires barracks Lv.",needBoss:"Defeat the boss",xp:"Experience",level:"Lv.",best:"at level 5",top:"Maximum level",leads:"leads",onRoad:"On the road",promoted:"new level",grow:"Commanders gain experience from raids: 1 per hour of the route, half for a defeat.",
  title:"Barracks and squad",intro:"Build the barracks to hire warriors. They raid for wood and loot while you hunt.",
  units:{scout:["🐾","Pathfinder"],guard:["🛡","Guard"],fang:["⚔️","Fang"]},raids:{grove:["🌲","Near forest"],pass:["⛰","Mountain pass"],ruins:["🏚","Old ruins"]},
  attack:"Attack",defense:"Defense",carry:"Loot",places:"Places taken",hero:"Your hero strengthens the squad",room:"places",ready:"ready",hurt:"wounded",
  train:"Hire",opens:"Requires barracks Lv.",noRoom:"No free places",training:"In training",left:"left",done:"Done! Refresh the game",
  squad:"Squad at home",power:"Squad power",raid:"Raid",chance:"Chance of success",loot:"On victory",send:"Send everyone",need:"Warriors needed",
  onMap:"On the world map",back:"The squad is back! Collect the loot",road:"The squad is away",heal:"First wounded return in",hint:"Warriors never die: the wounded recover in 3 hours. A defeat brings a quarter of the loot.",
  trained:"Training has begun. It continues even if you close the game.",sent:"The squad has set out.",won:"Victory! The squad returned with loot.",lost:"The squad retreated.",wounded:"Wounded",gold:"Gold",wood:"Wood",built:"Building has begun. It continues even if you close the game."}
};
const bosses=["forest_guardian","blood_fang","cursed_werewolf","ancient_alpha","dark_lord"];
const wordsFor=language=>words[language]??words.ru;
export const armyNames=language=>{const {leaders,raids}=wordsFor(language);return {leaders,raids};};
// What the last barracks command brought, or an empty string.
export function armyMessage(r,language){
 const w=wordsFor(language),command=r?.command??"";
 if(command.startsWith("recruit:")){const [icon,name]=w.leaders[command.slice(8)];return icon+" "+name+" "+w.joined;}
 const lead=r?.lead?" · "+w.leaders[r.lead][1]+": "+w.xp+" +"+r.xp+(r.promoted?", "+w.promoted+" "+r.level+"!":""):"";
 return command.startsWith("build:barracks")?w.built:command.startsWith("train")?w.trained:command.startsWith("raid")||command.startsWith("march")||command.startsWith("strike")||command.startsWith("hunt:")?w.sent:
  ["return","collect","regroup"].includes(command)?(r.won?w.won:w.lost)+" "+lootText(r.loot,language,command!=="return")+(r.dust?" · "+dustText(r.dust,lairWords[language]??lairWords.ru):"")+(r.wounded?" · "+w.wounded+": "+r.wounded:"")+lead:"";
}
export const unitNames=language=>Object.fromEntries(Object.entries(wordsFor(language).units).map(([id,[icon,name]])=>[id,icon+" "+name]));
// brief leaves out what the squad would not bring at all.
export function lootText(l,language,brief=false){
 const w=wordsFor(language);
 return [brief&&!l.gold?"":"💰 "+w.gold+" +"+l.gold,brief&&!l.wood?"":"🪵 "+w.wood+" +"+l.wood,materialDescription(l.materials,language)].filter(Boolean).join(" · ");
}
// The barracks card with the squad, hiring and raids, below the scene.
const views=new WeakMap();
// Seven accounts of the same crossing, readable in any order.
const crossing={
 ru:{
  wind:["Короткая дорога","Ветер поспорил, что обгонит реку. Срезал петлю через сосняк и у Чёрного моста услышал, как трещит лёд. Обратно он бежал уже с вестью о паводке. Выигранную у стаи монету до сих пор носит под языком, когда хочется похвастать."],
  granite:["Зарубки","Когда Чёрный мост качнулся, Гранит подставил плечо под балку. Каждый, кто проходил мимо, оставлял зарубку на его щите. У костра Гранита спросили, долго ли он так простоял. Он молча повернул щит к огню."],
  snarl:["Первый удар","Рык первым бросился на Чёрный мост. Все ждали, что он ударит по врагу. Он перерубил постромки застрявшей повозки. Река унесла зимний запас мяса, зато дорога для волчат была свободна. Ту зиму Рык охотился каждый день."],
  sage:["Синяя нить","После переправы у Седой кончились бинты. Она распустила синий край своего плаща и сшила повязки из полотна палатки. Весной каждый, кто снова встал на лапы, принёс ей по синей ленте. Теперь плащ приходится подбирать на лестнице."],
  scout:["Три ветки","В ночь паводка трое молодых волков искали путь от моста к сухому холму. На каждой развилке они клали три ветки остриём к тропе. К рассвету на холме собралась вся стая. Так появились Следопыты. Три ветки до сих пор вышивают на их сумках."],
  guard:["Последняя пара","Когда все перешли Чёрный мост, два волка остались рядом с Гранитом. Один принял тяжесть балки, другой вытянул его за ворот. С тех пор Стражи уходят с поста по двое. На перекличке каждый называет имя напарника."],
  fang:["Зубья пилы","За мостом путь преграждали поваленные сосны. У шестерых волков была одна пила. Они сменяли друг друга через каждые десять взмахов и к утру прорубили дорогу. Из сломанной пилы вышло шесть зубчатых подвесок. Их носили первые Клыки."]
 },
 uk:{
  wind:["Коротка дорога","Вітер побився об заклад, що обжене річку. Зрізав шлях через сосняк і біля Чорного мосту почув, як тріщить крига. Назад він біг уже зі звісткою про повінь. Виграну в зграї монету досі кладе під язик, коли кортить похвалитися."],
  granite:["Зарубки","Коли Чорний міст хитнувся, Граніт підставив плече під балку. Кожен, хто проходив повз, лишав зарубку на його щиті. Біля вогнища Граніта спитали, чи довго він так простояв. Він мовчки повернув щит до вогню."],
  snarl:["Перший удар","Рик першим кинувся на Чорний міст. Усі чекали, що він ударить ворога. Він перерубав посторонки воза, що застряг. Річка забрала зимовий запас м’яса, зате шлях для вовченят був вільний. Тієї зими Рик полював щодня."],
  sage:["Синя нитка","Після переправи в Сивої скінчилися бинти. Вона розпустила синю облямівку плаща й пошила пов’язки з полотна намету. Навесні кожен, хто знову став на лапи, приніс їй синю стрічку. Тепер на сходах плащ доводиться підбирати."],
  scout:["Три гілки","У ніч повені троє молодих вовків шукали шлях від мосту до сухого пагорба. На кожному роздоріжжі клали три гілки кінчиками до стежки. На світанку на пагорбі зібралася вся зграя. Так з’явилися Слідопити. Три гілки й досі вишивають на їхніх торбах."],
  guard:["Остання пара","Коли всі перейшли Чорний міст, двоє вовків лишилися з Гранітом. Один підпер балку, другий витяг його за комір. Відтоді Вартові йдуть із поста парами. На перекличці кожен називає ім’я напарника."],
  fang:["Зубці пилки","За мостом шлях заступили повалені сосни. На шістьох вовків була одна пилка. Вони змінювали одне одного через кожні десять помахів і до ранку прорубали дорогу. Зі зламаної пилки вийшло шість зубчастих підвісок. Їх носили перші Ікла."]
 },
 en:{
  wind:["The shortcut","Wind bet the pack he could outrun the river. He cut across a bend through the pines and heard the ice crack at Black Bridge. He ran back with news of the flood. Whenever he feels a boast coming on, he slips the coin he won under his tongue."],
  granite:["Notches","When Black Bridge buckled, Granite wedged his shoulder under a beam. Each wolf who passed cut a notch in his shield. By the fire someone asked how long he had stood there. Without a word, Granite turned the shield to the light."],
  snarl:["First strike","Snarl charged onto Black Bridge first. Everyone expected him to strike the enemy. Instead he cut the traces of a stranded cart. The river took the winter meat, but the pups had a clear path. Snarl hunted every day that winter."],
  sage:["Blue thread","After the crossing Grey ran out of bandages. She unravelled the blue hem of her cloak and used the thread to stitch dressings from tent cloth. In spring every wolf back on their paws brought her a blue ribbon. Now she has to lift her cloak on the stairs."],
  scout:["Three twigs","On the night of the flood three young wolves sought a way from the bridge to dry ground. At each fork they laid three twigs pointing up the trail. By dawn the whole pack was on the hill. They became the first Pathfinders. Three twigs still adorn every Pathfinder’s bag."],
  guard:["The last pair","Once the pack was across Black Bridge, two wolves stayed with Granite. One took the weight of the beam. The other hauled him out by the collar. Ever since, Guards leave their posts in pairs. At roll call each calls out the other’s name."],
  fang:["Saw teeth","Beyond the bridge fallen pines barred the way. Six wolves shared one saw, switching every ten strokes. By morning the road was clear. The broken saw yielded six jagged pendants, worn by the first Fangs."]
 }
};

function addStory(add,card,view,language,id){
 const [title,body]=(crossing[language]??crossing.ru)[id];
 const story=add("details",undefined,"army-story",card);
 const label=({uk:"Історія",en:"Story"})[language]??"История";
 add("summary",label+" · "+title,"",story);
 add("p",body,"",story);
 story.open=view.stories?.has(id)??false;
 story.ontoggle=()=>{
  if(!story.isConnected)return;
  const stories=view.stories??=new Set();
  if(story.open)stories.add(id);
  else stories.delete(id);
 };
}

export function renderArmy(kit,root,{snapshot,now,language},redraw){
 const view=views.get(root)??{};views.set(root,view);
 const a=snapshot.lair.army,w=wordsFor(language),{t,add,button,status,bar}=kit,loot=l=>lootText(l,language);
 if(!a.barracks.level)add("p",w.intro);
 else{
  if(a.march||a.strike||a.boss||a.guard)status("🗺 "+w.onMap+": "+((a.march?.n??0)+(a.strike?.n??0)+(a.boss?.n??0)+(a.guard?.n??0)));
  if(a.raid){
   const left=a.raid.end-now,[icon,name]=w.raids[a.raid.id];
   status(icon+" "+name+" · "+a.raid.n+" · "+w.chance+" "+a.raid.chance+"%"+(a.raid.lead?" · "+w.leads+" "+w.leaders[a.raid.lead][1]:"")+(left>0?" · "+w.left+" "+duration(left,t):""));
   bar(w.road,now-a.raid.start,a.raid.end-a.raid.start,"wild-you");
   button(left>0?w.road:w.back,"return",left>0);
  }
  if(a.train){
   const left=a.train.end-now;
   status(w.units[a.train.unit].join(" ")+" ×"+a.train.n+" · "+(left>0?w.left+" "+duration(left,t):w.done));
   bar(w.training,now-a.train.start,a.train.end-a.train.start,"wild-rank");
   if(left>0)kit.dust("train");
  }
  const free=Math.max(0,a.capacity-a.used);
  add("p","👥 "+w.places+": "+a.used+" / "+a.capacity);
  add("p","🐺 "+w.hero+": "+w.attack+" +"+a.bonus.attack+"%, "+w.defense+" +"+a.bonus.defense+"%, "+w.room+" +"+a.bonus.places);
  const face=(id,to,cls)=>{const i=to.ownerDocument.createElement("img");i.src="./assets/hall/"+id+"-face.webp";i.alt="";i.className=cls;i.width=i.height=216;to.prepend(i);};
  const ready=a.units.reduce((n,u)=>n+u.ready,0);
  // One tab at a time keeps the card short. A squad that can leave comes first.
  const choice=(label,value,on,pick,to)=>{const b=add("button",label,"",to);b.type="button";b.dataset.key="view:"+value;b.setAttribute("aria-pressed",String(on));b.onclick=()=>{pick(value);redraw();};return b;};
  const tab=view.tab??(a.raid||ready>=a.minSquad?"raids":"hire"),tabs=add("div",undefined,"army-tabs");
  for(const id of ["raids","hire",...(a.leaders?["leaders"]:[])])choice(w.tabs[id],id,tab===id,v=>{view.tab=v;},tabs);
  const hire=()=>{
  for(const u of a.units){
   const card=add("article",undefined,"lair-card");
   foldCard(card,add("h3",w.units[u.id].join(" ")+" · "+w.ready+" "+u.ready+(u.hurt?" · "+w.hurt+" "+u.hurt:""),"",card),"unit-"+u.id);
   add("p",w.attack+" "+u.attack+" · "+w.defense+" "+u.defense+" · "+w.carry+" "+u.carry,"",card);
   addStory(add,card,view,language,u.id);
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
  const free=(a.leaders??[]).filter(c=>c.hired),lead=free.some(c=>c.id===view.lead)?view.lead:"";
  if(!a.raid&&free.length){
   add("p","👑 "+w.who);
   const row=add("div",undefined,"army-leads");
   for(const c of free)face(c.id,choice(w.leaders[c.id][1]+" · "+c.level,c.id,lead===c.id,v=>{view.lead=v;},row),"lead-face");
   choice(w.alone,"alone",!lead,()=>{view.lead="";},row);
  }
  if(!a.raid)for(const r of a.raids){
   const o=lead?{...r,...r.led[lead]}:r;
   const card=add("article",undefined,"lair-card"),[icon,name]=w.raids[o.id];
   foldCard(card,add("h3",icon+" "+w.raid+": "+name+" · "+duration(o.ms,t),"",card),"raid-"+o.id);
   const few=ready<a.minSquad;
   if(!few)add("p",w.chance+": "+o.chance+"% · "+w.loot+": "+loot(o.loot),"",card);
   button(few?w.need+": "+a.minSquad:w.send+" · "+o.chance+"%","raid:"+o.id+(lead?":"+lead:""),few,card);
  }
  add("p",w.hint);
  };
  const leaders=()=>{
   for(const c of a.leaders){
    const [,name,line,effect]=w.leaders[c.id],card=add("article",undefined,"lair-card lead-card"),amount=n=>effect.replaceAll("N",c.id==="sage"?duration(n*60000,t):n);
    foldCard(card,add("h3",name+(c.hired?" · "+w.level+" "+c.level:""),"",card),"lead-"+c.id);
    add("p",line,"",card);
    add("p",amount(c.effect)+(c.effect===c.best?"":" ("+w.best+": "+(c.id==="sage"?duration(c.best*60000,t):c.best+"%")+")"),"",card);
    face(c.id,card,"lead-face"+(c.hired?"":" lead-away"));
    addStory(add,card,view,language,c.id);
    if(c.hired){
     add("p",a.raid?.lead===c.id?"🐾 "+w.onRoad:c.nextXp?w.xp+": "+c.xp+" / "+c.nextXp:w.top,"",card);
     if(c.nextXp){const p=add("progress",undefined,"boss-health wild-rank",card);p.max=c.nextXp;p.value=c.xp;p.setAttribute("aria-label",w.xp);}
     continue;
    }
    const missing=kit.price(c,card),boss=bossNames[language]??bossNames.ru;
    const reason=c.block==="barracks"?w.needBarracks+" "+c.barracks:c.block==="boss"?w.needBoss+": "+(boss[bosses.indexOf(c.boss)+1]??c.boss):missing;
    button(reason||w.recruit,"recruit:"+c.id,!!reason,card);
   }
   add("p",w.grow);
  };
  ({raids,hire,leaders})[tab]();
  if(tab==="leaders")return;
 }
 const card=kit.building(a.barracks);foldCard(card,card.firstElementChild,"barracks");
}
