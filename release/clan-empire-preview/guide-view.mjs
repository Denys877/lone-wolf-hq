import {sectionDisclosure} from "./inventory-view.mjs";
import {BOSS,DAILY,GAP,MIN_MARCH,STRIKE} from "./map-world.mjs";
import {FORT,FORT_PRIZE} from "./fort-world.mjs";
import {CLAN} from "./clan-world.mjs";
import {DISHES,KITCHEN} from "./flame.mjs";
const hours=ms=>ms/3600000;
// Hours without raids after a move; the server keeps the same number in prices.mjs.
export const CALM_HOURS=8;
// Recovery: minutes for one point, percent of a rest by the level of the lair, hours between rests, percent of a potion.
export const MEND={health:1,energy:5,rest:[25,60],again:6,potion:50};
// The aim and the rules of the game; every number comes from the rules themselves.
// First steps, ticked off from what the server already knows about the player.
const texts={
 ru:{title:"Как играть",next:"Дальше",done:"Первые шаги пройдены!",
  aim:["Цель игры","Ты начинаешь одиноким волком. Прокачай героя, подними логово, собери воинов и вступи в клан. Главная цель: вместе с кланом взять дворец в центре карты и удержать его."],
  law:"Правила игры",laws:[
   ["🐺 Герой","Опыт за победы поднимает уровень, а с ним здоровье, силу, защиту и выносливость. Проиграл бой: теряешь здоровье, но не вещи и не уровень."],
   ["❤️ Здоровье",`Тратится в бою и восстанавливается само, даже когда игра закрыта: единица за ${MEND.health} мин. Быстрее: «Ратуша» → «Логово» → «Отдохнуть». Отдых сразу лечит от ${MEND.rest[0]} до ${MEND.rest[1]}% здоровья, чем выше логово, тем больше. Отдыхать можно раз в ${MEND.again} ч. Зелье здоровья возвращает ${MEND.potion}%. Если здоровье упало до нуля, подожди или выпей зелье, потом иди на охоту.`],
   ["⚡ Энергия",`Тратится на охоту, боссов и некоторые походы по карте. Восстанавливается сама, даже когда игра закрыта: единица за ${MEND.energy} мин. Зелье энергии возвращает ${MEND.potion}%. Ещё можно нажать на костёр и приготовить еду из мяса: блюдо даёт от ${DISHES.roast.energy} до ${DISHES.baked.energy} энергии, готовить можно ${KITCHEN.day} блюда в день.`],
   ["🏠 Логово","Уровень логова открывает остальные постройки. Золото, дерево и материалы добывай на охоте, вылазках и карте."],
   ["⚔️ Воины",`В поход идут минимум ${MIN_MARCH} воина. Воины не гибнут: раненые лечатся и возвращаются в строй.`],
   ["🐾 Отряды","Воинов можно разделить: ползунками на карте выбери, сколько пойдёт, остальные останутся дома. Одновременно могут идти отряды за добычей, в набег, к боссу, во дворец, на подмогу соклановцу и на вылазку, по одному каждого вида. Вылазка из казарм забирает всех, кто дома, поэтому отправляй её последней. Из твоих воинов логово защищают только те, кто остался дома."],
   ["🗺 Карта",`Жить можно только в зелёной зоне. Чем ближе к центру, тем богаче места и тем сильнее нужен отряд. За день с карты можно принести до ${DAILY.gold} золота, ${DAILY.wood} дерева и ${DAILY.items} материалов.`],
   ["🔥 Набеги",`Начинаются с логова ${STRIKE.den} уровня. Нельзя нападать на соклановцев и на тех, чьё логово ниже твоего больше чем на ${STRIKE.gap} уровня. Победитель забирает часть дерева, четверть склада всегда в безопасности.`],
   ["🛡 Щит героя","Выбери щит в рюкзаке и нажми «Надеть». Его бонусы действуют на героя. Логово от набегов он не защищает."],
   ["🛡 Щит логова",`Когда вражеский отряд достигает логова, на ${hours(STRIKE.shield)} ч включается защита от новых набегов. После боя над логовом виден купол. Оставшееся время смотри на карте. Если сам начнёшь набег, щит сразу исчезнет.`],
   ["📍 Перемещение логова",`Открой «Услуги» → «Перемещение логова» → «Выбрать место». Предмет из рюкзака не нужен. Выбери свободное место в зелёной зоне не ближе ${GAP} клеток от чужого логова. Проверь координаты и подтверди перенос.`],
   ["💎 Условия переноса",`Первый перенос бесплатный, следующие стоят кристаллов. Цена видна до подтверждения. Дождись возвращения отрядов с карты и окончания нападения. Здания, войска и запасы сохранятся. После переезда ${CALM_HOURS} ч нельзя начинать набеги. Сам переезд щита не даёт.`],
   ["👥 Клан",`Вступить можно, когда есть логово. Создать свой: с логова ${CLAN.den} уровня. Соклановцы вместе копят казну и защищают друг друга.`],
   ["🏰 Дворец",`Берут его только кланом, с логова ${FORT.den} уровня. Он принадлежит клану, пока внутри стоит хотя бы один отряд. За первый захват каждый получает ${FORT_PRIZE.crystals} кристаллов, ${FORT_PRIZE.gold} золота и ${FORT_PRIZE.wood} дерева.`],
   ["👹 Мировой босс",`Просыпается каждые ${hours(BOSS.period)} часов на ${hours(BOSS.awake)} часов. Его бьют все вместе, у каждого ${BOSS.tries} походов. Награду получает каждый, кто нанёс урон.`]],
  steps:[["Сходи на охоту","Нажми в лагере на глаза зверей в лесу за волком. Выбери зверя: за победу дают опыт, золото и иногда вещи."],
   ["Надень первую вещь","Нажми в лагере на рюкзак, открой предмет и нажми «Надеть». Вещи дают силу, защиту и выносливость."],
   ["Построй логово","Нажми в лагере на поле за костром. Основать логово его можно бесплатно, а лесопилка сама приносит дерево."],
   ["Построй казармы","Улучши логово до 2 уровня, потом нажми на место казарм на картинке."],
   ["Найми 3 воинов","Нажми «Казармы», вкладка «Воины». Троих уже можно отправить на вылазку за добычей."]],
  tips:["🧪 Зелья откроются, если нажать на волка, купить их можно в палатке магазина. Во время боя их пить нельзя.",
   "🎁 Заходи каждый день и забирай подарок у бревна с зарубками: награда растёт до 7 дня, пропуск начинает серию заново."]},
 uk:{title:"Як грати",next:"Далі",done:"Перші кроки пройдено!",
  aim:["Мета гри","Ти починаєш самотнім вовком. Прокачай героя, підніми лігво, збери воїнів і вступи до клану. Головна мета: разом із кланом узяти палац у центрі мапи й утримати його."],
  law:"Правила гри",laws:[
   ["🐺 Герой","Досвід за перемоги піднімає рівень, а з ним здоров’я, силу, захист і витривалість. Програв бій: втрачаєш здоров’я, але не речі й не рівень."],
   ["❤️ Здоров’я",`Витрачається в бою й відновлюється саме, навіть коли гру закрито: одиниця за ${MEND.health} хв. Швидше: «Ратуша» → «Лігво» → «Відпочити». Відпочинок одразу лікує від ${MEND.rest[0]} до ${MEND.rest[1]}% здоров’я, що вище лігво, то більше. Відпочивати можна раз на ${MEND.again} год. Зілля здоров’я повертає ${MEND.potion}%. Якщо здоров’я впало до нуля, зачекай або випий зілля, потім іди на полювання.`],
   ["⚡ Енергія",`Витрачається на полювання, босів і деякі походи мапою. Відновлюється сама, навіть коли гру закрито: одиниця за ${MEND.energy} хв. Зілля енергії повертає ${MEND.potion}%. Ще можна натиснути на багаття й приготувати їжу з м’яса: страва дає від ${DISHES.roast.energy} до ${DISHES.baked.energy} енергії, готувати можна ${KITCHEN.day} страви на день.`],
   ["🏠 Лігво","Рівень лігва відкриває інші споруди. Золото, дерево й матеріали добувай на полюванні, вилазках і мапі."],
   ["⚔️ Воїни",`У похід ідуть щонайменше ${MIN_MARCH} воїни. Воїни не гинуть: поранені лікуються й повертаються до строю.`],
   ["🐾 Загони","Воїнів можна розділити: повзунками на мапі обери, скільки піде, решта залишиться вдома. Одночасно можуть іти загони по здобич, у набіг, до боса, до палацу, на підмогу соклановцю й на вилазку, по одному кожного виду. Вилазка з казарм забирає всіх, хто вдома, тож відправляй її останньою. Із твоїх воїнів лігво захищають лише ті, хто залишився вдома."],
   ["🗺 Мапа",`Жити можна лише в зеленій зоні. Що ближче до центру, то багатші місця й то сильніший потрібен загін. За день із мапи можна принести до ${DAILY.gold} золота, ${DAILY.wood} дерева й ${DAILY.items} матеріалів.`],
   ["🔥 Набіги",`Починаються з лігва ${STRIKE.den} рівня. Не можна нападати на соклановців і на тих, чиє лігво нижче твого більше ніж на ${STRIKE.gap} рівні. Переможець забирає частину дерева, чверть складу завжди в безпеці.`],
   ["🛡 Щит героя","Вибери щит у рюкзаку й натисни «Одягнути». Його бонуси діють на героя. Лігво від набігів він не захищає."],
   ["🛡 Щит лігва",`Коли ворожий загін дістається лігва, на ${hours(STRIKE.shield)} год вмикається захист від нових набігів. Після бою над лігвом видно купол. На мапі можна перевірити, скільки часу лишилося. Якщо сам почнеш набіг, щит одразу зникне.`],
   ["📍 Переміщення лігва",`Відкрий «Послуги» → «Переміщення лігва» → «Вибрати місце». Предмет із рюкзака не потрібен. Вибери вільне місце в зеленій зоні не ближче ніж за ${GAP} клітинки від чужого лігва. Перевір координати й підтвердь перенесення.`],
   ["💎 Умови перенесення",`Перше перенесення безкоштовне, наступні коштують кристалів. Ціну видно до підтвердження. Дочекайся повернення загонів із мапи й завершення нападу. Будівлі, військо й запаси збережуться. Після переїзду ${CALM_HOURS} год не можна починати набіги. Сам переїзд щита не дає.`],
   ["👥 Клан",`Вступити можна, коли є лігво. Створити свій: з лігва ${CLAN.den} рівня. Соклановці разом збирають скарбницю й захищають одне одного.`],
   ["🏰 Палац",`Беруть його лише кланом, з лігва ${FORT.den} рівня. Він належить клану, доки всередині стоїть хоча б один загін. За перше захоплення кожен отримує ${FORT_PRIZE.crystals} кристалів, ${FORT_PRIZE.gold} золота й ${FORT_PRIZE.wood} дерева.`],
   ["👹 Світовий бос",`Прокидається кожні ${hours(BOSS.period)} годин на ${hours(BOSS.awake)} годин. Його б’ють усі разом, у кожного ${BOSS.tries} походів. Нагороду отримує кожен, хто завдав шкоди.`]],
  steps:[["Сходи на полювання","Натисни в таборі на очі звірів у лісі за вовком. Обери звіра: за перемогу дають досвід, золото й іноді речі."],
   ["Одягни першу річ","Натисни в таборі на рюкзак, відкрий предмет і натисни «Одягнути». Речі дають силу, захист і витривалість."],
   ["Збудуй лігво","Натисни в таборі на поле за багаттям. Заснувати лігво його можна безкоштовно, а лісопилка сама приносить дерево."],
   ["Збудуй казарми","Покращ лігво до 2 рівня, потім натисни на місце казарм на картинці."],
   ["Найми 3 воїнів","Натисни «Казарми», вкладка «Воїни». Трьох уже можна відправити на вилазку по здобич."]],
  tips:["🧪 Зілля відкриються, якщо натиснути на вовка, купити їх можна в наметі магазину. Під час бою їх пити не можна.",
   "🎁 Заходь щодня й забирай подарунок біля колоди із зарубками: нагорода росте до 7 дня, пропуск починає серію спочатку."]},
 en:{title:"How to play",next:"Next",done:"First steps complete!",
  aim:["Aim of the game","You start as a lone wolf. Train your hero, raise your lair, gather warriors and join a clan. The main aim: take the palace in the middle of the map with your clan and hold it."],
  law:"Rules of the game",laws:[
   ["🐺 Hero","Victories give experience and levels, and with them health, strength, defense and endurance. A lost battle costs health, never items or levels."],
   ["❤️ Health",`Spent in battle and returns by itself, even while the game is closed: one point every ${MEND.health} min. Faster: Hall → Den → Rest. A rest heals ${MEND.rest[0]} to ${MEND.rest[1]}% of your health at once, more with a higher den. You can rest once every ${MEND.again} hours. A health potion restores ${MEND.potion}%. If health falls to zero, wait or drink a potion before hunting.`],
   ["⚡ Energy",`Spent on hunts, bosses and some marches on the map. It returns by itself, even while the game is closed: one point every ${MEND.energy} min. An energy potion restores ${MEND.potion}%. You can also tap the campfire and cook meat: a dish gives ${DISHES.roast.energy} to ${DISHES.baked.energy} energy, and you can cook ${KITCHEN.day} dishes a day.`],
   ["🏠 Lair","The level of the lair opens the other buildings. Find gold, wood and materials on hunts, raids and the map."],
   ["⚔️ Warriors",`At least ${MIN_MARCH} warriors go on a march. Warriors never die: the wounded heal and return.`],
   ["🐾 Squads","Warriors can be divided: the sliders on the map choose how many go, the others stay at home. Squads for loot, a raid on a neighbour, the boss, the palace, help for a clanmate and a raid from the barracks can be out at once, one of each kind. The raid from the barracks takes everybody at home, so send it last. Of your warriors only those at home defend the lair."],
   ["🗺 Map",`You can live only in the green zone. The closer to the middle, the richer the places and the stronger the squad they need. One day on the map brings up to ${DAILY.gold} gold, ${DAILY.wood} wood and ${DAILY.items} materials.`],
   ["🔥 Raids",`They begin with a lair of level ${STRIKE.den}. You cannot attack clanmates or anyone whose lair is more than ${STRIKE.gap} levels below yours. The winner takes part of the wood; a quarter of the storehouse is always safe.`],
   ["🛡 Hero shield","Select a shield in your backpack and tap Equip. Its bonuses apply to your hero. It does not protect your lair from raids."],
   ["🛡 Lair shield",`When an enemy squad reaches your lair, your lair gains ${hours(STRIKE.shield)} hours of protection from new raids. A dome appears over the lair after the battle. Check the map for time remaining. Starting your own raid removes the shield immediately.`],
   ["📍 Move the lair",`Open Services → Move the lair → Choose a place. No backpack item is needed. Pick an open spot in the green zone at least ${GAP} cells from any other lair. Check the coordinates and confirm the move.`],
   ["💎 Moving costs and limits",`Your first move is free. Later moves cost crystals. You can see the price before confirming. Wait for your squads to return from the map and any attack to end. You keep your buildings, troops and supplies. Moving prevents you from starting raids for ${CALM_HOURS} hours and grants no shield.`],
   ["👥 Clan",`You need a lair to join one, and a lair of level ${CLAN.den} to found your own. Clanmates share a treasury and defend each other.`],
   ["🏰 Palace",`Only a clan can take it, with lairs of level ${FORT.den}. It is yours while at least one squad stands inside. For the first capture everyone gets ${FORT_PRIZE.crystals} crystals, ${FORT_PRIZE.gold} gold and ${FORT_PRIZE.wood} wood.`],
   ["👹 World boss",`Wakes every ${hours(BOSS.period)} hours for ${hours(BOSS.awake)} hours. Everybody fights it together, with ${BOSS.tries} marches each. All who dealt damage get a reward.`]],
  steps:[["Go hunting","In the camp, tap the eyes of the beasts in the wood behind the wolf. Pick a beast: victories give experience, gold and sometimes gear."],
   ["Wear your first item","In the camp, tap the backpack, open an item and equip it. Gear adds strength, defense and endurance."],
   ["Found your lair","In the camp, tap the field behind the fire. It is free, and the sawmill brings wood by itself."],
   ["Build the barracks","Upgrade the den to level 2, then tap the barracks site in the picture."],
   ["Hire 3 warriors","Tap the barracks and open Warriors. Three are enough for a first raid."]],
  tips:["🧪 Tap the wolf to find your potions; the shop sells them. They cannot be used during a battle.",
   "🎁 Come back daily and take the gift at the notched log: the reward grows until day 7, and a missed day restarts the streak."]}
};
export function guideSteps(snapshot){
 const lair=snapshot.lair,army=lair?.army;
 return [snapshot.character.totalXp>0,snapshot.inventory.items.some(i=>i.equipped),
  ...(lair?[lair.founded===true,(army?.barracks?.level??0)>0,(army?.used??0)>=3]:[])];
}
export function renderGuide(root,snapshot,language="ru"){
 if(!root)return;
 root.replaceChildren();root.hidden=!snapshot?.character||!snapshot?.inventory;
 if(root.hidden)return;
 const t=texts[language]??texts.ru,done=guideSteps(snapshot),current=done.indexOf(false),doc=root.ownerDocument;
 const add=(to,tag,text,cls)=>{const n=doc.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;to.append(n);return n;};
 // Opened for newcomers; afterwards it is one quiet line.
 const body=sectionDisclosure(root,"guide","❓ "+t.title+(current<0?"":" · "+done.filter(Boolean).length+"/"+done.length),root,current>=0&&done.filter(Boolean).length<3);
 add(body,"h3",t.aim[0],"guide-head");add(body,"p",t.aim[1],"guide-tip");
 if(current<0)add(body,"p","✅ "+t.done);
 else{
  const list=add(body,"ol","","guide-steps");
  done.forEach((ok,i)=>{
   const li=add(list,"li","",ok?"guide-done":i===current?"guide-now":"");
   add(li,"b",(ok?"✓ ":i===current?"➤ ":"")+t.steps[i][0]);
   if(i===current){li.setAttribute("aria-current","step");add(li,"p",t.steps[i][1]);}
  });
 }
 for(const tip of t.tips)add(body,"p",tip,"guide-tip");
 add(body,"h3",t.law,"guide-head");
 for(const [name,rule] of t.laws)add(add(body,"p","","guide-tip"),"b",name).after(" "+rule);
}
