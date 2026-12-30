import {WALL_PRIZE} from "./wall-world.mjs";
import {BLESS,DISHES,KITCHEN,SIPS} from "./flame.mjs";
import {sectionDisclosure} from "./inventory-view.mjs";
import {BOSS,CELL_MS,DAILY,GUARD,MIN_MARCH,STRIKE,strikeChance,DEATH,fallen,strikeHurt} from "./map-world.mjs";
import {CHEST,DUST,HORN,HORN_DAY} from "./dust-world.mjs";
import {FORT,FORT_PRIZE} from "./fort-world.mjs";
import {CLAN,CLAN_LEVELS,GIVE} from "./clan-world.mjs";
import {CIRCLE,LIMIT,REWARDS} from "./invite-world.mjs";
const [near,far]=Object.keys(REWARDS);
const hours=ms=>ms/3600000;
// Hours without raids after a move; the server keeps the same number in prices.mjs.
export const CALM_HOURS=8;
// The aim and the rules of the game; every number comes from the rules themselves.
// First steps, ticked off from what the server already knows about the player.
export const RAID_PERCENT=30;
const gold=1000,wood=600,capacity=600,load=80,safe=Math.floor(capacity/4);
const available=n=>Math.floor((n-safe)*RAID_PERCENT/100);
export const raidExample={gold,wood,capacity,load,safe,maxGold:available(gold),maxWood:available(wood),take:load/2};
const ex=raidExample,least=strikeChance(0,1),most=strikeChance(1,0);
// The chance of a clan to take the empty palace with n squads of one attack, one after another.
export const siege=(attack,n)=>{let miss=1;for(let i=0;i<n;i++)miss*=1-strikeChance(attack,Math.floor(FORT.guards*Math.max(FORT.least,FORT.tired.defense**i)))/100;return Math.round(100-100*miss);};
const troop=30,toll=fallen(strikeHurt(troop,false),false),killed=won=>Math.round(100*(won?DEATH.won:DEATH.lost));
const might=100,few=3,many=5,worn=Math.round(100-100*FORT.tired.defense),spent=Math.round(100-100*FORT.tired.attack);
const top=CLAN_LEVELS.at(-1),second=CLAN_LEVELS[1],thanks=GIVE.dust.q*DUST.q/60000;
// The rank of a hunter: experience for the first ones, the last rank and what each dangerous forest asks for.
export const RANK={first:40,second:120,most:10,open:[[8,1],[15,2],[25,4]]};
const [third,fourth,fifth]=RANK.open;
const step=CELL_MS/1000,muster=STRIKE.muster/60000;
const texts={
 ru:{title:"Как играть",next:"Дальше",done:"Первые шаги пройдены!",
  aim:["Цель игры","Ты начинаешь одиноким волком. Прокачай героя, подними логово, собери воинов и вступи в клан. Главная цель: вместе с кланом взять дворец в центре карты и удержать его."],
  law:"Правила игры",laws:[
   ["🐺 Герой","Опыт за победы поднимает уровень, а с ним здоровье, силу, защиту и выносливость. Проиграл бой: теряешь здоровье, но не вещи и не уровень."],
   ["📗 Два вида опыта",`Это разные вещи. Просто «Опыт» поднимает уровень героя. Его дают победы на охоте и задания. «Опыт охотника» уровень не поднимает, он растит ранг охотника, всего рангов ${RANK.most}. Его дают лесные охоты, за опасного зверя больше, и немного даже за поражение. Для первого ранга нужно ${RANK.first}, для второго ${RANK.second}. Ранг помогает читать следы и попадать по зверю и открывает опасные охоты: третья требует уровень героя ${third[0]} и ранг ${third[1]}, четвёртая ${fourth[0]} и ${fourth[1]}, пятая ${fifth[0]} и ${fifth[1]}. У командиров опыт свой, они получают его за вылазки.`],
   ["🏠 Логово",`Уровень логова открывает остальные постройки. Золото, дерево и материалы добывай на охоте, вылазках и карте. Когда частокол достроен, ты автоматически получаешь ${WALL_PRIZE} кристалла. Если он уже стоит, награда придёт при входе. За улучшения кристаллы не дают.`],
   ["⚔️ Воины",`В поход идут минимум ${MIN_MARCH} воина. Раненые лечатся и возвращаются в строй. Лишних можно расформировать: «Казармы», вкладка «Воины». Они уйдут навсегда, плата за них не вернётся.`],
   ["🐾 Отряды","Воинов можно разделить: ползунками на карте выбери, сколько пойдёт, остальные останутся дома. Одновременно могут идти отряды за добычей, в набег, к боссу, во дворец, на подмогу соклановцу и на вылазку, по одному каждого вида. Вылазка из казарм забирает всех, кто дома, поэтому отправляй её последней. До конца таймера её можно отменить в казармах. Отряд вернётся сразу, без добычи и опыта. Из твоих воинов логово защищают только те, кто остался дома."],
   ["🗺 Карта",`Жить можно только в зелёной зоне. Чем ближе к центру, тем богаче места и тем сильнее нужен отряд. За день с карты можно принести до ${DAILY.gold} золота, ${DAILY.wood} дерева и ${DAILY.items} материалов.`],
   ["🔥 Набеги",`На карте выбери чужое логово без щита. Оба логова должны быть не ниже ур. ${STRIKE.den}. Нельзя нападать на соклановцев и на тех, кто отстаёт больше чем на ${STRIKE.gap} ур. За ${STRIKE.spy} золота можно разведать цель. Выбери минимум ${MIN_MARCH} воинов и начни набег за ${STRIKE.energy} энергии. Твой щит исчезнет.`],
   ["💰 Награда за набег",`После победы дождись возвращения отряда и нажми «Забрать добычу». При поражении добычи нет. Склад защищает по четверти своей вместимости в золоте и дереве. Отряд забирает до ${RAID_PERCENT}% каждого остатка с округлением вниз. Груз делится поровну, свободное место занимает второй ресурс. Попавшие в капканы воины груз не несут.`],
   ["📦 Пример добычи",`У цели ${ex.gold} золота и ${ex.wood} дерева. Склад на ${ex.capacity} защищает по ${ex.safe}. Доступно до ${ex.maxGold} золота и ${ex.maxWood} дерева. При грузоподъёмности ${ex.load} ты привезёшь ${ex.take} золота и ${ex.take} дерева.`],
   ["🛡 Щит героя","Выбери щит в рюкзаке и нажми «Надеть». Его бонусы действуют на героя. Логово от набегов он не защищает."],
   ["🛡 Щит логова",`Когда вражеский отряд достигает логова, на ${hours(STRIKE.shield)} ч включается защита от новых набегов. После боя над логовом виден купол. Оставшееся время смотри на карте. Если сам начнёшь набег, щит сразу исчезнет.`],
   ["🎯 Шанс набега",`Шанс зависит от атаки отряда и защиты цели: от ${least}% до ${most}%, дальше решает удача. Защиту дают воины дома, уровень логова, частокол и отряды соклановцев. Посылай Клыков, у них самая сильная атака. Стражей оставляй дома, они защищают лучше всех. Атаку отряда повышают сила героя и «Ярость стаи». Командиры в набегах не участвуют.`],
   ["☠️ Гибель воинов",`Воины гибнут только в атаке, которую ты начинаешь сам: в набеге на чужое логово или на дворец. После поражения погибает ${killed(false)}% раненых, после победы в набеге ${killed(true)}%. Отряд из ${troop} воинов в проигранном набеге потеряет ${toll}. При защите своего логова, помощи соклановцам, на вылазках, на карте и у мирового босса никто не гибнет.`],
   ["🔥 Пожар",`Если враг победил, логово горит на карте ${hours(STRIKE.fire)} ч. Это только вид: ресурсы и здания от огня не страдают. 🌧️ Лунный дождь тушит пожар сразу. Нажми на своё логово на карте.`],
   ["⏩ Ускорения",`🌙 Лунная пыль сокращает стройку, обучение и лечение. 📯 Волчий рог делает вылазку короче на ${hours(HORN)} ч, до ${HORN_DAY} раз в день. 🪶 Перо ворона сразу возвращает отряд, который уже идёт домой из набега. Рог дают задания клана, перо даёт мировой босс, а ещё они бывают в сундуке и в магазине.`],
   ["📍 Перемещение логова",`Открой «Услуги» → «Перемещение логова» → «Выбрать место». Предмет из рюкзака не нужен. Выбери свободное место в зелёной зоне. Логово занимает квадрат два на два клетки, и его можно поставить вплотную к другим. Проверь координаты и подтверди перенос.`],
   ["💎 Условия переноса",`Первый перенос бесплатный, следующие стоят кристаллов. Цена видна до подтверждения. Дождись возвращения отрядов с карты и окончания нападения. Здания, войска и запасы сохранятся. После переезда ${CALM_HOURS} ч нельзя начинать набеги. Сам переезд щита не даёт.`],
   ["🐺 Награда за друзей",`Открой «Стая» и отправь другу свою ссылку. Когда его волк дорастёт до ур. ${near}, ты получишь ${REWARDS[near].gold} золота и ${REWARDS[near].wood} дерева, а на ур. ${far} ещё ${REWARDS[far].gold} золота и ${REWARDS[far].materials.ore} железной руды. Не больше ${LIMIT.day} наград в день и ${LIMIT.total} всего. Забирай их кнопкой «Забрать».`],
   ["🐾 Друзья друзей",`Твой друг позвал своего друга, а тот своего? За каждого из них ты получишь по ${CIRCLE.gold} золота, когда их волки дорастут до ур. ${CIRCLE.level}. Дальше цепочка не считается. Не больше ${CIRCLE.day} таких наград в день и ${CIRCLE.total} всего.`],
   ["👹 Мировой босс",`Просыпается каждые ${hours(BOSS.period)} часов на ${hours(BOSS.awake)} часов. Его бьют все вместе, у каждого ${BOSS.tries} походов. Награду получает каждый, кто нанёс урон.`]],
  pack:"👥 Всё про клан",packs:[
   ["👥 Клан",`Вступить можно, когда есть логово. Создать свой: с логова ${CLAN.den} уровня. Соклановцы вместе копят казну и защищают друг друга. Приглашают в клан лидер и офицеры: на карте мира нажми на логово игрока. В приглашении видно, кто тебя зовёт и кто лидер.`],
   ["👑 Кто что может","Лидер в клане один. Он может всё: назначает и снимает офицеров, исключает любого, повышает уровень клана за казну, меняет ссылку клана и передаёт клан. Офицеров может быть сколько угодно. Они приглашают и принимают волков и исключают только участников. Участник вносит в казну, защищает своих и ходит на дворец. Новички всегда приходят участниками."],
   ["🔁 Передача клана","Лидер выбирает соклановца внизу окна клана и подтверждает. Тот становится лидером, прежний лидер офицером, у остальных ничего не меняется. Казна и уровень клана сохраняются. Новый лидер может передать клан обратно, когда захочет, это бесплатно. Забрать лидерство без его согласия нельзя, поэтому передавай клан только тому, кому доверяешь."],
   ["🏦 Казна и уровень клана",`Золото и дерево можно внести в казну в окне клана. За казну лидер поднимает уровень клана, всего уровней ${CLAN_LEVELS.length}. Каждый уровень помогает всем соклановцам сразу: растёт число мест, стройка идёт быстрее, лесопилка даёт больше дерева. На втором уровне это ${second.size} места, стройка быстрее на ${second.build}% и дерева больше на ${second.saw}%. На высшем уровне ${top.size} мест, ${top.build}% и ${top.saw}%. Кто за день внесёт ${GIVE.sum} золота или дерева, получит лунную пыль на ${thanks} минут, раз в день. Забрать взнос обратно нельзя. Если выйти из клана, его помощь пропадёт.`],
   ["🎁 Перенос от клана","Если бесплатный перенос логова уже потрачен, клан дарит ещё один. Вступи в клан, открой его окно и нажми «Забрать». Подарок даётся каждому игроку один раз, даже если сменить клан."],
   ["🏘 Базы рядом",`Соклановцы могут поставить логова вплотную. Тогда подмога идёт быстрее: ${step} секунд на клетку и ещё ${muster} минут на сбор. Одному логову помогают до ${GUARD.most} отрядов сразу. Сам строй от набегов не защищает: защищают щит, воины дома и подмога.`],
   ["🏰 Дворец",`Берут его только кланом, с логова ${FORT.den} уровня. Он принадлежит клану, пока внутри стоит хотя бы один отряд. За первый захват каждый получает ${FORT_PRIZE.crystals} кристаллов, ${FORT_PRIZE.gold} золота и ${FORT_PRIZE.wood} дерева.`],
   ["⚔️ Захват дворца",`Каждый посылает один отряд, минимум ${MIN_MARCH} воина, за ${FORT.energy} энергии. Ничей дворец держит стража с защитой ${FORT.guards}, каждый проигравший отряд ослабляет её на ${worn}%. Один отряд с атакой ${might} берёт дворец с шансом ${siege(might,1)}%, ${few} таких отряда подряд ${siege(might,few)}%, ${many} отрядов ${siege(might,many)}%. Если внутри другой клан, нужно победить все его отряды по очереди: после каждой победы атака отряда падает на ${spent}%. Посылай Клыков, самый сильный отряд пусть приходит последним. После захвата ${hours(FORT.truce)} ч нападать нельзя: за это время приведи Стражей.`],
   ["⏳ Один отряд или несколько","Дворец может взять и один отряд, если победит стражу: он сразу перейдёт всему клану. Несколько отрядов бьются в порядке прибытия, и приходить одновременно не нужно: стража остаётся ослабленной до захвата. Если первый отряд победил, остальные встают внутрь без боя. Если дворец раньше взял другой клан, опоздавшие вернутся домой."]],
  steps:[["Сходи на охоту","Нажми в лагере на глаза зверей в лесу за волком. Выбери зверя: за победу дают опыт, золото и иногда вещи."],
   ["Надень первую вещь","Нажми в лагере на рюкзак, открой предмет и нажми «Надеть». Вещи дают силу, защиту и выносливость."],
   ["Построй логово","Нажми в лагере на поле за костром. Основать логово его можно бесплатно, а лесопилка сама приносит дерево."],
   ["Построй казармы","Улучши логово до 2 уровня, потом нажми на место казарм на картинке."],
   ["Найми 3 воинов","Нажми «Казармы», вкладка «Воины». Троих уже можно отправить на вылазку за добычей."]],
  recoveryTitle:"Восстановление здоровья и энергии",recovery:[
   ["❤️ Здоровье героя",`Даже после поражения и вне игры волк восстанавливает 1 ед. здоровья в минуту. Если осталось 40 из 100, до полного здоровья нужен час.`],
   ["🏠 Отдых в логове",`Закончи охоту и нажми «Отдохнуть» в логове. Раз в 6 часов можно вернуть от 25% максимального здоровья на первом уровне логова до 60% на десятом. Каждый отдых даёт ещё 20 ед. энергии.`],
   ["⚡ Энергия",`Даже вне игры ты получаешь 1 ед. за 3 минуты. Без бонусов ${STRIKE.energy} ед. для набега восстановятся за час, а 100 ед. — за 5 часов. Таймер под шкалой показывает время до полного запаса.`],
   ["🔥 Как ускорить восстановление",`Каждый уровень логова после первого добавляет 2% к скорости восстановления энергии. Выбери «Лунное пламя» у костра, чтобы получить ещё 20% на ${hours(BLESS.ms)} ч. На десятом уровне вместе это +38%.`],
   ["🍲 Еда у костра",`В день можно приготовить ${KITCHEN.day} блюда. Забери готовое блюдо и съешь его в рюкзаке или у костра. Жаркое охотника даёт ${DISHES.roast.energy} ед. энергии, лесная похлёбка — ${DISHES.stew.energy}, запечённое мясо — ${DISHES.baked.energy}.`],
   ["🧪 Зелья",`Купи зелье в магазине и нажми на волка вне боя. Зелье возвращает половину максимального здоровья или энергии. Излишек сгорает. Зелий энергии можно выпить не больше ${SIPS} в день.`],
   ["🩹 Раненые воины",`Воины лечатся сами, обычно за 3 часа. В Ратуше открой «Лазарет», чтобы узнать, кто и когда вернётся в строй. Седая ускоряет лечение раненых с вылазки, которую возглавляет.`]],
  tips:[
   `🎁 Сундук стаи открывается каждые ${hours(CHEST.ms)} ч, до ${CHEST.day} раз в день. Четвёртый самый богатый. Сундуки не копятся: пока не откроешь один, следующий не начнёт отсчёт. Нажми в лагере на бревно с зарубками.`,
   "📅 Там же ждёт награда за вход: золото, а с логовом ещё и подарок дня. До 7 дня она растёт, на 7 день дают кристаллы, эссенцию и пыль на 8 часов. Пропустишь день, и серия начнётся сначала."]},
 uk:{title:"Як грати",next:"Далі",done:"Перші кроки пройдено!",
  aim:["Мета гри","Ти починаєш самотнім вовком. Прокачай героя, підніми лігво, збери воїнів і вступи до клану. Головна мета: разом із кланом узяти палац у центрі мапи й утримати його."],
  law:"Правила гри",laws:[
   ["🐺 Герой","Досвід за перемоги піднімає рівень, а з ним здоров’я, силу, захист і витривалість. Програв бій: втрачаєш здоров’я, але не речі й не рівень."],
   ["📗 Два види досвіду",`Це різні речі. Просто «Досвід» піднімає рівень героя. Його дають перемоги на полюванні та завдання. «Досвід мисливця» рівень не піднімає, він підвищує ранг мисливця, усього рангів ${RANK.most}. Його дають лісові полювання, за небезпечного звіра більше, і трохи навіть за поразку. Для першого рангу потрібно ${RANK.first}, для другого ${RANK.second}. Ранг допомагає читати сліди й влучати по звіру та відкриває небезпечні полювання: третє потребує рівень героя ${third[0]} і ранг ${third[1]}, четверте ${fourth[0]} і ${fourth[1]}, п’яте ${fifth[0]} і ${fifth[1]}. У командирів досвід свій, вони отримують його за вилазки.`],
   ["🏠 Лігво",`Рівень лігва відкриває інші споруди. Золото, дерево й матеріали добувай на полюванні, вилазках і мапі. Коли частокіл добудовано, ти автоматично отримуєш ${WALL_PRIZE} кристали. Якщо він уже стоїть, нагорода надійде під час входу. За поліпшення кристалів не дають.`],
   ["⚔️ Воїни",`У похід ідуть щонайменше ${MIN_MARCH} воїни. Поранені лікуються й повертаються до строю. Зайвих можна розформувати: «Казарми», вкладка «Воїни». Вони підуть назавжди, плата за них не повернеться.`],
   ["🐾 Загони","Воїнів можна розділити: повзунками на мапі обери, скільки піде, решта залишиться вдома. Одночасно можуть іти загони по здобич, у набіг, до боса, до палацу, на підмогу соклановцю й на вилазку, по одному кожного виду. Вилазка з казарм забирає всіх, хто вдома, тож відправляй її останньою. До кінця відліку її можна скасувати в казармах. Загін повернеться одразу, без здобичі й досвіду. Із твоїх воїнів лігво захищають лише ті, хто залишився вдома."],
   ["🗺 Мапа",`Жити можна лише в зеленій зоні. Що ближче до центру, то багатші місця й то сильніший потрібен загін. За день із мапи можна принести до ${DAILY.gold} золота, ${DAILY.wood} дерева й ${DAILY.items} матеріалів.`],
   ["🔥 Набіги",`На мапі вибери чуже лігво без щита. Обидва лігва мають бути не нижче рів. ${STRIKE.den}. Не можна нападати на соклановців і тих, хто відстає більш ніж на ${STRIKE.gap} рівні. За ${STRIKE.spy} золота можна розвідати ціль. Вибери щонайменше ${MIN_MARCH} воїнів і почни набіг за ${STRIKE.energy} енергії. Твій щит зникне.`],
   ["💰 Нагорода за набіг",`Після перемоги дочекайся повернення загону й натисни «Забрати здобич». У разі поразки здобичі немає. Склад захищає чверть своєї місткості для кожного ресурсу. Загін забирає до ${RAID_PERCENT}% кожного залишку з округленням униз. Вантаж ділять порівну, вільне місце займає інший ресурс. Воїни в капканах вантажу не несуть.`],
   ["📦 Приклад здобичі",`У цілі ${ex.gold} золота й ${ex.wood} деревини. Склад місткістю ${ex.capacity} захищає по ${ex.safe}. Доступно до ${ex.maxGold} золота й ${ex.maxWood} деревини. За вантажопідйомності ${ex.load} ти привезеш ${ex.take} золота й ${ex.take} деревини.`],
   ["🛡 Щит героя","Вибери щит у рюкзаку й натисни «Одягнути». Його бонуси діють на героя. Лігво від набігів він не захищає."],
   ["🛡 Щит лігва",`Коли ворожий загін дістається лігва, на ${hours(STRIKE.shield)} год вмикається захист від нових набігів. Після бою над лігвом видно купол. На мапі можна перевірити, скільки часу лишилося. Якщо сам почнеш набіг, щит одразу зникне.`],
   ["🎯 Шанс набігу",`Шанс залежить від атаки загону й захисту цілі: від ${least}% до ${most}%, далі вирішує вдача. Захист дають воїни вдома, рівень лігва, частокіл і загони соклановців. Посилай Ікла, у них найсильніша атака. Вартових лишай удома, вони захищають найкраще. Атаку загону підвищують сила героя та «Лють зграї». Командири в набігах участі не беруть.`],
   ["☠️ Загибель воїнів",`Воїни гинуть лише в атаці, яку ти починаєш сам: у набігу на чуже лігво або на палац. Після поразки гине ${killed(false)}% поранених, після перемоги в набігу ${killed(true)}%. Загін із ${troop} воїнів у програному набігу втратить ${toll}. Під час захисту свого лігва, допомоги соклановцям, на вилазках, на мапі та біля світового боса ніхто не гине.`],
   ["🔥 Пожежа",`Якщо ворог переміг, лігво горить на мапі ${hours(STRIKE.fire)} год. Це лише вигляд: ресурси й споруди від вогню не страждають. 🌧️ Місячний дощ гасить пожежу одразу. Натисни на своє лігво на мапі.`],
   ["⏩ Прискорення",`🌙 Місячний пил скорочує будівництво, навчання й лікування. 📯 Вовчий ріг робить вилазку коротшою на ${hours(HORN)} год, до ${HORN_DAY} разів на день. 🪶 Перо ворона одразу повертає загін, який уже йде додому з набігу. Ріг дають завдання клану, перо дає світовий бос, а ще вони бувають у скрині та в магазині.`],
   ["📍 Переміщення лігва",`Відкрий «Послуги» → «Переміщення лігва» → «Вибрати місце». Предмет із рюкзака не потрібен. Вибери вільне місце в зеленій зоні. Лігво займає квадрат два на два клітинки, і його можна поставити впритул до інших. Перевір координати й підтвердь перенесення.`],
   ["💎 Умови перенесення",`Перше перенесення безкоштовне, наступні коштують кристалів. Ціну видно до підтвердження. Дочекайся повернення загонів із мапи й завершення нападу. Будівлі, військо й запаси збережуться. Після переїзду ${CALM_HOURS} год не можна починати набіги. Сам переїзд щита не дає.`],
   ["🐺 Нагорода за друзів",`Відкрий «Зграя» й надішли другові своє посилання. Коли його вовк доросте до рів. ${near}, ти отримаєш ${REWARDS[near].gold} золота й ${REWARDS[near].wood} деревини, а на рів. ${far} ще ${REWARDS[far].gold} золота й ${REWARDS[far].materials.ore} залізної руди. Не більше ${LIMIT.day} нагород на день і ${LIMIT.total} усього. Забирай їх кнопкою «Забрати».`],
   ["🐾 Друзі друзів",`Твій друг покликав свого друга, а той свого? За кожного з них ти отримаєш по ${CIRCLE.gold} золота, коли їхні вовки доростуть до рів. ${CIRCLE.level}. Далі ланцюжок не рахується. Не більше ${CIRCLE.day} таких нагород на день і ${CIRCLE.total} усього.`],
   ["👹 Світовий бос",`Прокидається кожні ${hours(BOSS.period)} годин на ${hours(BOSS.awake)} годин. Його б’ють усі разом, у кожного ${BOSS.tries} походів. Нагороду отримує кожен, хто завдав шкоди.`]],
  pack:"👥 Усе про клан",packs:[
   ["👥 Клан",`Вступити можна, коли є лігво. Створити свій: з лігва ${CLAN.den} рівня. Соклановці разом збирають скарбницю й захищають одне одного. Запрошують до клану лідер і офіцери: на мапі світу натисни на лігво гравця. У запрошенні видно, хто тебе кличе і хто лідер.`],
   ["👑 Хто що може","Лідер у клані один. Він може все: призначає та знімає офіцерів, виключає будь-кого, підвищує рівень клану за скарбницю, змінює посилання клану й передає клан. Офіцерів може бути скільки завгодно. Вони запрошують і приймають вовків та виключають лише учасників. Учасник вносить до скарбниці, захищає своїх і ходить на палац. Новачки завжди приходять учасниками."],
   ["🔁 Передача клану","Лідер вибирає соклановця внизу вікна клану й підтверджує. Той стає лідером, попередній лідер офіцером, у решти нічого не змінюється. Скарбниця й рівень клану зберігаються. Новий лідер може передати клан назад, коли захоче, це безкоштовно. Забрати лідерство без його згоди не можна, тому передавай клан лише тому, кому довіряєш."],
   ["🏦 Скарбниця й рівень клану",`Золото й деревину можна внести до скарбниці у вікні клану. За скарбницю лідер піднімає рівень клану, усього рівнів ${CLAN_LEVELS.length}. Кожен рівень допомагає всім соклановцям одразу: росте кількість місць, будівництво йде швидше, лісопилка дає більше деревини. На другому рівні це ${second.size} місця, будівництво швидше на ${second.build}% і деревини більше на ${second.saw}%. На найвищому рівні ${top.size} місць, ${top.build}% і ${top.saw}%. Хто за день внесе ${GIVE.sum} золота чи деревини, отримає місячний пил на ${thanks} хвилин, раз на день. Забрати внесок назад не можна. Якщо вийти з клану, його допомога зникне.`],
   ["🎁 Перенесення від клану","Якщо безкоштовне перенесення лігва вже витрачено, клан дарує ще одне. Вступи до клану, відкрий його вікно й натисни «Забрати». Подарунок дається кожному гравцеві один раз, навіть якщо змінити клан."],
   ["🏘 Бази поруч",`Соклановці можуть поставити лігва впритул. Тоді допомога йде швидше: ${step} секунд на клітинку і ще ${muster} хвилин на збір. Одному лігву допомагають до ${GUARD.most} загонів одразу. Сам стрій від набігів не захищає: захищають щит, воїни вдома й допомога.`],
   ["🏰 Палац",`Беруть його лише кланом, з лігва ${FORT.den} рівня. Він належить клану, доки всередині стоїть хоча б один загін. За перше захоплення кожен отримує ${FORT_PRIZE.crystals} кристалів, ${FORT_PRIZE.gold} золота й ${FORT_PRIZE.wood} дерева.`],
   ["⚔️ Захоплення палацу",`Кожен посилає один загін, щонайменше ${MIN_MARCH} воїни, за ${FORT.energy} енергії. Нічийний палац тримає варта із захистом ${FORT.guards}, кожен загін, що програв, послаблює її на ${worn}%. Один загін з атакою ${might} бере палац із шансом ${siege(might,1)}%, ${few} такі загони поспіль ${siege(might,few)}%, ${many} загонів ${siege(might,many)}%. Якщо всередині інший клан, треба перемогти всі його загони по черзі: після кожної перемоги атака загону падає на ${spent}%. Посилай Ікла, найсильніший загін хай приходить останнім. Після захоплення ${hours(FORT.truce)} год нападати не можна: за цей час приведи Вартових.`],
   ["⏳ Один загін чи кілька","Палац може взяти й один загін, якщо переможе варту: він одразу перейде всьому клану. Кілька загонів б’ються в порядку прибуття, і приходити одночасно не потрібно: варта лишається ослабленою до захоплення. Якщо перший загін переміг, решта стає всередину без бою. Якщо палац раніше взяв інший клан, ті, хто запізнився, повернуться додому."]],
  steps:[["Сходи на полювання","Натисни в таборі на очі звірів у лісі за вовком. Обери звіра: за перемогу дають досвід, золото й іноді речі."],
   ["Одягни першу річ","Натисни в таборі на рюкзак, відкрий предмет і натисни «Одягнути». Речі дають силу, захист і витривалість."],
   ["Збудуй лігво","Натисни в таборі на поле за багаттям. Заснувати лігво його можна безкоштовно, а лісопилка сама приносить дерево."],
   ["Збудуй казарми","Покращ лігво до 2 рівня, потім натисни на місце казарм на картинці."],
   ["Найми 3 воїнів","Натисни «Казарми», вкладка «Воїни». Трьох уже можна відправити на вилазку по здобич."]],
  recoveryTitle:"Відновлення здоров’я та енергії",recovery:[
   ["❤️ Здоров’я героя",`Навіть після поразки й поза грою вовк відновлює 1 од. здоров’я за хвилину. Якщо залишилося 40 зі 100, до повного одужання потрібна година.`],
   ["🏠 Відпочинок у лігві",`Заверши полювання й натисни «Відпочити» в лігві. Раз на 6 годин можна відновити від 25% максимального здоров’я на першому рівні лігва до 60% на десятому. Кожен відпочинок дає ще 20 од. енергії.`],
   ["⚡ Енергія",`Навіть поза грою ти отримуєш 1 од. за 3 хвилини. Без бонусів ${STRIKE.energy} од. для набігу відновляться за годину, а 100 од. — за 5 годин. Таймер під шкалою показує час до повного запасу.`],
   ["🔥 Як прискорити відновлення",`Кожен рівень лігва після першого додає 2% до швидкості відновлення енергії. Вибери «Місячне полум’я» біля багаття, щоб отримати ще 20% на ${hours(BLESS.ms)} год. На десятому рівні разом це +38%.`],
   ["🍲 Їжа на багатті",`За день можна приготувати ${KITCHEN.day} страви. Забери готову страву та з’їж її в рюкзаку або біля багаття. Печеня мисливця дає ${DISHES.roast.energy} од. енергії, лісова юшка — ${DISHES.stew.energy}, запечене м’ясо — ${DISHES.baked.energy}.`],
   ["🧪 Зілля",`Купи зілля в магазині й натисни на вовка поза боєм. Зілля відновлює половину максимального здоров’я або енергії. Надлишок втрачається. Зілля енергії можна випити не більше ${SIPS} на день.`],
   ["🩹 Поранені воїни",`Воїни одужують самі, зазвичай за 3 години. У Ратуші відкрий «Лазарет», щоб дізнатися, хто й коли повернеться до строю. Сива прискорює лікування поранених із вилазки, яку очолює.`]],
  tips:[
   `🎁 Скриня зграї відкривається кожні ${hours(CHEST.ms)} год, до ${CHEST.day} разів на день. Четверта найбагатша. Скрині не накопичуються: поки не відкриєш одну, наступна не почне відлік. Натисни в таборі на колоду із зарубками.`,
   "📅 Там само чекає нагорода за вхід: золото, а з лігвом ще й подарунок дня. До 7 дня вона зростає, на 7 день дають кристали, есенцію та пил на 8 годин. Пропустиш день, і серія почнеться спочатку."]},
 en:{title:"How to play",next:"Next",done:"First steps complete!",
  aim:["Aim of the game","You start as a lone wolf. Train your hero, raise your lair, gather warriors and join a clan. The main aim: take the palace in the middle of the map with your clan and hold it."],
  law:"Rules of the game",laws:[
   ["🐺 Hero","Victories give experience and levels, and with them health, strength, defense and endurance. A lost battle costs health, never items or levels."],
   ["📗 Two kinds of experience",`They are different things. Plain “Experience” raises the level of the hero. It comes from hunting victories and quests. “Hunter XP” does not raise the level, it raises your hunter rank, ${RANK.most} ranks in all. It comes from forest hunts, more for a dangerous beast, and a little even after a defeat. The first rank needs ${RANK.first}, the second ${RANK.second}. The rank helps you read tracks and hit the beast, and it opens dangerous hunts: the third needs hero level ${third[0]} and rank ${third[1]}, the fourth ${fourth[0]} and ${fourth[1]}, the fifth ${fifth[0]} and ${fifth[1]}. Commanders have experience of their own and earn it on expeditions.`],
   ["🏠 Lair",`The level of the lair opens the other buildings. Find gold, wood and materials on hunts, raids and the map. Finishing the palisade automatically earns ${WALL_PRIZE} crystals. If yours is already built, you get them at login. Upgrades give no extra crystals.`],
   ["⚔️ Warriors",`At least ${MIN_MARCH} warriors go on a march. The wounded heal and return. Spare ones can be dismissed: Barracks, the Warriors tab. They leave for good and nothing is paid back.`],
   ["🐾 Squads","Warriors can be divided: the sliders on the map choose how many go, the others stay at home. Squads for loot, a raid on a neighbour, the boss, the palace, help for a clanmate and a raid from the barracks can be out at once, one of each kind. The raid from the barracks takes everybody at home, so send it last. Cancel it in the barracks before the timer ends to bring everyone home immediately without loot or XP. Of your warriors only those at home defend the lair."],
   ["🗺 Map",`You can live only in the green zone. The closer to the middle, the richer the places and the stronger the squad they need. One day on the map brings up to ${DAILY.gold} gold, ${DAILY.wood} wood and ${DAILY.items} materials.`],
   ["🔥 Raids",`Choose an unshielded enemy lair on the map. Both lairs must be at least level ${STRIKE.den}. You cannot raid clanmates or lairs more than ${STRIKE.gap} levels below yours. Optional scouting costs ${STRIKE.spy} gold. Select at least ${MIN_MARCH} warriors and spend ${STRIKE.energy} energy to raid. Your shield drops.`],
   ["💰 Raid rewards",`After a win, wait for the squad to return and tap “Collect the loot”. A defeat earns nothing. The storehouse protects a quarter of its capacity in each resource. You can take up to ${RAID_PERCENT}% of each remaining amount, rounded down. The squad splits the load evenly and fills spare space with the other resource. Trapped warriors carry nothing.`],
   ["📦 Loot example",`The target has ${ex.gold} gold and ${ex.wood} wood. A storehouse with ${ex.capacity} capacity protects ${ex.safe} of each. Up to ${ex.maxGold} gold and ${ex.maxWood} wood are available. With room for ${ex.load}, your squad brings back ${ex.take} gold and ${ex.take} wood.`],
   ["🛡 Hero shield","Select a shield in your backpack and tap Equip. Its bonuses apply to your hero. It does not protect your lair from raids."],
   ["🛡 Lair shield",`When an enemy squad reaches your lair, your lair gains ${hours(STRIKE.shield)} hours of protection from new raids. A dome appears over the lair after the battle. Check the map for time remaining. Starting your own raid removes the shield immediately.`],
   ["🎯 Raid chance",`The chance depends on the attack of the squad and the defense of the target: from ${least}% to ${most}%, then luck decides. Warriors at home, the level of the lair, the palisade and squads of clanmates give defense. Send Fangs, they attack hardest. Leave Guards at home, they defend best. The strength of the hero and Fury of the pack raise the attack. Commanders take no part in raids on neighbours.`],
   ["☠️ Death of warriors",`Warriors die only in an attack you start yourself: a raid on another lair or on the palace. After a defeat ${killed(false)}% of the wounded die, after a won raid ${killed(true)}%. A squad of ${troop} loses ${toll} in a lost raid. Nobody dies defending your lair, helping clanmates, on barracks raids, on the map or at the world boss.`],
   ["🔥 Fire",`If the enemy wins, the lair burns on the map for ${hours(STRIKE.fire)} h. It only looks bad: the fire takes no resources and harms no buildings. 🌧️ Moon rain puts it out at once. Tap your lair on the map.`],
   ["⏩ Speed-ups",`🌙 Moon dust shortens building, training and healing. 📯 The Wolf horn makes a barracks raid ${hours(HORN)} h shorter, up to ${HORN_DAY} times a day. 🪶 The Raven feather brings back at once a squad already on its way home from a neighbour. Clan tasks give horns, the world boss gives feathers, and both can be found in the chest and the shop.`],
   ["📍 Move the lair",`Open Services → Move the lair → Choose a place. No backpack item is needed. Pick an open spot in the green zone. A lair takes a square of two by two cells and may stand right next to others. Check the coordinates and confirm the move.`],
   ["💎 Moving costs and limits",`Your first move is free. Later moves cost crystals. You can see the price before confirming. Wait for your squads to return from the map and any attack to end. You keep your buildings, troops and supplies. Moving prevents you from starting raids for ${CALM_HOURS} hours and grants no shield.`],
   ["🐺 Rewards for friends",`Open Pack and send a friend your link. When their wolf reaches lv. ${near}, you get ${REWARDS[near].gold} gold and ${REWARDS[near].wood} wood, and at lv. ${far} another ${REWARDS[far].gold} gold and ${REWARDS[far].materials.ore} iron ore. Up to ${LIMIT.day} rewards a day and ${LIMIT.total} in total. Collect them with the Take button.`],
   ["🐾 Friends of friends",`Your friend invited a friend, who invited another? Each of those two brings you ${CIRCLE.gold} gold when their wolf reaches lv. ${CIRCLE.level}. The chain ends there. Up to ${CIRCLE.day} such rewards a day and ${CIRCLE.total} in total.`],
   ["👹 World boss",`Wakes every ${hours(BOSS.period)} hours for ${hours(BOSS.awake)} hours. Everybody fights it together, with ${BOSS.tries} marches each. All who dealt damage get a reward.`]],
  pack:"👥 All about clans",packs:[
   ["👥 Clan",`You need a lair to join one, and a lair of level ${CLAN.den} to found your own. Clanmates share a treasury and defend each other. The leader and the officers invite: tap the lair of a player on the world map. The invitation shows who calls you and who the leader is.`],
   ["👑 Who can do what","A clan has one leader, who can do everything: appoint and dismiss officers, remove anyone, raise the clan level with the treasury, change the clan link and hand the clan over. There may be any number of officers. They invite and accept wolves and can remove members only. A member gives to the treasury, defends clanmates and marches on the palace. Newcomers always join as members."],
   ["🔁 Handing the clan over","The leader picks a clanmate at the bottom of the clan window and confirms. That wolf becomes the leader, the former leader an officer, and nothing changes for the others. The treasury and the clan level stay. The new leader can hand the clan back at any time, free of charge. Nobody can take the lead back without their consent, so choose someone you trust."],
   ["🏦 Treasury and clan level",`Give gold and wood to the treasury in the clan window. The leader spends the treasury on the level of the clan, ${CLAN_LEVELS.length} levels in all. Every level helps all clanmates at once: more places, faster construction, more wood from the sawmill. The second level means ${second.size} places, construction faster by ${second.build}% and ${second.saw}% more wood. The highest means ${top.size} places, ${top.build}% and ${top.saw}%. Whoever gives ${GIVE.sum} gold or wood in a day gets moon dust for ${thanks} minutes, once a day. Gifts cannot be taken back. Leave the clan and its help is gone.`],
   ["🎁 A move from the clan","If your free move of the lair is spent, the clan gives you one more. Join a clan, open its window and press “Take”. Every player gets the gift once, even after changing clans."],
   ["🏘 Lairs side by side",`Clanmates can place their lairs wall to wall. Help then arrives sooner: ${step} seconds a cell and another ${muster} minutes to gather. Up to ${GUARD.most} squads can help one lair at a time. Standing together does not stop raids by itself: the shield, warriors at home and help do.`],
   ["🏰 Palace",`Only a clan can take it, with lairs of level ${FORT.den}. It is yours while at least one squad stands inside. For the first capture everyone gets ${FORT_PRIZE.crystals} crystals, ${FORT_PRIZE.gold} gold and ${FORT_PRIZE.wood} wood.`],
   ["⚔️ Taking the palace",`Everyone sends one squad of at least ${MIN_MARCH} warriors for ${FORT.energy} energy. An empty palace is held by guards with a defense of ${FORT.guards}, and every squad that loses weakens them by ${worn}%. One squad with an attack of ${might} takes the palace with a chance of ${siege(might,1)}%, ${few} such squads in a row ${siege(might,few)}%, ${many} squads ${siege(might,many)}%. If another clan is inside, all its squads have to be beaten one by one: every win costs a squad ${spent}% of its attack. Send Fangs and let the strongest squad arrive last. For ${hours(FORT.truce)} h after the capture nobody may attack: bring Guards inside in that time.`],
   ["⏳ One squad or several","Even one squad can take the palace if it beats the guards: the palace then belongs to the whole clan. Several squads fight in the order they arrive and need not come at the same moment: the guards stay weakened until the palace falls. If the first squad wins, the others walk in without a fight. If another clan takes the palace first, the late ones go home."]],
  steps:[["Go hunting","In the camp, tap the eyes of the beasts in the wood behind the wolf. Pick a beast: victories give experience, gold and sometimes gear."],
   ["Wear your first item","In the camp, tap the backpack, open an item and equip it. Gear adds strength, defense and endurance."],
   ["Found your lair","In the camp, tap the field behind the fire. It is free, and the sawmill brings wood by itself."],
   ["Build the barracks","Upgrade the den to level 2, then tap the barracks site in the picture."],
   ["Hire 3 warriors","Tap the barracks and open Warriors. Three are enough for a first raid."]],
  recoveryTitle:"Health and energy recovery",recovery:[
   ["❤️ Hero health",`Recover 1 health per minute, even offline or after defeat. At 40 out of 100, you need an hour to heal fully.`],
   ["🏠 Rest in your lair",`Finish your hunt and tap Rest in the lair. Once every 6 hours you can restore 25% of maximum health at lair level 1, rising to 60% at level 10. Each rest also restores 20 energy.`],
   ["⚡ Energy",`Recover 1 energy every 3 minutes, even offline. Without bonuses, ${STRIKE.energy} energy for a raid takes an hour and 100 takes 5 hours. The timer below the bar shows time until full.`],
   ["🔥 Faster recovery",`Each lair level after the first adds 2% to energy recovery speed. Choose Moon flame at the campfire for another 20% for ${hours(BLESS.ms)} hours. At level 10 the combined bonus is 38%.`],
   ["🍲 Campfire meals",`Cook up to ${KITCHEN.day} dishes a day. Collect the dish and eat it in the backpack or at the fire. Hunter’s roast restores ${DISHES.roast.energy} energy, forest stew ${DISHES.stew.energy} and baked meat ${DISHES.baked.energy}.`],
   ["🧪 Potions",`Buy potions at the shop and tap your wolf outside battle. A potion restores half your maximum health or energy. Any excess is lost. No more than ${SIPS} energy potions work in a day.`],
   ["🩹 Wounded warriors",`Warriors heal automatically, usually in 3 hours. Open the Infirmary in the Hall to see when each group returns. Grey speeds up healing for warriors wounded on barracks raids she leads.`]],
  tips:[
   `🎁 The Pack chest opens every ${hours(CHEST.ms)} h, up to ${CHEST.day} times a day. The fourth is the richest. Chests do not pile up: the next one starts counting only after you open the last. Tap the notched log in the camp.`,
   "📅 The check-in reward waits there too: gold, and with a lair also the gift of the day. It grows until day 7, which brings crystals, essence and 8 hours of dust. Miss a day and the streak starts over."]}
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
 add(body,"h3",t.recoveryTitle,"guide-head");
 for(const [name,rule] of t.recovery)add(add(body,"p","","guide-tip"),"b",name).after(" "+rule);
 for(const tip of t.tips)add(body,"p",tip,"guide-tip");
 add(body,"h3",t.law,"guide-head");
 for(const [name,rule] of t.laws)add(add(body,"p","","guide-tip"),"b",name).after(" "+rule);
 // Everything a clan needs stands together, at the very end of the page.
 add(body,"h3",t.pack,"guide-head");
 for(const [name,rule] of t.packs)add(add(body,"p","","guide-tip"),"b",name).after(" "+rule);
}
