import {foldCard} from "./fold.mjs";
import {duration,words as lairWords} from "./lair-view.mjs";
import {materialDescription} from "./materials.mjs";
import {HASTE_SIGN,HORNS,stockedSizes,hasteKind,hasteMs,HORN_DAY,hornOrder,dustText} from "./dust-world.mjs";
import {openDialog,openSpeed,serviceWords} from "./services.mjs";
import {names as bossNames} from "./boss-names.mjs";
import {COUNTER} from "./map-world.mjs";
// The barracks, the squad and its raids, exactly as the server reported them.
const words={
 ru:{disband:"Расформировать",forever:"Эти воины уйдут навсегда. Золото и ресурсы за них не вернутся.",parted:"Воины ушли из отряда",keep:"Продолжить вылазку",cancel:"Отменить вылазку",confirm:"Вернуть отряд без добычи и опыта?",recalled:"Отряд вернулся без потерь.",tabs:{raids:"Вылазки",hire:"Воины",leaders:"Командиры"},who:"Кто поведёт отряд",alone:"Без командира",
  leaders:{wind:["🌬","Ветер","Разведчик. Молодой и дерзкий.","Вылазка быстрее на N%"],granite:["🗿","Гранит","Защитник. Молчаливый и надёжный.","Защита +N%, раненых меньше на N%"],snarl:["🩸","Рык","Боец. Вспыльчивый, бьёт первым.","Атака отряда +N%"],sage:["🌿","Седая","Знахарка. Старая и мудрая.","Раненые встают через N"]},
  recruit:"Позвать в отряд",joined:"теперь в твоём отряде.",needBarracks:"Нужны казармы ур.",needBoss:"Победи босса",xp:"Опыт",level:"Ур.",best:"на 5 уровне",top:"Максимальный уровень",leads:"ведёт",onRoad:"В пути",promoted:"новый уровень",grow:"Командиры получают опыт за вылазки: час пути даёт 1, при неудаче вдвое меньше.",
  title:"Казармы и отряд",intro:"Построй казармы, чтобы нанимать воинов. Они ходят в вылазки за деревом и добычей, пока ты охотишься.",
  units:{scout:["🐾","Следопыт"],guard:["🛡","Страж"],fang:["⚔️","Клык"],raider:["🏹","Рейдер"]},range:["Волчьи рейдеры","Эффективны против Воинов Клыка","Рейдеры против Клыков"],raids:{grove:["🌲","Ближний лес"],pass:["⛰","Горный перевал"],ruins:["🏚","Старые руины"]},
  attack:"Атака",defense:"Защита",carry:"Добыча",places:"Мест занято",hero:"Герой усиливает отряд",room:"мест",ready:"готовы",hurt:"ранены",
  train:"Нанять",opens:"Нужны казармы ур.",noRoom:"Нет свободных мест",training:"Идёт обучение",left:"осталось",done:"Готово! Обнови игру",
  squad:"Отряд в логове",power:"Сила отряда",raid:"Вылазка",chance:"Шанс успеха",loot:"При победе",send:"Отправить всех",need:"Нужно воинов",
  onMap:"На карте мира",crew:["Дома","В походе","Ранены","Учатся"],there:"туда",homeward:"домой",arrived:"вернулся",horn:"Путь отряда сокращён.",feather:"Лечение раненых ускорено.",spent:"На сегодня хватит",rain:"Дождь потушил логово.",stays:"на месте",boss:"Мировой босс",palace:"Дворец",back:"Отряд вернулся! Забрать добычу",road:"Отряд в пути",heal:"Первые раненые вернутся через",hint:"В вылазках воины не погибают: раненые выздоравливают за 3 часа. При неудаче добыча вчетверо меньше.",
  trained:"Обучение началось. Можно выйти из игры, оно продолжится.",sent:"Отряд вышел в путь.",won:"Победа! Отряд вернулся с добычей.",lost:"Отряд отступил.",wounded:"Ранено",dead:"Погибло",gold:"Золото",wood:"Дерево",built:"Стройка началась. Можно выйти из игры, она продолжится."},
 uk:{disband:"Розформувати",forever:"Ці воїни підуть назавжди. Золото й ресурси за них не повернуться.",parted:"Воїни пішли із загону",keep:"Продовжити вилазку",cancel:"Скасувати вилазку",confirm:"Повернути загін без здобичі й досвіду?",recalled:"Загін повернувся без втрат.",tabs:{raids:"Вилазки",hire:"Воїни",leaders:"Командири"},who:"Хто поведе загін",alone:"Без командира",
  leaders:{wind:["🌬","Вітер","Розвідник. Молодий і зухвалий.","Вилазка швидша на N%"],granite:["🗿","Граніт","Захисник. Мовчазний і надійний.","Захист +N%, поранених менше на N%"],snarl:["🩸","Рик","Боєць. Запальний, б’є першим.","Атака загону +N%"],sage:["🌿","Сива","Знахарка. Стара й мудра.","Поранені встають через N"]},
  recruit:"Покликати в загін",joined:"тепер у твоєму загоні.",needBarracks:"Потрібні казарми рів.",needBoss:"Переможи боса",xp:"Досвід",level:"Рів.",best:"на 5 рівні",top:"Максимальний рівень",leads:"веде",onRoad:"У дорозі",promoted:"новий рівень",grow:"Командири отримують досвід за вилазки: година шляху дає 1, за невдачі вдвічі менше.",
  title:"Казарми й загін",intro:"Збудуй казарми, щоб наймати воїнів. Вони ходять у вилазки по деревину та здобич, поки ти полюєш.",
  units:{scout:["🐾","Слідопит"],guard:["🛡","Вартовий"],fang:["⚔️","Ікло"],raider:["🏹","Рейдер"]},range:["Вовчі рейдери","Ефективні проти Воїнів Ікла","Рейдери проти Іклів"],raids:{grove:["🌲","Ближній ліс"],pass:["⛰","Гірський перевал"],ruins:["🏚","Старі руїни"]},
  attack:"Атака",defense:"Захист",carry:"Здобич",places:"Місць зайнято",hero:"Герой підсилює загін",room:"місць",ready:"готові",hurt:"поранені",
  train:"Найняти",opens:"Потрібні казарми рів.",noRoom:"Немає вільних місць",training:"Триває навчання",left:"залишилось",done:"Готово! Онови гру",
  squad:"Загін у лігві",power:"Сила загону",raid:"Вилазка",chance:"Шанс успіху",loot:"За перемоги",send:"Відправити всіх",need:"Потрібно воїнів",
  onMap:"На мапі світу",crew:["Вдома","У поході","Поранені","Навчаються"],there:"туди",homeward:"додому",arrived:"повернувся",horn:"Шлях загону скорочено.",feather:"Лікування поранених прискорено.",spent:"На сьогодні досить",rain:"Дощ загасив лігво.",stays:"на місці",boss:"Світовий бос",palace:"Палац",back:"Загін повернувся! Забрати здобич",road:"Загін у дорозі",heal:"Перші поранені повернуться через",hint:"У вилазках воїни не гинуть: поранені одужують за 3 години. За невдачі здобич учетверо менша.",
  trained:"Навчання почалося. Можна вийти з гри, воно триватиме.",sent:"Загін вирушив у дорогу.",won:"Перемога! Загін повернувся зі здобиччю.",lost:"Загін відступив.",wounded:"Поранено",dead:"Загинуло",gold:"Золото",wood:"Деревина",built:"Будівництво почалося. Можна вийти з гри, воно триватиме."},
 en:{disband:"Dismiss",forever:"These warriors leave for good. Their gold and resources do not come back.",parted:"Warriors dismissed",keep:"Continue raid",cancel:"Cancel raid",confirm:"Recall without loot or XP?",recalled:"Squad returned without losses.",tabs:{raids:"Raids",hire:"Warriors",leaders:"Commanders"},who:"Who leads the squad",alone:"No commander",
  leaders:{wind:["🌬","Wind","Scout. Young and bold.","Raids are N% faster"],granite:["🗿","Granite","Defender. Silent and steady.","Defense +N%, N% fewer wounded"],snarl:["🩸","Snarl","Fighter. Hot-tempered, strikes first.","Squad attack +N%"],sage:["🌿","Grey","Healer. Old and wise.","The wounded recover in N"]},
  recruit:"Invite to the squad",joined:"has joined your squad.",needBarracks:"Requires barracks Lv.",needBoss:"Defeat the boss",xp:"Experience",level:"Lv.",best:"at level 5",top:"Maximum level",leads:"leads",onRoad:"On the road",promoted:"new level",grow:"Commanders gain experience from raids: 1 per hour of the route, half for a defeat.",
  title:"Barracks and squad",intro:"Build the barracks to hire warriors. They raid for wood and loot while you hunt.",
  units:{scout:["🐾","Pathfinder"],guard:["🛡","Guard"],fang:["⚔️","Fang"],raider:["🏹","Raider"]},range:["Wolf Raiders","Effective against Fang Warriors","Raiders against Fangs"],raids:{grove:["🌲","Near forest"],pass:["⛰","Mountain pass"],ruins:["🏚","Old ruins"]},
  attack:"Attack",defense:"Defense",carry:"Loot",places:"Places taken",hero:"Your hero strengthens the squad",room:"places",ready:"ready",hurt:"wounded",
  train:"Hire",opens:"Requires barracks Lv.",noRoom:"No free places",training:"In training",left:"left",done:"Done! Refresh the game",
  squad:"Squad at home",power:"Squad power",raid:"Raid",chance:"Chance of success",loot:"On victory",send:"Send everyone",need:"Warriors needed",
  onMap:"On the world map",crew:["At home","Away","Wounded","In training"],there:"on the way there",homeward:"on the way home",arrived:"is back",horn:"Squad travel time reduced.",feather:"Healing sped up.",spent:"Enough for today",rain:"The rain has put out the fire.",stays:"in place",boss:"World boss",palace:"Palace",back:"The squad is back! Collect the loot",road:"The squad is away",heal:"First wounded return in",hint:"Warriors never die on these raids: the wounded recover in 3 hours. A defeat brings a quarter of the loot.",
  trained:"Training has begun. It continues even if you close the game.",sent:"The squad has set out.",won:"Victory! The squad returned with loot.",lost:"The squad retreated.",wounded:"Wounded",dead:"Dead",gold:"Gold",wood:"Wood",built:"Building has begun. It continues even if you close the game."},
 ar:{disband:"تسريح",forever:"سيرحل هؤلاء المحاربون إلى الأبد. لن يعود الذهب ولا الموارد التي أُنفقت عليهم.",parted:"رحل المحاربون",keep:"متابعة الحملة",cancel:"إلغاء الحملة",confirm:"إعادة الفرقة بلا غنائم وبلا خبرة؟",recalled:"عادت الفرقة إلى البيت بلا خسائر.",tabs:{raids:"الحملات",hire:"المحاربون",leaders:"القادة"},who:"من يقود الفرقة",alone:"بلا قائد",
  leaders:{wind:["🌬","السريع","كشّاف. شاب وجريء.","الحملات أسرع بنسبة N%"],granite:["🗿","الصخرة","حارس. صامت وموثوق.","الدفاع +N%، والجرحى أقل بنسبة N%"],snarl:["🩸","الزئير","مقاتل. حاد الطبع ويضرب أولًا دائمًا.","هجوم الفرقة +N%"],sage:["🌿","الشيباء","مداوية. كبيرة في السن وحكيمة.","يتعافى الجرحى خلال N"]},
  recruit:"ضم إلى الفرقة",joined:"انضم إلى فرقتك.",needBarracks:"مستوى الثكنة المطلوب",needBoss:"اهزم الزعيم أولًا",xp:"الخبرة",level:"المستوى",best:"عند المستوى 5",top:"أعلى مستوى",leads:"يقود الفرقة",onRoad:"في الطريق",promoted:"وصل إلى المستوى",grow:"يكسب القادة الخبرة في الحملات: نقطة عن كل ساعة طريق، ونصفها عند الفشل.",
  title:"الثكنة والفرقة",intro:"ابنِ الثكنة لتجنيد المحاربين. يخرجون في حملات لجلب الخشب والغنائم وأنت في الصيد.",
  units:{scout:["🐾","مستكشف"],guard:["🛡","حارس"],fang:["⚔️","ناب"],raider:["🏹","مُغير"]},range:["ذئاب الغارة","فعّالون ضد محاربي الناب","المُغيرون ضد الأنياب"],raids:{grove:["🌲","الغابة القريبة"],pass:["⛰","الممر الجبلي"],ruins:["🏚","الأطلال القديمة"]},
  attack:"الهجوم",defense:"الدفاع",carry:"الغنائم",places:"الأماكن المشغولة",hero:"البطل يزيد قوة الفرقة",room:"أماكن",ready:"جاهزون",hurt:"جرحى",
  train:"تجنيد",opens:"مستوى الثكنة المطلوب",noRoom:"لا توجد أماكن شاغرة",training:"قيد التدريب",left:"باقٍ",done:"جاهز! حدّث اللعبة",
  squad:"الفرقة في البيت",power:"قوة الفرقة",raid:"حملة",chance:"فرصة النجاح",loot:"عند الفوز",send:"إرسال الجميع",need:"المحاربون المطلوبون",
  onMap:"على خريطة العالم",crew:["في البيت","في الخارج","الجرحى","قيد التدريب"],there:"في الطريق إلى",homeward:"في طريق العودة",arrived:"عادت",horn:"تم تقصير رحلة الفرقة.",feather:"تسارع علاج الجرحى.",spent:"هذا يكفي لليوم",rain:"أطفأ المطر النار.",stays:"في المكان",boss:"زعيم العالم",palace:"القصر",back:"عادت الفرقة! خذ الغنائم",road:"الفرقة في الطريق",heal:"سيتعافى أول الجرحى خلال",hint:"لا يموت المحاربون في الحملات: يتعافى الجرحى خلال 3 ساعات. الفشل يجلب ربع الغنائم فقط.",
  trained:"بدأ التدريب. يستمر واللعبة مغلقة.",sent:"خرجت الفرقة.",won:"نصر! عادت الفرقة بالغنائم.",lost:"تراجعت الفرقة.",wounded:"الجرحى",dead:"القتلى",gold:"ذهب",wood:"خشب",built:"بدأ البناء. يستمر واللعبة مغلقة."},
 zh:{disband:"遣散",forever:"这些战士会永远离开，花在他们身上的金币和资源不会退回。",parted:"战士已离队",keep:"继续远征",cancel:"取消远征",confirm:"不带战利品和经验召回小队？",recalled:"小队无损返回。",tabs:{raids:"远征",hire:"战士",leaders:"指挥官"},who:"由谁带队",alone:"不带指挥官",
  leaders:{wind:["🌬","疾风","侦察手。年轻又大胆。","远征速度加快N%"],granite:["🗿","磐石","守护者。沉默而可靠。","防御+N%，伤员减少N%"],snarl:["🩸","咆哮","斗士。脾气火爆，总是先出手。","小队攻击+N%"],sage:["🌿","苍鬃","女医者。年长而睿智。","伤员恢复需要N"]},
  recruit:"招入小队",joined:"加入了你的小队。",needBarracks:"需要兵营等级",needBoss:"先击败首领",xp:"经验",level:"等级",best:"5级时",top:"已满级",leads:"正在带队",onRoad:"在路上",promoted:"升到等级",grow:"指挥官靠远征获得经验：每小时路程1点，失败减半。",
  title:"兵营与小队",intro:"建造兵营来招募战士。你打猎时，他们去远征带回木材和战利品。",
  units:{scout:["🐾","斥候"],guard:["🛡","守卫"],fang:["⚔️","獠牙"],raider:["🏹","掠袭者"]},range:["狼族掠袭者","克制獠牙战士","掠袭者对獠牙"],raids:{grove:["🌲","近处森林"],pass:["⛰","山口"],ruins:["🏚","古老废墟"]},
  attack:"攻击",defense:"防御",carry:"战利品",places:"已占名额",hero:"英雄为小队增强",room:"个名额",ready:"可出战",hurt:"受伤",
  train:"招募",opens:"需要兵营等级",noRoom:"没有空名额",training:"训练中",left:"还剩",done:"完成！请刷新游戏",
  squad:"家中的小队",power:"小队战力",raid:"远征",chance:"成功率",loot:"胜利可得",send:"全员出发",need:"需要战士",
  onMap:"在世界地图上",crew:["在家","在外","伤员","训练中"],there:"前往中",homeward:"返回中",arrived:"已返回",horn:"行军时间已缩短。",feather:"治疗已加速。",spent:"今天已经够了",rain:"雨水浇灭了火焰。",stays:"在原地",boss:"世界首领",palace:"宫殿",back:"小队回来了！领取战利品",road:"小队在路上",heal:"首批伤员恢复还需",hint:"远征中战士不会死亡：伤员3小时后恢复。失败只带回四分之一的战利品。",
  trained:"训练已开始。关掉游戏也会继续。",sent:"小队出发了。",won:"胜利！小队带着战利品回来了。",lost:"小队撤退了。",wounded:"伤员",dead:"阵亡",gold:"金币",wood:"木材",built:"建造已开始。关掉游戏也会继续。"},
 fr:{disband:"Renvoyer",forever:"Ces guerriers partent pour toujours. L’or et les ressources dépensés pour eux ne reviennent pas.",parted:"Guerriers renvoyés",keep:"Continuer l’expédition",cancel:"Annuler l’expédition",confirm:"Rappeler la troupe sans butin ni expérience ?",recalled:"La troupe est revenue sans pertes.",tabs:{raids:"Expéditions",hire:"Guerriers",leaders:"Commandants"},who:"Qui mène la troupe",alone:"Sans commandant",
  leaders:{wind:["🌬","Vent","Éclaireur. Jeune et audacieux.","Expédition plus rapide de N%"],granite:["🗿","Granit","Défenseur. Silencieux et solide.","Défense +N%, N% de blessés en moins"],snarl:["🩸","Rugissant","Combattant. Sanguin, il frappe le premier.","Attaque de la troupe +N%"],sage:["🌿","Grise","Guérisseuse. Vieille et sage.","Les blessés se remettent en N"]},
  recruit:"Appeler dans la troupe",joined:"rejoint ta troupe.",needBarracks:"Il faut une caserne de niv.",needBoss:"Bats le boss",xp:"Expérience",level:"Niv.",best:"au niveau 5",top:"Niveau maximum",leads:"mène la troupe",onRoad:"En route",promoted:"nouveau niveau",grow:"Les commandants gagnent de l’expérience en expédition : 1 par heure de route, la moitié en cas de défaite.",
  title:"Caserne et troupe",intro:"Construis la caserne pour recruter des guerriers. Ils partent chercher du bois et du butin pendant que tu chasses.",
  units:{scout:["🐾","Pisteur"],guard:["🛡","Garde"],fang:["⚔️","Croc"],raider:["🏹","Pillard"]},range:["Loups pillards","Efficaces contre les guerriers Crocs","Pillards contre Crocs"],raids:{grove:["🌲","Forêt voisine"],pass:["⛰","Col de montagne"],ruins:["🏚","Vieilles ruines"]},
  attack:"Attaque",defense:"Défense",carry:"Butin",places:"Places occupées",hero:"Ton héros renforce la troupe",room:"places",ready:"prêts",hurt:"blessés",
  train:"Recruter",opens:"Il faut une caserne de niv.",noRoom:"Aucune place libre",training:"En formation",left:"reste",done:"C’est prêt ! Actualise le jeu",
  squad:"Troupe au repaire",power:"Force de la troupe",raid:"Expédition",chance:"Chance de réussite",loot:"En cas de victoire",send:"Envoyer tout le monde",need:"Guerriers nécessaires",
  onMap:"Sur la carte du monde",crew:["Au repaire","En marche","Blessés","En formation"],there:"à l’aller",homeward:"au retour",arrived:"est de retour",horn:"Trajet de la troupe raccourci.",feather:"Soins accélérés.",spent:"C’est assez pour aujourd’hui",rain:"La pluie a éteint l’incendie.",stays:"sur place",boss:"Boss mondial",palace:"Palais",back:"La troupe est de retour ! Prendre le butin",road:"La troupe est en route",heal:"Premiers blessés remis dans",hint:"Les guerriers ne meurent jamais en expédition : les blessés se remettent en 3 heures. Une défaite rapporte un quart du butin.",
  trained:"La formation a commencé. Elle continue même si tu fermes le jeu.",sent:"La troupe s’est mise en route.",won:"Victoire ! La troupe est revenue avec du butin.",lost:"La troupe a battu en retraite.",wounded:"Blessés",dead:"Morts",gold:"Or",wood:"Bois",built:"La construction a commencé. Elle continue même si tu fermes le jeu."}
};
const bosses=["forest_guardian","blood_fang","cursed_werewolf","ancient_alpha","dark_lord"];
const wordsFor=language=>words[language]??words.ru;
// The raiders on their own card at the archery range: the name, whom they are good against, and the line of a battle report.
export const rangeNames=language=>wordsFor(language).range;
export const armyNames=language=>{const {leaders,raids}=wordsFor(language);return {leaders,raids};};
// What the last barracks command brought, or an empty string.
export function armyMessage(r,language){
 const w=wordsFor(language),command=r?.command??"";
 if(r?.haste)return HASTE_SIGN[hasteKind(r.haste)]+" "+w[hasteKind(r.haste)];
 if(command.startsWith("recall:"))return w.recalled;
 if(r?.disbanded)return w.parted+": "+r.disbanded+".";
 if(command.startsWith("recruit:")){const [icon,name]=w.leaders[command.slice(8)];return icon+" "+name+" "+w.joined;}
 const lead=r?.lead?" · "+w.leaders[r.lead][1]+": "+w.xp+" +"+r.xp+(r.promoted?", "+w.promoted+" "+r.level+"!":""):"";
 return command.startsWith("build:barracks")?w.built:command.startsWith("train")?w.trained:command.startsWith("raid")||command.startsWith("march")||command.startsWith("strike")||command.startsWith("hunt:")?w.sent:
  ["return","collect","regroup"].includes(command)?(r.won?w.won:w.lost)+" "+lootText(r.loot,language,command!=="return")+(r.dust?" · "+dustText(r.dust,lairWords[language]??lairWords.ru):"")+(r.wounded?" · "+w.wounded+": "+r.wounded:"")+(r.dead?" · ☠️ "+w.dead+": "+r.dead:"")+lead:"";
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
  wind:["Короткая дорога","«Кто до моста первый, речка?»\nИ стрелой по бору.\nА уж лёд колотит в сваи,\nА вода по склону.\n\n«Дети, в гору!» До рассвета\nВторила дубрава.\nВыиграл наш Ветер гривну —\nТри дня ни слова."],
  granite:["Зарубки","Гнётся балка, гнётся тёмная,\nИ Гранит под нею.\nКто пройдёт — черкнёт по щиту\nСаблею своею.\n\n«Долго ль, братец, простоял ты?»\nОн к огню поближе\nЩит придвинул… Меж зарубок\nИ игле нет места."],
  snarl:["Первый удар","«Режь постромки!» Мать с телеги\nОкликает сына:\n«Чем кормить детишек будем?»\nРык рубанул с маху.\n\nУнесло рекою мясо,\nДети на пригорке.\nВсю-то зиму след у Рыка\nСвеж у каждой норки."],
  sage:["Синяя нить","У шатра Седая села,\nПлащ свой распорола,\nСиним шёлком шьёт повязки\nИз холста простого.\n\nА весною под горою\nЗасинело море.\nТо не море — ленты носят\nТе, кто встать не мог."],
  scout:["Три ветки","Три веточки на перепутье,\nТри за поворотом.\nТрое серых выводили\nМалых из болота.\n\nСхлынула вода, тропинки\nЗатянуло тиной.\nА на сумке Следопыта —\nТри ветки калины."],
  guard:["Последняя пара","«Все прошли?» — «Все, братец, все».\n«Кто ж там держит балку?»\nДвое кинулись на мост\nВ предрассветной мгле.\n\nТот подставил спину, этот\nВытащил Гранита.\nС той поры идут на смену\nСтражи по двое."],
  fang:["Зубья пилы","Шесть Клыков в лесу сосновом…\nДа какие ж Клыки!\nШесть голодных, вот и всё тут,\nДа в руках пила.\n\nДо зари пилили сосны,\nА пила сломалась.\nВзяли по зубцу на память —\nТак Клыки прозвались."]
 },
 uk:{
  wind:["Коротка дорога","«Хто до мосту перший, річко?»\nТа й майнув стрілою.\nА вже крига в палі стука,\nЙде вода горою.\n\n«В гору, діти!» Аж до ранку\nГомоніла діброва.\nВиграв Вітер срібну гривню —\nТри дні ані слова."],
  granite:["Зарубки","Гнеться балка, гнеться темна,\nЩе й Граніт під нею.\nХто пройде — черкне по щиту\nШаблею своєю.\n\n«Чи то довго, брате милий?»\nВін щита до жару\nПовернув… А на тім щиті\nІ голці ніде впасти."],
  snarl:["Перший удар","«Ріж посторонки!» А мати\nЗ воза промовляє:\n«Що ж ми взимку їсти будем?»\nРик уже рубає.\n\nВіз за водою. А діти\nТуляться до діда.\nЦілу зиму сніг не вкрив\nРикового сліду."],
  sage:["Синя нитка","Сіла Сива край намету,\nПлащ свій розпорола,\nСинім шовком полотно те\nНа перев’язь шила.\n\nА весною попід гаєм\nСиніло, як море.\nТо їй стрічечки несли ті,\nЩо лежали хворі."],
  scout:["Три гілки","Три гіллячки на розпутті,\nТри й за поворотом.\nТроє сірих виводили\nМалих із болота.\n\nДавно вода позбігала,\nЗаросли стежини.\nНа торбині в Слідопита —\nТри гілки калини."],
  guard:["Остання пара","«Всі перейшли?» — «Усі, брате».\n«А хто ж держить балку?»\nДвоє кинулись до мосту\nВ сивому світанку.\n\nТой підпер, а той Граніта\nВитяг за свитину.\nЗ того часу Вартові йдуть\nПарою на зміну."],
  fang:["Зубці пилки","Шестеро Іклів у бору —\nТа які ще Ікла!\nШість голодних, та й по всьому,\nА дорога зникла.\n\nДо зорі пиляли сосни,\nАж пилка зломилась.\nПо зубцю взяли на згадку —\nТак Ікла родились."]
 },
 en:{
  wind:["The shortcut","“Race me to the bridge, old river!”\nOff he flew like an arrow.\nIce was pounding at the piles,\nWater filled the hollow.\n\n“Up the hill, pups!” All night long\nThe oak wood took his cry.\nWind won a silver coin that night\nAnd spoke no word for three days more."],
  granite:["Notches","Low the dark beam bent and lower,\nGranite bent beneath.\nEach who crossed drew out a blade\nAnd nicked his shield in passing.\n\n“How long, brother, did you stand?”\nHe turned it to the flame.\nBetween the notches on that shield\nNo needle point could fit."],
  snarl:["First strike","“Cut the traces!” From the cart\nHis mother called his name.\n“What shall we eat when winter comes?”\nDown his hatchet came.\n\nDownstream went the winter meat,\nThe pups ran safe ashore.\nAll winter long the falling snow\nFound fresh tracks at Snarl’s door."],
  sage:["Blue thread","Grey sat down beside the tent\nAnd picked her cloak apart.\nShe stitched the strips of canvas up\nWith blue thread from the hem.\n\nIn spring a sea of blue came up\nBeneath the budding trees.\nThe wounded walked to bring her ribbons,\nBlue as summer seas."],
  scout:["Three twigs","Three twigs upon the branching road,\nThree beyond the bend.\nThree grey wolves led all the young\nAcross the drowning fen.\n\nThe flood is gone, the path is lost,\nGreen moss has claimed the track.\nThree red sprigs of guelder rose\nOn every Pathfinder’s pack."],
  guard:["The last pair","“Are all across?” “All, brother, all.”\n“Who holds the timber then?”\nThrough the mist at break of day\nTwo ran back again.\n\nOne took the beam, one hauled Granite\nBy the coat he wore.\nEver since, the Guards go two by two\nTo take the watch at dawn."],
  fang:["Saw teeth","Six Fangs among the fallen pines…\nFangs? A pretty name!\nSix hungry wolves without a road\nWhen the black flood came.\n\nThey sawed till dawn. The saw broke clean.\nEach took a tooth to keep.\nAnd so the Fangs first earned their name\nWhile all the pups lay asleep."]
 },
 ar:{
  wind:["الطريق الأقصر","«من يصل الجسر أولًا يا نهر؟»\nوانطلق مثل السهم.\nالجليد يضرب ركائزه،\nوالماء يملأ الوادي.\n\n«إلى التل يا صغار!»\nظل البلوط يردد ليلًا.\nربح السريع قطعة فضة\nوصمت ثلاثة أيام."],
  granite:["العلامات","يهبط الجسر الأسود رويدًا،\nوالصخرة تحته منحنٍ.\nكل ذئب عبر استل سكينه\nوحفر على درعه علامة.\n\n«كم صمدت يا أخي؟»\nفأدار الدرع نحو النار.\nعلامة بجوار علامة،\nولا موضع لإبرة بينها."],
  snarl:["الضربة الأولى","«اقطع الحبال!» ومن العربة\nأمه تناديه باسمه.\n«وماذا نأكل في الشتاء؟»\nلكن الفأس هوت.\n\nمضى لحم الشتاء مع الماء،\nوبلغ الصغار الضفة.\nوفي ذلك الشتاء عند باب الزئير\nآثار جديدة كل صباح."],
  sage:["الخيط الأزرق","جلست الشيباء قرب الخيمة\nوفكت خيوط عباءتها.\nوبالخيط الأزرق من حاشيتها\nخاطت القماش قطعة قطعة.\n\nوفي الربيع تحت البراعم\nفاض الزهر الأزرق كالبحر.\nوجاء من شفي بشريط\nأزرق كلون الصيف."],
  scout:["ثلاثة أغصان","ثلاثة أغصان عند المفترق،\nوثلاثة بعد المنعطف.\nثلاثة ذئاب رمادية تقود الصغار\nعبر مستنقع غمره الماء.\n\nرحل الفيضان وضاع الدرب،\nوغطى الطحلب الآثار.\nوعلى حقيبة كل كشّاف\nثلاثة أغصان من التوت الأحمر."],
  guard:["آخر اثنين","«عبر الجميع؟» «الجميع يا أخي.»\n«ومن يحمل العارضة؟»\nفي ضباب الفجر عاد\nذئبان يركضان.\n\nحملها واحد، وشد الآخر\nالصخرة من ياقته.\nومنذ ذلك اليوم يقف الحراس\nاثنين اثنين عند الفجر."],
  fang:["السن المكسورة","في الصنوبر الساقط ستة أنياب...\nأنياب؟ يا له من اسم!\nستة جياع لا مفر لهم\nأمام السيل الأسود.\n\nنشروا حتى الفجر وانكسر المنشار،\nفأخذ كل واحد سنًا منه.\nهكذا وُلد اسم الأنياب\nوالصغار ما زالوا نيامًا."]
 },
 zh:{
  wind:["近路","“老河，看谁先到桥头！”\n他像箭一样飞奔。\n冰块撞着桥桩响，\n洼地灌满了大水。\n\n“小家伙们，快上山！”\n橡林整夜传着喊声。\n疾风赢得一枚银币，\n三天没说一句话。"],
  granite:["刻痕","黑黑的横梁越压越低，\n磐石在梁下弯着腰。\n过桥的狼都拔出刀，\n在他盾上刻一道。\n\n“兄弟，你撑了多久？”\n他把盾转向火光。\n刻痕挨着刻痕，\n一根针也插不进。"],
  snarl:["第一击","“砍断缰绳！”大车上\n母亲喊着他的名字。\n“冬天我们吃什么？”\n斧头还是落下了。\n\n过冬的肉随水漂走，\n小狼们平安上了岸。\n那年冬天咆哮门前，\n雪上总有新脚印。"],
  sage:["蓝线","苍鬃坐在帐篷旁，\n拆开自己的斗篷。\n用衣边的蓝线，\n把帆布一片片缝好。\n\n春天树芽下面，\n涌起一片蓝色花海。\n伤愈的狼送来丝带，\n蓝得像夏天的海。"],
  scout:["三根树枝","岔路口三根树枝，\n转弯后又是三根。\n三只灰狼领着小狼，\n走过淹没的沼泽。\n\n洪水退了，小路没了，\n青苔盖住了足迹。\n每个斥候的背包上，\n都系着三枝红荚蒾。"],
  guard:["最后一对","“都过去了吗？”“都过了，兄弟。”\n“那横梁谁来扛？”\n黎明的雾气里，\n两只狼跑了回来。\n\n一只扛梁，一只拉住\n磐石的衣领往外拖。\n从此守卫总是成双，\n一起去值清晨的岗。"],
  fang:["锯齿","倒下的松林里六颗獠牙……\n獠牙？名字真好听！\n六只饿狼无路可走，\n黑色的洪水来了。\n\n他们锯到天亮，锯子断了，\n每只狼留下一枚锯齿。\n獠牙的名号就这样来，\n那时小狼还在睡。"]
 },
 fr:{
  wind:["Le raccourci","« La course jusqu’au pont, rivière ! »\nIl fila comme une flèche.\nLa glace cognait les pilotis,\nL’eau montait dans la brèche.\n\n« Sur la colline, les petits ! »\nLe bois porta sa voix.\nVent gagna là sa pièce d’argent\nEt se tut pour trois jours."],
  granite:["Les entailles","La poutre sombre se courbait,\nGranit pliait dessous.\nChacun, passant, tirait sa lame\nEt marquait son bouclier.\n\n« As-tu tenu longtemps, mon frère ? »\nIl le tourna vers le feu :\nEntre deux marques, pas la place\nD’y poser une aiguille."],
  snarl:["Le premier coup","« Coupez les traits ! » De la charrette\nSa mère cria son nom.\n« Que mangerons-nous cet hiver ? »\nSa hache s’abattit.\n\nLa viande partit au fil de l’eau,\nLes petits touchèrent terre.\nTout l’hiver, devant chez Rugissant,\nLa neige eut des traces fraîches."],
  sage:["Le fil bleu","Grise s’assit devant la tente\nEt défit son manteau.\nElle recousit les toiles\nAvec le fil bleu de l’ourlet.\n\nAu printemps, une mer d’azur\nMonta sous les bourgeons.\nLes blessés vinrent lui offrir\nDes rubans bleus comme l’été."],
  scout:["Trois brindilles","Trois brindilles à la fourche,\nTrois après le tournant.\nTrois loups gris menaient les petits\nÀ travers le marais.\n\nLa crue est loin, le sentier perdu,\nLa mousse a tout couvert.\nTrois brins de viorne rouge ornent\nLe sac de chaque Pisteur."],
  guard:["La dernière paire","« Tous sont passés ? — Tous, mon frère.\n— Et qui tient donc la poutre ? »\nDans la brume du petit jour\nDeux loups firent demi-tour.\n\nL’un prit la poutre, l’autre Granit\nPar le col de son manteau.\nDepuis, les Gardes vont par deux\nPrendre la veille à l’aube."],
  fang:["Les dents de scie","Six Crocs parmi les pins tombés…\nDes Crocs ? Le joli nom !\nSix loups affamés, sans chemin,\nQuand vint la crue noire.\n\nIls scièrent jusqu’au matin.\nLa scie cassa net.\nChacun garda une dent : voilà\nD’où les Crocs tiennent leur nom."]
 }
};

