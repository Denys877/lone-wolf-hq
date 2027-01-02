import {sectionDisclosure} from "./inventory-view.mjs";
import {materialName} from "./materials.mjs";
import {confirmPay} from "./services.mjs";
import {isCell,isSpy,pointOf} from "./map-world.mjs";
import {fortOf,isScout} from "./fort-world.mjs";
import {isGifts,isHaste,dustDuration,DUST_IDS,SECOND_DEN,isDust} from "./dust-world.mjs";
import {WALL_PRIZE,trapCost} from "./wall-world.mjs";
import {isPaths} from "./path-world.mjs";
// Shows the lair the server reported. Prices, times and effects come with the
// snapshot; only the countdown and freshly sawn wood are advanced for display.
export const all=["den","sawmill","store","barracks","wall","market"];
const ids=all.slice(0,3),units=["scout","guard","fang","raider"],raids=["grove","pass","ruins"],leaders=["wind","granite","snarl","sage"],blocks=["max","busy","hero","den"],stock=["hide","bone","fang","ore","essence"];
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const int=n=>Number.isSafeInteger(n)&&n>=0;
const need=ok=>{if(!ok)throw Error("invalid_response");};
const top=id=>id==="den"?10:5,level=(n,id)=>int(n)&&n>=1&&n<=top(id);
function freeze(v){if(v&&typeof v==="object"){Object.values(v).forEach(freeze);Object.freeze(v);}return v;}
const goods=m=>plain(m)&&Object.entries(m).every(([id,n])=>(stock.includes(id)||["meat","claw","trophy"].includes(id))&&int(n));
function building(b,id,min){
 need(plain(b)&&b.id===id&&int(b.level)&&b.level>=min&&b.level<=top(id)&&int(b.effect)&&(b.block===null||blocks.includes(b.block)));
 if(b.next===null)return need(b.block==="max");
 need(plain(b.next)&&b.next.to===b.level+1&&level(b.next.to,id)&&[b.next.gold,b.next.wood,b.next.ms,b.next.hero,b.next.effect].every(int)&&goods(b.next.materials));
}
// A squad without raiders is told as three numbers.
const squad=u=>Array.isArray(u)&&(u.length===units.length||u.length===units.length-1)&&u.every(int);
function army(a){
 // The server tells of the raiders beside the warriors of the barracks; from here on they are one of the kinds.
 if(a?.range&&a.units?.length===units.length-1)a.units=[...a.units,a.range];
 need(plain(a)&&[a.capacity,a.used,a.healAt,a.minSquad,a.bonus?.attack,a.bonus?.defense,a.bonus?.places,a.power?.attack,a.power?.defense,a.power?.carry].every(int));
 building(a.barracks,"barracks",0);need(a.barracks.next===null||int(a.barracks.next.den));
 need(Array.isArray(a.units)&&a.units.length===units.length&&a.units.every((u,i)=>plain(u)&&u.id===units[i]&&[u.ready,u.hurt,u.attack,u.defense,u.carry,u.gold,u.wood,u.ms,u.opens].every(int)&&u.gold>0&&u.wood>0&&goods(u.materials)));
 need(Array.isArray(a.raids)&&a.raids.length===raids.length&&a.raids.every((r,i)=>plain(r)&&r.id===raids[i]&&[r.ms,r.chance,r.loot?.gold,r.loot?.wood].every(int)&&r.chance<=100&&goods(r.loot.materials)));
 if(a.leaders!==undefined)need(Array.isArray(a.leaders)&&a.leaders.length===leaders.length&&a.leaders.every((c,i)=>plain(c)&&c.id===leaders[i]&&typeof c.hired==="boolean"&&
  [c.xp,c.level,c.nextXp,c.effect,c.best,c.gold,c.wood,c.barracks].every(int)&&goods(c.materials)&&[null,"hired","barracks","boss"].includes(c.block)&&(c.boss===null||typeof c.boss==="string"))&&
  a.raids.every(r=>plain(r.led)&&Object.entries(r.led).every(([id,o])=>leaders.includes(id)&&plain(o)&&int(o.ms)&&int(o.chance)&&o.chance<=100)));
 need(a.train===null||plain(a.train)&&units.includes(a.train.unit)&&[a.train.n,a.train.start,a.train.end].every(int)&&a.train.end>=a.train.start);
 for(const k of [a.march,a.strike,a.boss,a.guard])if(k?.units!==undefined)need(squad(k.units));
 if(a.march!==undefined)need(plain(a.march)&&pointOf(a.march.p)&&[a.march.n,a.march.chance,a.march.start,a.march.there,a.march.leave,a.march.end].every(int));
 if(a.strike!==undefined)need(plain(a.strike)&&typeof a.strike.name==="string"&&isCell(a.strike.home)&&[a.strike.n,a.strike.start,a.strike.there,a.strike.leave,a.strike.end].every(int));
 if(a.boss!==undefined)need(plain(a.boss)&&[a.boss.n,a.boss.dmg,a.boss.start,a.boss.there,a.boss.leave,a.boss.end].every(int));
 if(a.ward!==undefined)need(Array.isArray(a.ward)&&a.ward.every(h=>plain(h)&&squad(h.units)&&[h.from,h.until].every(int)&&h.until>=h.from));
 if(a.bonus.carry!==undefined)need(int(a.bonus.carry));
 for(const k of [...(a.fort===undefined?[]:[a.fort]),...(a.more??[])])need(plain(k)&&!!fortOf(k.f)&&[k.n,k.start,k.there,k.w??0].every(int)&&(k.units===undefined||squad(k.units)));
 if(a.parts!==undefined)need(Array.isArray(a.parts)&&a.parts.every(k=>plain(k)&&[k.n,k.start,k.end].every(int)&&k.end>=k.start));
 if(a.guard!==undefined)need(plain(a.guard)&&isCell(a.guard.home)&&typeof a.guard.name==="string"&&[a.guard.n,a.guard.start,a.guard.there,a.guard.gone??0,a.guard.end??0].every(int));
 need(a.raid===null||plain(a.raid)&&raids.includes(a.raid.id)&&[a.raid.n,a.raid.chance,a.raid.start,a.raid.end].every(int)&&a.raid.end>=a.raid.start&&(a.raid.lead===undefined||leaders.includes(a.raid.lead)));
}
function strikes(m){
 need(m.strikes===true&&int(m.shield)&&int(m.fire??0)&&(m.spy===null||isSpy(m.spy))&&(m.scout===undefined||isScout(m.scout))&&Array.isArray(m.threats)&&m.threats.every(t=>plain(t)&&typeof t.name==="string"&&int(t.there))&&
  Array.isArray(m.log)&&m.log.every(e=>plain(e)&&typeof e.name==="string"&&typeof e.won==="boolean"&&typeof e.in==="boolean"&&[e.at,e.wood,e.hurt,e.dead??0,e.traps??0,e.help??0,e.foes??0,e.attack??0,e.defense??0,e.edge??0,e.held??0].every(int))&&
  (m.defense===undefined||plain(m.defense)&&int(m.defense.own)&&int(m.defense.help))&&
  (m.guards===undefined||Array.isArray(m.guards)&&m.guards.every(g=>plain(g)&&typeof g.name==="string"&&int(g.n)&&int(g.there))));
}
export function validateLair(l){
 need(plain(l)&&typeof l.founded==="boolean");
 if(!l.founded)return freeze(l);
 need(l.herald===undefined||["","off","ru","uk","en","fr","zh","ar"].includes(l.herald));
 need(l.locks===undefined||Array.isArray(l.locks)&&l.locks.length<=29&&l.locks.every(k=>/^[0-9a-f]{8}$/.test(k)));
 need(l.bell===undefined||["","ru","uk","en","fr","zh","ar"].includes(l.bell));
 need([l.wood,l.cap,l.rate,l.rest?.percent,l.rest?.readyAt].every(int)&&l.rate>0&&Array.isArray(l.buildings)&&l.buildings.length===ids.length);
 for(const b of [l.build,l.second??null])need(b===null||plain(b)&&all.includes(b.id)&&level(b.to,b.id)&&int(b.start)&&int(b.end)&&b.end>=b.start&&(b.crystalMs===undefined||int(b.crystalMs)&&b.crystalMs>0));
 if(l.dust!==undefined)need(isDust(l.dust)&&typeof l.dust.day==="boolean"&&int(l.dust.left));
 if(l.perks!==undefined)need(plain(l.perks)&&[l.perks.build,l.perks.wood,l.perks.given].every(int)&&(l.perks.move===undefined||l.perks.move===true));
 if(l.haste!==undefined)need(isHaste(l.haste));
 if(l.gifts!==undefined)need(isGifts(l.gifts));
 l.buildings.forEach((b,i)=>building(b,ids[i],1));
 if(l.wall!==undefined){building(l.wall,"wall",0);need(int(l.wall.traps)&&int(l.wall.room)&&(l.wall.next===null||int(l.wall.next.den)));}
 if(l.market!==undefined){building(l.market,"market",0);need(int(l.market.due)&&(l.market.next===null||int(l.market.next.den)));}
 if(l.army!==undefined)army(l.army);
 if(l.map!==undefined)need(plain(l.map)&&(l.map.home===null||isCell(l.map.home)&&typeof l.map.moved==="boolean"&&[l.map.left?.gold,l.map.left?.wood,l.map.left?.items,l.map.left?.ore??0].every(int)));
 if(l.paths!==undefined)need(isPaths(l.paths));
 if(l.prices!==undefined)need(plain(l.prices)&&[l.prices.clan,l.prices.move,l.prices.calm].every(int)&&[l.prices.goods,l.prices.speed].every(list=>list===undefined||plain(list)&&Object.values(list).every(g=>Array.isArray(g)&&g.length===2&&g.every(n=>int(n)&&n>0)))&&(l.prices.restore===undefined||plain(l.prices.restore)&&[l.prices.restore.health,l.prices.restore.energy,l.prices.restore.next??0].every(int)));
 if(l.map?.calm!==undefined)need(int(l.map.calm));
 if(l.map?.boss!==undefined)need(plain(l.map.boss)&&int(l.map.boss.n)&&int(l.map.boss.tries)&&typeof l.map.boss.reward==="boolean");
 if(l.map?.strikes!==undefined)strikes(l.map);
 return freeze(l);
}
export const words={
 ru:{title:"Логово",intro:"Здесь волк отдыхает и копит силы. Построй своё логово: с него начнётся твоя крепость.",found:"Основать логово · бесплатно",close:"Закрыть",tap:"Нажми на здание, чтобы улучшить его.",squad:"Отряд",home:"Отряд вернулся!",away:"Отряд в пути",training:"Обучение",plot:"Построить",
  names:["Логово","Лесопилка","Склад","Казармы","Частокол","Внешний рынок"],hints:["Отдых лечит","Дерево в час","Вмещает дерева","Мест для воинов","Оборона логова крепче на","Лотов на прилавке"],
  wallPrize:`🎁 Построй частокол и получи ${WALL_PRIZE} 💎 автоматически. Награда выдаётся один раз.`,traps:"Капканы",set:"Поставить",trapHint:"Капкан ранит одного нападающего ещё до боя, но вместе они ловят не больше трети отряда. Сработавший капкан надо ставить заново.",trapFull:"Все капканы стоят",trapSet:"Капканы стоят. Незваных гостей ждёт сюрприз.",wallHint:"Построй частокол: он укрепит оборону от набегов, и за ним можно ставить капканы.",
  level:"Ур.",wood:"Дерево",perHour:"в час",full:"склад полон",gold:"Золото",upgrade:"Улучшить до ур.",raise:"Построить",denLevel:"Нужно логово ур.",time:"Время",need:"Не хватает",
  hero:"Нужен герой ур.",den:"Сначала улучши логово",busy:"Сначала закончи стройку",max:"Максимальный уровень",building:"Идёт стройка",left:"осталось",ready:"Готово! Обнови игру",speed:"Закончить сразу",poor:"Мало кристаллов",hurried:"Стройка закончена сразу. Потрачено 💎",
  rest:"Отдохнуть",restIn:"Отдых через",healthy:"Здоровье и энергия полны",hunting:"Сначала закончи охоту",
  founded:"Логово основано. На складе уже лежит немного дерева.",started:"Стройка началась. Можно выйти из игры, она продолжится.",healed:"Ты отдохнул у огня.",
  dust:"Лунная пыль",take:"Взять пыль дня",taken:"Пыль дня уже взята. Её ещё дают мировой босс и точки ур. 3–4 на карте.",sped:"Лунная пыль сработала: ждать осталось меньше.",got:"Ты берёшь лунную пыль дня. Ею можно ускорить любую стройку и обучение.",second:"Вторая стройка одновременно откроется с логовом ур.",
  d:"д",h:"ч",m:"мин",
  errors:{lair_unavailable:"Сейчас это недоступно. Обнови игру.",insufficient_crystals:"Не хватает кристаллов.",insufficient_gold:"Не хватает золота.",insufficient_materials:"Не хватает материалов.",already_full:"Здоровье уже полное."}},
 uk:{title:"Лігво",intro:"Тут вовк відпочиває і набирається сил. Збудуй своє лігво: з нього почнеться твоя фортеця.",found:"Заснувати лігво · безкоштовно",close:"Закрити",tap:"Натисни на будівлю, щоб покращити її.",squad:"Загін",home:"Загін повернувся!",away:"Загін у дорозі",training:"Навчання",plot:"Збудувати",
  names:["Лігво","Лісопилка","Склад","Казарми","Частокіл","Зовнішній ринок"],hints:["Відпочинок лікує","Деревини на годину","Вміщує деревини","Місць для воїнів","Оборона лігва міцніша на","Лотів на прилавку"],
  wallPrize:`🎁 Збудуй частокіл і автоматично отримай ${WALL_PRIZE} 💎. Нагорода одноразова.`,traps:"Капкани",set:"Поставити",trapHint:"Капкан ранить одного нападника ще до бою, але разом вони ловлять не більше третини загону. Капкан, що спрацював, треба ставити знову.",trapFull:"Усі капкани стоять",trapSet:"Капкани стоять. На непроханих гостей чекає сюрприз.",wallHint:"Збудуй частокіл: він зміцнить оборону від набігів, і за ним можна ставити капкани.",
  level:"Рів.",wood:"Деревина",perHour:"на годину",full:"склад повний",gold:"Золото",upgrade:"Покращити до рів.",raise:"Збудувати",denLevel:"Потрібне лігво рів.",time:"Час",need:"Бракує",
  hero:"Потрібен герой рів.",den:"Спершу покращ лігво",busy:"Спершу заверши будівництво",max:"Максимальний рівень",building:"Триває будівництво",left:"залишилось",ready:"Готово! Онови гру",speed:"Завершити одразу",poor:"Мало кристалів",hurried:"Будівництво завершено одразу. Витрачено 💎",
  rest:"Відпочити",restIn:"Відпочинок через",healthy:"Здоров’я та енергія повні",hunting:"Спершу заверши полювання",
  founded:"Лігво засновано. На складі вже є трохи деревини.",started:"Будівництво почалося. Можна вийти з гри, воно триватиме.",healed:"Ти відпочив біля вогню.",
  dust:"Місячний пил",take:"Взяти пил дня",taken:"Пил дня вже взято. Його ще дають світовий бос і точки рів. 3–4 на мапі.",sped:"Місячний пил спрацював: чекати лишилося менше.",got:"Ти береш місячний пил дня. Ним можна прискорити будь-яке будівництво й навчання.",second:"Друге будівництво одночасно відкриється з лігвом рів.",
  d:"д",h:"год",m:"хв",
  errors:{lair_unavailable:"Зараз це недоступно. Онови гру.",insufficient_crystals:"Бракує кристалів.",insufficient_gold:"Бракує золота.",insufficient_materials:"Бракує матеріалів.",already_full:"Здоров’я вже повне."}},
 en:{title:"Lair",intro:"A place where the wolf rests and grows strong. Build your own lair: your fortress starts here.",found:"Found the lair · free",close:"Close",tap:"Tap a building to upgrade it.",squad:"Squad",home:"The squad is back!",away:"Squad away",training:"Training",plot:"Build",
  names:["Den","Sawmill","Storehouse","Barracks","Palisade","Outer market"],hints:["Rest heals","Wood per hour","Holds wood","Room for warriors","Lair defense stronger by","Lots on the counter"],
  wallPrize:`🎁 Building the palisade automatically grants ${WALL_PRIZE} 💎 once.`,traps:"Traps",set:"Set",trapHint:"A trap wounds one raider before the battle, but together they catch no more than a third of the squad. A sprung trap has to be set again.",trapFull:"All traps are set",trapSet:"The traps are set. Uninvited guests are in for a surprise.",wallHint:"Build the palisade: it strengthens the defense against raids and has room for traps.",
  level:"Lv.",wood:"Wood",perHour:"per hour",full:"storehouse is full",gold:"Gold",upgrade:"Upgrade to Lv.",raise:"Build",denLevel:"Requires den Lv.",time:"Time",need:"Missing",
  hero:"Requires hero Lv.",den:"Upgrade the den first",busy:"Finish the current building first",max:"Maximum level",building:"Under construction",left:"left",ready:"Done! Refresh the game",speed:"Finish now",poor:"Not enough crystals",hurried:"Finished at once. Spent 💎",
  rest:"Rest",restIn:"Rest again in",healthy:"Health and energy are full",hunting:"Finish your hunt first",
  founded:"The lair is founded. A little wood is already in store.",started:"Building has begun. It continues even if you close the game.",healed:"You rested by the fire.",
  dust:"Moon dust",take:"Take the dust of the day",taken:"The dust of the day is taken. The world boss and places of lv. 3–4 on the map give more.",sped:"The moon dust worked: less time to wait.",got:"You take the moon dust of the day. It speeds up all construction and training.",second:"A second construction at the same time opens with a den of lv.",
  d:"d",h:"h",m:"min",
  errors:{lair_unavailable:"Not available right now. Refresh the game.",insufficient_crystals:"Not enough crystals.",insufficient_gold:"Not enough gold.",insufficient_materials:"Not enough materials.",already_full:"Health is already full."}},
 ar:{title:"العرين",intro:"هنا يستريح الذئب ويجمع قوته. أسس عرينك: من هنا يبدأ حصنك.",found:"أسس العرين · مجانًا",close:"إغلاق",tap:"المس مبنى لترقيته.",squad:"الفرقة",home:"عادت الفرقة!",away:"الفرقة في الخارج",training:"تدريب",plot:"بناء",
  names:["العرين الرئيسي","المنشرة","المستودع","الثكنة","السور","السوق الخارجي"],hints:["ما تعيده الراحة","خشب في الساعة","سعة الخشب","أماكن المحاربين","دفاع العرين أقوى بنسبة","أماكن على الطاولة"],
  wallPrize:`🎁 ${WALL_PRIZE} 💎 تلقائيًا عند إتمام السور، مرة واحدة.`,traps:"الفخاخ",set:"نصب",trapHint:"كل فخ يصيب محاربًا واحدًا من المهاجمين قبل القتال، لكن الفخاخ كلها لا تمسك أكثر من ثلث الفرقة. بعد أن يعمل الفخ يُنصب من جديد.",trapFull:"كل الفخاخ منصوبة",trapSet:"نُصبت الفخاخ. مفاجأة تنتظر الضيوف غير المدعوين.",wallHint:"ابنِ السور: يقوّي الدفاع أمام الغارات ويمكن نصب الفخاخ فيه.",
  level:"المستوى",wood:"خشب",perHour:"في الساعة",full:"المستودع ممتلئ",gold:"ذهب",upgrade:"ترقية إلى المستوى",raise:"بناء",denLevel:"مستوى العرين الرئيسي المطلوب",time:"الوقت",need:"ينقص",
  hero:"مستوى البطل المطلوب",den:"رقِّ العرين الرئيسي أولًا",busy:"أنهِ البناء الجاري أولًا",max:"أعلى مستوى",building:"قيد البناء",left:"باقٍ",ready:"جاهز! حدّث اللعبة",speed:"إنهاء فورًا",poor:"البلورات لا تكفي",hurried:"اكتمل فورًا. المدفوع 💎",
  rest:"راحة",restIn:"الراحة التالية بعد",healthy:"الصحة والطاقة كاملتان",hunting:"أنهِ الصيد أولًا",
  founded:"تأسس العرين. في المستودع قليل من الخشب.",started:"بدأ البناء. يستمر واللعبة مغلقة.",healed:"استرحت عند النار.",
  dust:"غبار القمر",take:"خذ غبار اليوم",taken:"أُخذ غبار اليوم. المزيد من زعيم العالم ومن أماكن المستوى 3–4 على الخريطة.",sped:"عمل غبار القمر: قصر الانتظار.",got:"أخذت غبار اليوم. يسرّع البناء والتدريب.",second:"يُتاح بناء ثانٍ في الوقت نفسه عند مستوى العرين الرئيسي",
  d:"ي",h:"س",m:"د",
  errors:{lair_unavailable:"غير متاح الآن. حدّث اللعبة.",insufficient_crystals:"البلورات لا تكفي.",insufficient_gold:"الذهب لا يكفي.",insufficient_materials:"المواد لا تكفي.",already_full:"الصحة كاملة."}},
 zh:{title:"巢穴",intro:"狼在这里休息、积蓄力量。建造自己的巢穴：你的堡垒从这里开始。",found:"建立巢穴 · 免费",close:"关闭",tap:"点一座建筑来升级。",squad:"小队",home:"小队回来了！",away:"小队在外",training:"训练",plot:"建造",
  names:["主巢","锯木厂","仓库","兵营","木栅栏","外集市"],hints:["休息恢复","每小时木材","可存木材","战士名额","巢穴防御增强","柜台货位"],
  wallPrize:`🎁 建好木栅栏自动获得${WALL_PRIZE} 💎，仅一次。`,traps:"陷阱",set:"放置",trapHint:"一个陷阱会在战斗前弄伤一名来犯者，但所有陷阱合计最多抓住小队的三分之一。触发后要重新放置。",trapFull:"陷阱已全部放好",trapSet:"陷阱放好了。不速之客会有惊喜。",wallHint:"建造木栅栏：它增强对突袭的防御，还能在里面放陷阱。",
  level:"等级",wood:"木材",perHour:"每小时",full:"仓库已满",gold:"金币",upgrade:"升级到等级",raise:"建造",denLevel:"需要主巢等级",time:"时间",need:"还缺",
  hero:"需要英雄等级",den:"先升级主巢",busy:"先完成当前的建造",max:"已满级",building:"建造中",left:"还剩",ready:"完成！请刷新游戏",speed:"立即完成",poor:"水晶不足",hurried:"已立即完成。花费💎",
  rest:"休息",restIn:"再次休息还需",healthy:"生命和体力都满了",hunting:"先结束狩猎",
  founded:"巢穴建好了。仓库里已有一点木材。",started:"建造已开始。关掉游戏也会继续。",healed:"你在火边休息好了。",
  dust:"月尘",take:"领取今天的月尘",taken:"今天的月尘已领取。世界首领和地图上3–4级的地点还会给。",sped:"月尘生效了：等待时间缩短。",got:"你领取了今天的月尘。它能加快所有建造和训练。",second:"第二项同时建造开放需要主巢等级",
  d:"天",h:"小时",m:"分钟",
  errors:{lair_unavailable:"现在不可用。请刷新游戏。",insufficient_crystals:"水晶不足。",insufficient_gold:"金币不足。",insufficient_materials:"材料不足。",already_full:"生命已经满了。"}},
 fr:{title:"Repaire",intro:"Le lieu où le loup se repose et prend des forces. Bâtis ton repaire : ta forteresse commence ici.",found:"Fonder le repaire · gratuit",close:"Fermer",tap:"Touche un bâtiment pour l’améliorer.",squad:"Troupe",home:"La troupe est de retour !",away:"Troupe en route",training:"Entraînement",plot:"Construire",
  names:["Tanière","Scierie","Entrepôt","Caserne","Palissade","Marché extérieur"],hints:["Le repos rend","Bois par heure","Bois stocké","Places de guerriers","Défense du repaire plus forte de","Lots au comptoir"],
  wallPrize:`🎁 Construire la palissade rapporte automatiquement ${WALL_PRIZE} 💎, une seule fois.`,traps:"Pièges",set:"Poser",trapHint:"Un piège blesse un assaillant avant le combat, mais ensemble ils ne prennent pas plus d’un tiers de la troupe. Un piège déclenché doit être reposé.",trapFull:"Tous les pièges sont posés",trapSet:"Les pièges sont posés. Une surprise attend les visiteurs indésirables.",wallHint:"Construis la palissade : elle renforce la défense contre les raids et a de la place pour des pièges.",
  level:"Niv.",wood:"Bois",perHour:"par heure",full:"entrepôt plein",gold:"Or",upgrade:"Améliorer au niv.",raise:"Construire",denLevel:"Il faut une tanière de niv.",time:"Temps",need:"Il manque",
  hero:"Il faut un héros de niv.",den:"Améliore d’abord la tanière",busy:"Termine d’abord la construction en cours",max:"Niveau maximum",building:"En construction",left:"reste",ready:"C’est prêt ! Actualise le jeu",speed:"Terminer maintenant",poor:"Pas assez de cristaux",hurried:"Terminé d’un coup. Dépensé 💎",
  rest:"Se reposer",restIn:"Repos possible dans",healthy:"Santé et énergie au maximum",hunting:"Termine d’abord ta chasse",
  founded:"Le repaire est fondé. Il y a déjà un peu de bois en réserve.",started:"La construction a commencé. Elle continue même si tu fermes le jeu.",healed:"Le repos près du feu t’a fait du bien.",
  dust:"Poussière de lune",take:"Prendre la poussière du jour",taken:"La poussière du jour est prise. Le boss mondial et les lieux de niv. 3–4 sur la carte en donnent aussi.",sped:"La poussière de lune a agi : l’attente est plus courte.",got:"Tu prends la poussière de lune du jour. Elle accélère toutes les constructions et la formation.",second:"Une deuxième construction en même temps s’ouvre avec une tanière de niv.",
  d:"j",h:"h",m:"min",
  errors:{lair_unavailable:"Impossible pour l’instant. Actualise le jeu.",insufficient_crystals:"Pas assez de cristaux.",insufficient_gold:"Pas assez d’or.",insufficient_materials:"Pas assez de matériaux.",already_full:"La santé est déjà pleine."}}
};
export const icons=["🐺","🪵","📦","⚔️","🛡","⚖️"];
export function duration(ms,t){
 const minutes=Math.max(1,Math.ceil(ms/60000)),d=Math.floor(minutes/1440),h=Math.floor(minutes%1440/60),m=minutes%60;
 return [[d,t.d],[h,t.h],[d?0:m,t.m]].filter(([n])=>n).map(([n,u])=>n+" "+u).join(" ");
}
// Building blocks shared by the lair screen and the barracks. now: the server clock advanced by the
// time since the snapshot arrived.
// The sawmill works between two reads: the same count everywhere on the screen.
// Wood in an hour with the help of the clan.
export const woodRate=l=>Math.round(l.rate*(100+(l.perks?.wood??0))/10)/10;
export function woodNow({lair:l,character:c},now){return !l?.founded?0:l.wood>=l.cap?l.wood:Math.min(l.cap,l.wood+Math.max(0,Math.floor((now-c.serverTime)*woodRate(l)/3600000)));}
export function lairKit(root,{snapshot,session,state,now,language="ru",onError=()=>{}}){
 const l=snapshot.lair,t=words[language]??words.ru,doc=root.ownerDocument,c=snapshot.character;
 const waiting=!!(state.busy||state.pending||state.refreshRequired);
 const fragment=doc.createDocumentFragment();let body=sectionDisclosure(root,"lair",t.title,fragment,true);
 const add=(tag,text,cls,to=body)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;to.append(n);return n;};
 const order=async command=>{try{await session.execute("lair",command);}catch(e){onError(e);}};
 function button(label,command,off,to=body){
  const b=add("button",label,"",to);b.type="button";b.dataset.key=command;b.disabled=waiting||off;
  b.onclick=()=>{if(b.disabled)return;b.disabled=true;void order(command);};
  return b;
 }
 const status=text=>add("p",text,"trail-event").setAttribute("role","status");
 const bar=(label,value,max,cls)=>{const p=add("progress",undefined,"boss-health "+cls);p.max=Math.max(1,max);p.value=Math.max(0,Math.min(value,max));p.setAttribute("aria-label",label);};
 const wood=woodNow(snapshot,now);
 const plainName=name=>name.replace(/^\S*\p{Extended_Pictographic}\S*\s/u,"");
 const have=price=>[["💰 "+t.gold,price.gold,snapshot.wallet.gold],...(price.wood?[["🪵 "+t.wood,price.wood,wood]]:[]),...Object.entries(price.materials).map(([id,n])=>[materialName(id,language),n,snapshot.materials[id]??0])];
 // Price tags; returns what is missing, or an empty string.
 function price(cost,to){
  const row=add("p",undefined,"wild-tags",to),parts=have(cost),lacks=parts.filter(([,n,own])=>own<n);
  for(const [name,n,own] of parts)add("span",name+" "+(own<n?own+" / ":"")+n,own<n?"lair-short":"",row);
  if(cost.ms)add("span","⏳ "+duration(cost.ms,t),"",row);
  return lacks.length?t.need+": "+lacks.map(([name])=>plainName(name)).join(", "):"";
 }
 function building(b){
  const i=all.indexOf(b.id),card=add("article",undefined,"lair-card"),unit=b.id==="den"||b.id==="wall"?"%":"";
  add("h3",icons[i]+" "+t.names[i]+(b.level?" · "+t.level+" "+b.level:""),"",card);
  add("p",t.hints[i]+": "+b.effect+unit+(b.next?" → "+b.next.effect+unit:""),"",card);
  if(b.id==="wall")add("p",t.wallPrize,"lair-note",card);
  if(b.next){
   const missing=price(b.next,card);
   const reason=b.block==="hero"?t.hero+" "+b.next.hero:b.block==="den"&&b.next.den?t.denLevel+" "+b.next.den:b.block?t[b.block]:missing;
   button(reason||(b.level?t.upgrade+" "+b.next.to:t.raise),"build:"+b.id+":"+b.next.to,!!reason,card);
  }else add("p",t.max,"",card);
  return card;
 }
 // The traps behind the palisade: one, or as many as there is room for.
 function traps(){
  const {traps:have,room,level}=l.wall,card=add("article",undefined,"lair-card");
  if(!level){add("p",t.wallHint,"",card);return;}
  add("h3","🪤 "+t.traps+" · "+have+" / "+room,"",card);add("p",t.trapHint,"",card);
  if(have>=room){add("p","✓ "+t.trapFull,"",card);return;}
  for(const n of new Set([1,room-have])){const missing=price(trapCost(n),card);button(missing||t.set+" ×"+n,"traps:"+have+":"+(have+n),!!missing,card);}
 }
 // One button for every kind of dust there is; nothing when there is nothing to hurry with.
 function dust(target,to=body){
  if(!l.dust||!DUST_IDS.some(id=>l.dust[id]))return;
  add("p","🌙 "+t.dust,"lair-note",to);const row=add("div",undefined,"army-orders",to);
  for(const id of DUST_IDS)if(l.dust[id])button("−"+dustDuration(id,t)+" ×"+l.dust[id],"dust:"+target+":"+id,false,row);
 }
 function construction(){
  for(const b of [l.build,l.second])if(b){
  const left=b.end-now,what=t.names[all.indexOf(b.id)];
  status("🔨 "+what+" · "+t.level+" "+b.to+" · "+(left>0?t.left+" "+duration(left,t):t.ready));
  bar(t.building,now-b.start,b.end-b.start,"wild-you");
  if(left>0)dust(b.id+"."+b.to);
  if(left>0&&b.crystalMs){
   // The server counts again at the press; waiting only makes it cheaper.
   const cost=Math.max(1,Math.ceil(left/b.crystalMs)),own=snapshot.wallet.crystals,poor=own<cost;
   const command="speed:"+b.id+":"+b.to,go=button("⚡ "+(poor?t.poor+" · 💎 "+own+" / "+cost:t.speed+" · 💎 "+cost),command,poor);
   // Crystals never leave on one tap.
   go.onclick=()=>{if(!go.disabled)confirmPay(doc,{title:"⚡ "+t.speed,lines:[what+" · "+t.level+" "+b.to,t.left+" "+duration(left,t)],price:cost,crystals:own,language,run:()=>void order(command)});};
  }
  }
  if(l.build&&l.dust&&l.buildings[0].level<SECOND_DEN)add("p",t.second+" "+SECOND_DEN+".","lair-note");
 }
 const error=t.errors[state.error]??"";
 // Whether a price can be paid right now.
 const affordable=cost=>have(cost).every(([,n,own])=>own>=n);
 return {t,l,c,wood,add,button,order,status,bar,price,building,construction,dust,traps,affordable,error,into(node){body=node;return this;},finish:()=>root.replaceChildren(fragment)};
}