function addStory(add,card,view,language,id){
 const [title,body]=(crossing[language]??crossing.ru)[id];
 const story=add("details",undefined,"army-story",card);
 const label=({uk:"Історія",en:"Story",ar:"القصة",zh:"故事",fr:"Histoire"})[language]??"История";
 add("summary",label+" · "+title,"",story);
 const verse=add("p",body,"",story);
 verse.style.whiteSpace="pre-line";
 story.open=view.stories?.has(id)??false;
 story.ontoggle=()=>{
  if(!story.isConnected)return;
  const stories=view.stories??=new Set();
  if(story.open)stories.add(id);
  else stories.delete(id);
 };
}

// Where every squad outside the lair is, whom it went to, how many went and when it changes.
function awayTrips(a,w){
 const rows=[["march","🗺",w.onMap,"take"],["strike","⚔️",a.strike?.name,"raid"],["boss","👹",w.boss,"boss"],["guard","🛡",a.guard?.name,"aid"]]
  .filter(([k])=>a[k]).map(([k,icon,name,key])=>({m:a[k],icon,name,key}));
 for(const m of [a.fort,...(a.more??[])])if(m)rows.push({m,icon:"🏰",name:w.palace,key:m.w?"fort"+m.w:"fort"});
 for(const [i,p] of (a.parts??[]).entries())rows.push({m:{...p,there:p.start,leave:p.start},icon:"🏰",name:w.palace,key:"part"+i});
 return rows;
}
export function awayLines(a,w,t,now){
 const trip=(m,icon,name)=>{
  const gone=m.gone??m.leave??m.there,[word,until]=now<Math.min(m.there,gone)?[w.there,m.there]:m.end===undefined||now<gone?[w.stays,m.end===undefined?0:gone]:now<m.end?[w.homeward,m.end]:[w.arrived,0];
  return icon+" "+name+" · 👥 "+m.n+" · "+word+(until?" "+duration(until-now,t):"");
 };
 return awayTrips(a,w).map(({m,icon,name})=>trip(m,icon,name));
}
// Every occupied place once: at home, away, wounded, in training.
export function crewLine(a,w){
 const sum=k=>a.units.reduce((n,u)=>n+u[k],0),home=sum("ready"),hurt=sum("hurt"),learn=a.train?.n??0;
 return ["🏠","🗺","🩹","🎓"].map((icon,i)=>[icon+" "+w.crew[i],[home,a.used-home-hurt-learn,hurt,learn][i]]).filter(([,n],i)=>i<2||n).map(([label,n])=>label+": "+n).join(" · ");
}
// How many of each kind leave, and one clear answer before they do. least: so many must stay.
export function openLeave(doc,units,{language,title,note,least=0,leave}){
 const w=wordsFor(language),t=serviceWords(language),dialog=openDialog(doc,"goods-form"),home=units.filter(u=>u.ready),all=home.reduce((n,u)=>n+u.ready,0);
 const el=(tag,text,to=dialog)=>{const n=doc.createElement(tag);if(text)n.textContent=text;to.append(n);return n;};
 let ready=false;el("h3",title);
 const rows=home.map(u=>{
  const row=el("div"),text=el("span","",row),less=el("button","−",row),slider=el("input","",row),more=el("button","+",row);row.className="unit-steps";
  // The skin paints the last button of a row as the answer.
  el("i","",row).hidden=true;
  slider.type="range";slider.min=0;slider.max=u.ready;slider.step=1;slider.value=0;slider.oninput=()=>show();slider.setAttribute("aria-label",w.units[u.id][1]);
  for(const [b,d] of [[less,-1],[more,1]]){b.type="button";b.setAttribute("aria-label",w.units[u.id][1]+" "+(d<0?"−1":"+1"));b.onclick=()=>{slider.value=Number(slider.value)+d;show();};}
  return {u,text,slider,less,more};
 }),count=id=>Number(rows.find(r=>r.u.id===id)?.slider.value??0);
 const sum=el("p");sum.className="pay-sum";const about=el("p");
 const no=el("button",t.no),yes=el("button");no.type=yes.type="button";no.autofocus=true;
 const show=()=>{
  let n=0;for(const r of rows){n+=count(r.u.id);r.text.textContent=w.units[r.u.id].join(" ")+": "+count(r.u.id)+" / "+r.u.ready;r.less.disabled=!count(r.u.id);r.more.disabled=count(r.u.id)>=r.u.ready;}
  about.textContent=note(count);sum.textContent=title+": "+n+" / "+all;yes.textContent=t.pay+" · "+n+" / "+all;yes.disabled=!n||all-n<least||!ready;
 };
 no.onclick=()=>dialog.close();
 yes.onclick=()=>{if(yes.disabled)return;yes.disabled=true;dialog.close();leave(units.map(u=>count(u.id)).join("."));};
 setTimeout(()=>{ready=true;show();},500);
 show();dialog.showModal();
}
export function hornLabel(snapshot,language,t,id="horn"){
 const h=snapshot.lair.haste,price=snapshot.lair.prices?.speed?.horn;
 const cost=h[id]?"×"+h[id]:price?price[1]+" 💎":"×0";
 return HASTE_SIGN.horn+" "+serviceWords(language).horn+" −"+duration(hasteMs(id),t)+" · "+(h.left?cost+" · "+h.left+" / "+HORN_DAY:wordsFor(language).spent);
}
// How many of a kind to hire: one, five or as many as there is gold, room and goods for.
function hiring(kit,a,u,w,card,snapshot){
 const {button,add}=kit,free=Math.max(0,a.capacity-a.used),missing=kit.price(u,card);
 const reason=a.barracks.level<u.opens?w.opens+" "+u.opens:a.train?w.training:!free?w.noRoom:missing;
 if(reason){button(reason,"train:"+u.id+":1",true,card);return;}
 const max=Math.min(free,200,Math.floor(snapshot.wallet.gold/u.gold),Math.floor(kit.wood/u.wood),...Object.entries(u.materials).map(([id,n])=>Math.floor((snapshot.materials[id]??0)/n)));
 const row=add("div",undefined,"army-orders",card);
 for(const n of [...new Set([1,Math.min(5,max),max])].sort((x,y)=>x-y))button(w.train+" "+n,"train:"+u.id+":"+n,false,row);
}
// One lesson at a time for the barracks and the range together.
function lesson(kit,a,w,now){
 if(!a.train)return;const left=a.train.end-now;
 kit.status(w.units[a.train.unit].join(" ")+" ×"+a.train.n+" · "+(left>0?w.left+" "+duration(left,kit.t):w.done));
 kit.bar(w.training,now-a.train.start,a.train.end-a.train.start,"wild-rank");
 if(left>0)kit.dust("train");
}
// The archery range: the wolf raiders and nobody else.
export function renderRange(kit,{snapshot,now,language}){
 const a=snapshot.lair.army,u=a.units.find(x=>x.id===COUNTER.by),w=wordsFor(language),{add}=kit;
 lesson(kit,a,w,now);
 add("p","👥 "+w.places+": "+a.used+" / "+a.capacity);
 const card=add("article",undefined,"lair-card range-card"),i=card.ownerDocument.createElement("img");i.src="./assets/hall/raider.webp";i.alt="";i.width=323;i.height=405;i.className="range-face";card.append(i);
 add("h3","🏹 "+w.range[0]+" · "+w.ready+" "+u.ready+(u.hurt?" · "+w.hurt+" "+u.hurt:""),"",card);
 add("p",w.attack+" "+u.attack+" · "+w.defense+" "+u.defense+" · "+w.carry+" "+u.carry,"",card);
 add("p","🎯 "+w.range[1]+": +"+COUNTER.more+"%","",card);
 hiring(kit,a,u,w,card,snapshot);
}
export function renderArmy(kit,root,{snapshot,now,language,onBuy:buy,onError},redraw){
 const view=views.get(root)??{};views.set(root,view);
 const a=snapshot.lair.army,w=wordsFor(language),{t,add,button,status,bar}=kit,loot=l=>lootText(l,language);
 // One in stock is used at once; with none the same button opens the order.
 const haste=command=>{
  const h=snapshot.lair.haste,price=snapshot.lair.prices?.speed?.horn;if(!h||!command)return;
  for(const id of stockedSizes(HORNS,h)){
   const spent=h.left<1,name=hornLabel(snapshot,language,t,id);
   if(h[id]||spent)button(name,command.replace(":horn:",":"+id+":"),spent);
   else if(price&&buy){const b=button(name,"buy-"+command,false);b.onclick=()=>{if(!b.disabled)openSpeed(root.ownerDocument,id,{snapshot,language,run:buy,onError});};}
  }
 };
 if(!a.barracks.level)add("p",w.intro);
 else{
  const lines=awayLines(a,w,t,now);
  for(const [i,{key,m}] of awayTrips(a,w).entries()){
   status(lines[i]);
   haste(hornOrder(key,m.gone===undefined?m:{...m,there:Math.min(m.there,m.gone),leave:m.gone},now));
  }
  if(a.raid){
   const left=a.raid.end-now,[icon,name]=w.raids[a.raid.id];
   status(icon+" "+name+" · "+a.raid.n+" · "+w.chance+" "+a.raid.chance+"%"+(a.raid.lead?" · "+w.leads+" "+w.leaders[a.raid.lead][1]:"")+(left>0?" · "+w.left+" "+duration(left,t):""));
   bar(w.road,now-a.raid.start,a.raid.end-a.raid.start,"wild-you");
   if(left>0)haste("haste:horn:"+a.raid.start);
   if(left<=0)button(w.back,"return",false);
   else if(view.recall===a.raid.start){
    button(w.confirm,"recall:"+a.raid.start,false);
    const keep=add("button",w.keep);keep.type="button";
    keep.onclick=()=>{delete view.recall;redraw();};
   }else{
    const cancel=add("button",w.cancel);cancel.type="button";
    cancel.onclick=()=>{view.recall=a.raid.start;redraw();};
   }
  }
  lesson(kit,a,w,now);
  add("p","👥 "+w.places+": "+a.used+" / "+a.capacity);
  if(a.used)add("p",crewLine(a,w));
  add("p","🐺 "+w.hero+": "+w.attack+" +"+a.bonus.attack+"%, "+w.defense+" +"+a.bonus.defense+"%, "+w.room+" +"+a.bonus.places);
  const face=(id,to,cls)=>{const i=to.ownerDocument.createElement("img");i.src="./assets/hall/"+id+"-face.webp";i.alt="";i.className=cls;i.width=i.height=216;to.prepend(i);};
  const ready=a.units.reduce((n,u)=>n+u.ready,0);
  // One tab at a time keeps the card short. A squad that can leave comes first.
  const choice=(label,value,on,pick,to)=>{const b=add("button",label,"",to);b.type="button";b.dataset.key="view:"+value;b.setAttribute("aria-pressed",String(on));b.onclick=()=>{pick(value);redraw();};return b;};
  const tab=view.tab??(a.raid||ready>=a.minSquad?"raids":"hire"),tabs=add("div",undefined,"army-tabs");
  for(const id of ["raids","hire",...(a.leaders?["leaders"]:[])])choice(w.tabs[id],id,tab===id,v=>{view.tab=v;},tabs);
  const hire=()=>{
  if(ready){const b=button(w.disband+"…","disband",false);b.onclick=()=>{if(!b.disabled)openLeave(root.ownerDocument,a.units,{language,title:w.disband,note:()=>w.forever,leave:order=>void kit.order("disband:"+order)});};}
  for(const u of a.units){
   if(u.id===COUNTER.by)continue;
   const card=add("article",undefined,"lair-card");
   foldCard(card,add("h3",w.units[u.id].join(" ")+" · "+w.ready+" "+u.ready+(u.hurt?" · "+w.hurt+" "+u.hurt:""),"",card),"unit-"+u.id);
   add("p",w.attack+" "+u.attack+" · "+w.defense+" "+u.defense+" · "+w.carry+" "+u.carry,"",card);
   addStory(add,card,view,language,u.id);
   hiring(kit,a,u,w,card,snapshot);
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
