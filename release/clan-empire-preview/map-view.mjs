import {wolfName,worldWolf,worldLabel} from "./map-world.mjs";
import {DAILY,KINDS,nextDay,fallen,strikeHurt,BOSS_SPOTS,bossCell,SECTORS,SIZE,GREEN,RED,HALF,moveZone,fitHome,alignedHome,sideHomes,blockOf,placesIn,openIn,tooClose,isLive,sectorOf,near,goneAt,MIN_MARCH,at,canLive,pointOf,squadOf,marchOffer,headGold,BOSS,BOSS_HEALTH,bossRound,bossDamage,bossWounds,bossReward,walk,STRIKE,strikeBlock,strikeLoad,strikeWalk} from "./map-world.mjs";
import {underAttack,shieldOf,hides,drawAlarm,drawAssault,drawBlaze,drawRain,drawReflect,drawRing,drawDome,drawSiege} from "./map-battle.mjs";
import {homeClash} from "./map-rules.mjs";
import {createHomes,lookOf,wideHome,tallHome} from "./map-homes.mjs";
import {createSquads,marchPose,drawDust,drawMark,packOf,showing,veil,workOf} from "./map-squads.mjs";
import {ROADS,aidTrip,drawRoad,marchCard,marchWords} from "./map-march.mjs";
import {drawMist,mistIn} from "./map-weather.mjs";
import {castShadow,createLand} from "./map-land.mjs";
import {createBaker,createMirror,looksLikeLand,still} from "./map-baker.mjs";
import {birdsAt,createForest,drawBirds,isWood} from "./map-forest.mjs";
import {createPalace,palaceVista,onCourt} from "./map-palace.mjs";
import {createPlaces,wideOf} from "./map-places.mjs";
import {createPeaks,curtain,peaks,room,tall} from "./map-peaks.mjs";
import {bridgesIn,depthAt,drawFlow,drawWade,drowned,wadeAt} from "./map-water.mjs";
import {CELL,WORLD,along,bossAt,castle as keep,gateway,heart,palace,through,wallAt,wallsOf,middle,natureOf,placeOf,route,sectorsIn,size} from "./map-ground.mjs";
import {guardCard,guardList,guardRefusal,guardReport,guardTrip,helpNote} from "./guard-view.mjs";
import {createMarks,createSmallMap,guideCard,guideWords,point as spell} from "./map-guide.mjs";
import {districtName} from "./district-world.mjs";
import {MOON,moonOf,moonRoad,moonWords} from "./moon.mjs";
import {clanError,crestColor,crestNode,paintCrest} from "./clan-view.mjs";
import {caught,forecast,uncaught} from "./wall-world.mjs";
import {bossDust,dustText,mapDust} from "./dust-world.mjs";
import {FORT,FORTS,fortOf,landOf} from "./fort-world.mjs";
import {createTriumph,palaceReport} from "./palace-news.mjs";
import {firstPost,postsAt,prizeText,fortAlarm,fortCard,fortReport,fortTrip,fortWords,oddsText} from "./fort-view.mjs";
import {iconNode} from "./camp-art.mjs";
import {duration} from "./lair-view.mjs";
import {createReports} from "./map-door.mjs";
import {alarmWords,createAlarm,defenseCard,defenseSum} from "./map-alarm.mjs";
import {clearOf,spread} from "./map-tags.mjs";
import {createFights,drawBadge,phaseOf,soundsOf} from "./map-fight.mjs";
import {battleCard,battleWords,createBattles,createWatchBar,reportCard} from "./battle-watch.mjs";
import {play,warSound} from "./battle-sound.mjs";
import {confirmPay,rainOffer,serviceWords} from "./services.mjs";
import {armyMessage,lootText,rangeNames,unitNames} from "./army-view.mjs";
// The world map: a drawn night land that can be dragged and zoomed. Who lives
// where, what is taken and every march come from the server; paths around the
// mountains and the steps of a squad are only drawn here.
const RELOAD=20000,REST=45000,EVERYBODY=120000,LEAST=.16;
const spentWord={ru:"Место опустело. Новое появится через",uk:"Місце спорожніло. Нове з’явиться через",en:"This place is empty. A new one appears in",ar:"هذا المكان فارغ. يظهر مكان جديد بعد",zh:"这里已经空了。新地点出现还需",fr:"Ce lieu est vide. Un nouveau apparaît dans"};
const words={
 ru:{home:"К логову",land:"Карта мира",heart:"в центр",fades:"Точка исчезнет через",level:"ур.",units:"Воины",
  kinds:{mine:["Железный рудник","Отряд добывает золото и руду. Здесь безопасно."],wood:["Лесная делянка","Отряд заготовит дерево для построек. Здесь безопасно."],beast:["Логово зверей","Стаю придётся победить. Можно добыть мясо, шкуры и когти."],ruins:["Забытый храм","Внутри золото и материалы. Бывают засады."],vault:["Рунное хранилище","Самая ценная добыча под охраной."]},
  boss:["Логово мирового босса","Он проснётся позже: охотиться на него будут все вместе."],mine:["Твоё логово","Отсюда отряды уходят на карту."],free:"Свободное место",
  moveOnce:"Один раз логово можно перенести бесплатно: нажми на свободное место.",move:"Перенести логово сюда · бесплатно, один раз",enter:"В лагерь",
  neighbour:"Сосед. Нападать друг на друга пока нельзя.",closed:"Сюда уже идёт отряд. Потом точка исчезнет, а новая появится в другом месте.",away:"Твой отряд уже в пути. Одновременно по карте ходит один.",few:"Нужно свободных воинов",hire:"Нанять воинов",
  path:"В одну сторону",work:"на месте",back:"вернётся через",chance:"Шанс успеха",safe:"без риска",loot:"Добыча",head:"Золота за каждого воина",today:"осталось на сегодня",none:"на сегодня карта отдала всё",bag:["Руда: осталось на сегодня","Шкуры, мясо, кости и другое: осталось на сегодня","снова через"],energy:"Энергия",send:"Отправить отряд",tired:"Не хватает энергии",
  going:"дойдёт через",there:"на месте ещё",coming:"дома через",collect:"Отряд вернулся! Забрать добычу",offline:"Карта не загрузилась. Повторяю…",settling:"Выбираем место для логова…",close:"Закрыть",d:"д",h:"ч",m:"мин"},
 uk:{home:"До лігва",land:"Мапа світу",heart:"до центру",fades:"Точка зникне через",level:"рів.",units:"Воїни",
  kinds:{mine:["Залізна копальня","Загін видобуває золото й руду. Тут безпечно."],wood:["Лісова ділянка","Загін заготує деревину для будівель. Тут безпечно."],beast:["Лігво звірів","Зграю доведеться перемогти. Можна здобути м’ясо, шкури та кігті."],ruins:["Забутий храм","Усередині золото й матеріали. Бувають засідки."],vault:["Рунне сховище","Найцінніша здобич під охороною."]},
  boss:["Лігво світового боса","Він прокинеться пізніше: полюватимуть на нього всі разом."],mine:["Твоє лігво","Звідси загони вирушають на мапу."],free:"Вільне місце",
  moveOnce:"Один раз лігво можна перенести безкоштовно: натисни на вільне місце.",move:"Перенести лігво сюди · безкоштовно, один раз",enter:"До табору",
  neighbour:"Сусід. Нападати одне на одного поки не можна.",closed:"Сюди вже йде загін. Потім точка зникне, а нова з’явиться в іншому місці.",away:"Твій загін уже в дорозі. Мапою одночасно ходить один.",few:"Потрібно вільних воїнів",hire:"Найняти воїнів",
  path:"В один бік",work:"на місці",back:"повернеться через",chance:"Шанс успіху",safe:"без ризику",loot:"Здобич",head:"Золота за кожного воїна",today:"залишилося на сьогодні",none:"на сьогодні мапа віддала все",bag:["Руда: залишилося на сьогодні","Шкури, м’ясо, кістки та інше: залишилося на сьогодні","знову через"],energy:"Енергія",send:"Відправити загін",tired:"Бракує енергії",
  going:"дійде через",there:"на місці ще",coming:"вдома через",collect:"Загін повернувся! Забрати здобич",offline:"Мапа не завантажилася. Повторюю…",settling:"Обираємо місце для лігва…",close:"Закрити",d:"д",h:"год",m:"хв"},
 en:{home:"To my lair",land:"World map",heart:"to the centre",fades:"This place vanishes in",level:"lv.",units:"Warriors",
  kinds:{mine:["Iron mine","The squad digs gold and ore. It is safe here."],wood:["Timber plot","The squad gathers wood for buildings. It is safe here."],beast:["Beast den","The pack must be beaten. It yields meat, hides and claws."],ruins:["Forgotten temple","Gold and materials inside. Beware of ambushes."],vault:["Rune vault","The best loot, and it is guarded."]},
  boss:["Den of the world boss","It wakes later: everybody will hunt it together."],mine:["Your lair","Squads leave for the map from here."],free:"Open ground",
  moveOnce:"You may move your lair once for free: tap open ground.",move:"Move my lair here · free, once",enter:"To the camp",
  neighbour:"A neighbour. Attacks are not possible yet.",closed:"A squad is already on its way here. Then this place vanishes and a new one appears elsewhere.",away:"Your squad is already on the road. Only one walks the map at a time.",few:"Free warriors needed",hire:"Hire warriors",
  path:"One way",work:"on site",back:"returns in",chance:"Chance of success",safe:"no risk",loot:"Loot",head:"Gold for every warrior",today:"left for today",none:"the map has nothing more for today",bag:["Ore: left for today","Hides, meat, bones and more: left for today","again in"],energy:"Energy",send:"Send the squad",tired:"Not enough energy",
  going:"arrives in",there:"on site for",coming:"home in",collect:"The squad is back! Collect the loot",offline:"The map did not load. Trying again…",settling:"Choosing a place for your lair…",close:"Close",d:"d",h:"h",m:"min"},
 ar:{home:"إلى عريني",land:"خريطة العالم",heart:"إلى الوسط",fades:"يختفي هذا المكان بعد",level:"المستوى",units:"المحاربون",
  kinds:{mine:["منجم حديد","تستخرج الفرقة هنا الذهب والخام. المكان آمن."],wood:["موقع الحطابين","تجمع الفرقة هنا الخشب للبناء. المكان آمن."],beast:["وكر وحوش","يجب هزيمة القطيع. لحم وجلود ومخالب."],ruins:["معبد منسي","ذهب ومواد في الداخل. احذر الكمين."],vault:["مخبأ الرموز","أفضل الغنائم، وعليها حراس."]},
  boss:["عرين زعيم العالم","يستيقظ لاحقًا، وعندها يطارده الجميع معًا."],mine:["عرينك","من هنا تخرج فرقتك إلى الخريطة."],free:"مكان خالٍ",
  moveOnce:"يمكنك نقل عرينك مرة واحدة مجانًا: المس مكانًا خاليًا.",move:"انقل العرين إلى هنا · مرة مجانًا",enter:"إلى المخيم",
  neighbour:"جار. لا يمكن مهاجمته بعد.",closed:"فرقة في طريقها إلى هنا. بعدها يختفي المكان ويظهر آخر في موضع مختلف.",away:"فرقتك في الطريق. فرقة واحدة فقط تسير على الخريطة في وقت واحد.",few:"المحاربون المتفرغون المطلوبون",hire:"تجنيد المحاربين",
  path:"طريق الذهاب",work:"مدة البقاء",back:"العودة بعد",chance:"فرصة النجاح",safe:"لا خطر",loot:"الغنائم",head:"ذهب لكل محارب",today:"باقٍ لليوم",none:"أعطت الخريطة كل ما لديها اليوم",bag:["الخام، الباقي لليوم","الجلود واللحم والعظام وغيرها، الباقي لليوم","تتجدد بعد"],energy:"الطاقة",send:"إرسال الفرقة",tired:"الطاقة لا تكفي",
  going:"الوصول بعد",there:"باقٍ في المكان",coming:"العودة بعد",collect:"عادت الفرقة! خذ الغنائم",offline:"لم تُحمّل الخريطة. أحاول مجددًا...",settling:"أبحث عن مكان لعرينك...",close:"إغلاق",d:"ي",h:"س",m:"د"},
 zh:{home:"回我的巢穴",land:"世界地图",heart:"去中央",fades:"这个地点消失还需",level:"等级",units:"战士",
  kinds:{mine:["铁矿","小队在这里采金币和矿石，很安全。"],wood:["林场","小队在这里收集建筑用的木材，很安全。"],beast:["兽穴","必须打败兽群。可得肉、兽皮和爪子。"],ruins:["被遗忘的神庙","里面有金币和材料。当心埋伏。"],vault:["符文宝窟","最好的战利品，有守卫把守。"]},
  boss:["世界首领的巢穴","它晚些时候醒来，到时大家一起追猎。"],mine:["你的巢穴","小队从这里走上地图。"],free:"空地",
  moveOnce:"你可以免费搬迁一次巢穴：点空地。",move:"把巢穴搬到这里 · 免费一次",enter:"回营地",
  neighbour:"一位邻居。现在还不能进攻。",closed:"已有小队前往这里。之后这个地点会消失，别处会出现新的。",away:"你的小队已经在路上。地图上同时只能走一支。",few:"需要空闲战士",hire:"招募战士",
  path:"单程",work:"停留",back:"返回还需",chance:"成功率",safe:"没有危险",loot:"战利品",head:"每名战士的金币",today:"今天还剩",none:"今天地图已经没有更多了",bag:["矿石：今天还剩","兽皮、肉、骨头等：今天还剩","恢复还需"],energy:"体力",send:"派出小队",tired:"体力不足",
  going:"到达还需",there:"停留还剩",coming:"到家还需",collect:"小队回来了！领取战利品",offline:"地图加载失败，正在重试……",settling:"正在为你的巢穴选地点……",close:"关闭",d:"天",h:"小时",m:"分钟"},
 fr:{home:"Vers mon repaire",land:"Carte",heart:"vers le centre",fades:"Ce lieu disparaît dans",level:"niv.",units:"Guerriers",
  kinds:{mine:["Mine de fer","La troupe extrait de l’or et du minerai. Ici, pas de danger."],wood:["Coupe de bois","La troupe ramasse du bois pour les bâtiments. Ici, pas de danger."],beast:["Repaire de bêtes","Il faut vaincre la meute. On y gagne viande, peaux et griffes."],ruins:["Temple oublié","Or et matériaux à l’intérieur. Attention aux embuscades."],vault:["Caveau des runes","Le meilleur butin, et il est gardé."]},
  boss:["Antre du boss mondial","Il se réveillera plus tard : tout le monde le chassera ensemble."],mine:["Ton repaire","D’ici, les troupes partent sur la carte."],free:"Terrain libre",
  moveOnce:"Tu peux déplacer ton repaire une fois gratuitement : touche un terrain libre.",move:"Déplacer mon repaire ici · gratuit, une fois",enter:"Au camp",
  neighbour:"Un voisin. Les attaques ne sont pas encore possibles.",closed:"Une troupe est déjà en route vers ce lieu. Ensuite il disparaîtra, et un autre apparaîtra ailleurs.",away:"Ta troupe est déjà en route. Une seule marche sur la carte à la fois.",few:"Guerriers libres nécessaires",hire:"Recruter des guerriers",
  path:"Aller simple",work:"sur place",back:"retour dans",chance:"Chance de réussite",safe:"sans risque",loot:"Butin",head:"Or par guerrier",today:"reste pour aujourd’hui",none:"la carte a tout donné pour aujourd’hui",bag:["Minerai : reste pour aujourd’hui","Peaux, viande, os et autres : reste pour aujourd’hui","à nouveau dans"],energy:"Énergie",send:"Envoyer la troupe",tired:"Pas assez d’énergie",
  going:"arrive dans",there:"sur place encore",coming:"au repaire dans",collect:"La troupe est de retour ! Prendre le butin",offline:"La carte ne se charge pas. Nouvel essai…",settling:"Choix d’un lieu pour ton repaire…",close:"Fermer",d:"j",h:"h",m:"min"}
};
// What a lair has grown into: the same six names as its six looks.
const grownInto={
 ru:["Волчье поселение","Укреплённый лагерь","Деревянная крепость","Каменный замок","Цитадель","Императорская крепость"],
 uk:["Вовче поселення","Укріплений табір","Дерев’яна фортеця","Кам’яний замок","Цитадель","Імператорська фортеця"],
 en:["Wolf settlement","Fortified camp","Wooden fortress","Stone castle","Citadel","Imperial fortress"],
 ar:["مستوطنة الذئاب","معسكر محصّن","حصن خشبي","قلعة حجرية","قلعة عظمى","الحصن الإمبراطوري"],
 zh:["狼族聚落","设防营地","木制要塞","石砌城堡","大城塞","帝国要塞"],
 fr:["Village des loups","Camp fortifié","Forteresse de bois","Château de pierre","Citadelle","Forteresse impériale"]
};
export const looks=language=>grownInto[language]??grownInto.ru;
// Choosing another place for the lair.
const moving={
 ru:{close:"Здесь не хватает места. Логово занимает квадрат 2 на 2 клетки, а к соседу можно встать вплотную.",taken:"Это место только что заняли. Перенос не выполнен, ничего не списано. Выбери другую клетку.",gone:"Сюда уже отправился другой отряд. Выбери другую точку.",crowded:"В этом районе больше нет места.",title:"🏰 ПОДТВЕРЖДЕНИЕ ПЕРЕНОСА ЦИТАДЕЛИ",ask:"Перенести цитадель на новое место?",from:"📍 Сейчас",to:"🎯 Новое место",gift:"⚠️ Это единственный бесплатный перенос. Следующий будет стоить",crystals:"кристаллов",quiet:"После переноса вы не сможете начинать набеги на соседей в течение 8 часов.",safe:"Все постройки, войска и ресурсы сохранятся.",no:"ОТМЕНА",yes:"ПОДТВЕРДИТЬ ПЕРЕНОС",out:"Сейчас логово перенести нельзя. Мешает:",ties:["отряд за добычей","отряд в набеге","отряд у босса","отряд дворца: верни его домой целиком","отряд у соклановца: позови его домой","на логово идёт нападение"],how:"Нажми на свободное место. Чужие логова, рудники и храмы заняты.",bad:"Здесь селиться нельзя. Выбери свободное место.",hornBlocked:"Сейчас этот отряд ускорить нельзя. Рог не потрачен.",refused:"Место уже заняли или сейчас переезд невозможен. Ничего не списано.",done:"Логово перенесено!",calm:"Твоё логово недавно переехало. Новый набег можно начать через"},
 uk:{close:"Тут не вистачає місця. Лігво займає квадрат 2 на 2 клітинки, а до сусіда можна стати впритул.",taken:"Це місце щойно зайняли. Перенесення не виконано, нічого не списано. Вибери іншу клітинку.",gone:"Сюди вже вирушив інший загін. Вибери іншу точку.",crowded:"У цьому районі більше немає місця.",title:"🏰 ПІДТВЕРДЖЕННЯ ПЕРЕНЕСЕННЯ ЦИТАДЕЛІ",ask:"Перенести цитадель на нове місце?",from:"📍 Зараз",to:"🎯 Нове місце",gift:"⚠️ Це єдине безкоштовне перенесення. Наступне коштуватиме",crystals:"кристалів",quiet:"Після перенесення ви не зможете починати набіги на сусідів протягом 8 годин.",safe:"Усі будівлі, війська й ресурси збережуться.",no:"СКАСУВАТИ",yes:"ПІДТВЕРДИТИ ПЕРЕНЕСЕННЯ",out:"Зараз лігво перенести не можна. Заважає:",ties:["загін по здобич","загін у набігу","загін біля боса","загін палацу: поверни його додому повністю","загін у соклановця: поклич його додому","на лігво йде напад"],how:"Натисни на вільне місце. Чужі лігва, рудники й храми зайняті.",bad:"Тут селитися не можна. Вибери вільне місце.",hornBlocked:"Зараз цей загін прискорити не можна. Ріг не витрачено.",refused:"Місце вже зайняли або зараз переїзд неможливий. Нічого не списано.",done:"Лігво перенесено!",calm:"Твоє лігво нещодавно переїхало. Новий набіг можна почати через"},
 en:{close:"Not enough room here. A lair takes a square of 2 by 2 cells and may stand right next to a neighbour.",taken:"This place has just been taken. The lair did not move and nothing was charged. Choose another cell.",gone:"Another squad has already set out for this place. Choose another one.",crowded:"This district has no room left.",title:"🏰 CONFIRM THE MOVE OF THE CITADEL",ask:"Move the citadel to the new place?",from:"📍 Now",to:"🎯 New place",gift:"⚠️ This is your only free move. The next one will cost",crystals:"crystals",quiet:"After the move you cannot start raids on neighbours for 8 hours.",safe:"All buildings, troops and resources are kept.",no:"CANCEL",yes:"CONFIRM THE MOVE",out:"The lair cannot move right now. In the way:",ties:["a squad out for loot","a squad on a raid","a squad at the boss","the palace squad: bring all of it home","a squad at a clanmate: call it home","an attack on the lair"],how:"Tap a free place. Other lairs, mines and temples are taken.",bad:"Nobody can live here. Choose a free place.",hornBlocked:"This squad cannot be sped up right now. You kept the horn.",refused:"This place has been taken, or moving is not possible now. Nothing was charged.",done:"The lair has moved!",calm:"Your lair has just moved. A new raid can start in"},
 ar:{close:"المكان ضيق هنا. يشغل العرين خليتين في خليتين ويمكن أن يلاصق جارًا.",taken:"شُغل المكان للتو. لم يتحرك العرين ولم يؤخذ شيء. اختر خلية أخرى.",gone:"فرقة أخرى في طريقها إلى هنا. اختر مكانًا آخر.",crowded:"لم تبق أماكن خالية في هذه المنطقة.",title:"🏰 تأكيد نقل الحصن",ask:"نقل الحصن إلى المكان الجديد؟",from:"📍 الآن",to:"🎯 المكان الجديد",gift:"⚠️ هذا هو النقل المجاني الوحيد. ثمن التالي",crystals:"بلورات",quiet:"لا يمكنك الإغارة على الجيران لمدة 8 ساعات بعد النقل.",safe:"تبقى لك كل الأبنية والمحاربين والموارد.",no:"إلغاء",yes:"تأكيد النقل",out:"لا يمكن نقل العرين الآن. السبب:",ties:["فرقة في الخارج تجمع الغنائم","فرقة في غارة","فرقة عند الزعيم","فرقة في القصر: استدعها كلها","فرقة عند ابن عشيرة: استدعها","عرينك يتعرض لهجوم"],how:"المس مكانًا خاليًا. الأوكار والمناجم والمعابد أماكن مشغولة.",bad:"لا سكن هنا. اختر مكانًا خاليًا.",hornBlocked:"لا يمكن تسريع هذه الفرقة الآن. لم يُستهلك البوق.",refused:"المكان مشغول أو النقل غير ممكن الآن. لم يؤخذ شيء.",done:"انتقل العرين!",calm:"انتقل عرينك للتو. الغارات متاحة بعد"},
 zh:{close:"这里地方不够。巢穴占2格乘2格，可以紧挨着邻居。",taken:"这个地点刚被占了。巢穴没有搬动，也没有收费。请选别的格子。",gone:"另一支小队已经前往这里。请选别处。",crowded:"这个区域没有空位了。",title:"🏰 确认搬迁堡垒",ask:"把堡垒搬到新地点？",from:"📍 现在",to:"🎯 新地点",gift:"⚠️ 这是唯一一次免费搬迁。下一次要花",crystals:"水晶",quiet:"搬迁后8小时内不能突袭邻居。",safe:"所有建筑、战士和资源都会保留。",no:"取消",yes:"确认搬迁",out:"巢穴现在不能搬迁。原因：",ties:["有小队在外寻找战利品","有小队在突袭","有小队在打首领","宫殿里的小队：请全部召回","有小队在同族那里：请召回","巢穴正受到进攻"],how:"点空地。别的巢穴、矿场和神庙已被占用。",bad:"这里不能住。请在绿色土地上选一块空地。",hornBlocked:"现在无法加速这支小队。号角未消耗。",refused:"这个地点已被占用，或现在不能搬迁。没有收费。",done:"巢穴搬好了！",calm:"你的巢穴刚搬迁。可以再次突袭还需"},
 fr:{close:"Pas assez de place ici. Un repaire occupe un carré de 2 cases sur 2 et peut toucher un voisin.",taken:"Ce lieu vient d’être pris. Le repaire n’a pas bougé et rien n’a été payé. Choisis une autre case.",gone:"Une autre troupe est déjà partie vers ce lieu. Choisis-en un autre.",crowded:"Il n’y a plus de place dans ce quartier.",title:"🏰 CONFIRMER LE DÉPLACEMENT DE LA CITADELLE",ask:"Déplacer la citadelle vers le nouveau lieu ?",from:"📍 Maintenant",to:"🎯 Nouveau lieu",gift:"⚠️ C’est ton seul déplacement gratuit. Le suivant coûtera",crystals:"cristaux",quiet:"Après le déplacement, tu ne peux pas lancer de raid contre un voisin pendant 8 heures.",safe:"Tous les bâtiments, guerriers et ressources sont gardés.",no:"ANNULER",yes:"CONFIRMER LE DÉPLACEMENT",out:"Le repaire ne peut pas bouger maintenant. Ce qui gêne :",ties:["une troupe partie pour le butin","une troupe en raid","une troupe chez le boss","la troupe du palais : rappelle-la en entier","une troupe chez un membre du clan : rappelle-la","une attaque contre le repaire"],how:"Touche un lieu libre. Les autres repaires, les mines et les temples sont occupés.",bad:"On ne peut pas vivre ici. Choisis un lieu libre.",hornBlocked:"Cette troupe ne peut pas accélérer maintenant. Tu gardes le cor.",refused:"Ce lieu est pris, ou le déplacement est impossible maintenant. Rien n’a été payé.",done:"Le repaire a été déplacé !",calm:"Ton repaire vient d’être déplacé. Un nouveau raid sera possible dans"}
};
// Raids on neighbours, kept apart from the words of the land.
const war={
 ru:{own:"Набеги откроются, когда твоё логово дорастёт до ур. 3.",young:"Это логово ещё маленькое. До ур. 3 на него нападать нельзя.",weak:"Этот волк слишком слаб для тебя. Нападать можно, если его логово ниже твоего не больше чем на 2 ур.",shield:"Логово под щитом ещё",busy:"К этому логову уже идёт чей-то отряд.",
  open:"Можно совершить набег: забрать часть дерева и получить золото за победу.",spy:"Разведать",again:"Разведать ещё раз",poor:"Не хватает золота",seen:"Разведка",ago:"назад",now:"только что",units:"Воины дома",power:"Оборона",wood:"Можно унести дерева до",
  path:"Дойдёт через",attack:"Начать набег",away:"Твой отряд уже в набеге.",lose:"Твой щит исчезнет.",going:"Набег",
  home:"Держи воинов дома: они защищают логово.",mine:"Твой щит действует ещё",logs:"Последние набеги",hitWon:"твоё логово разграблено",hitLost:"нападение отбито",foes:"напало",foeAttack:"атака",ownDefense:"защита",weWon:"твой набег удался",weLost:"твой набег не удался",weNone:"добычи не было",taken:"дерево",dead:"погибло",risk:"Погибнет воинов: при поражении",ifWon:"при победе",traps:"капканы",hurt:"ранено",limit:"Общий груз до",safe:"Воины дома защищают логово. Склад защищает по четверти своей вместимости в золоте и дереве. Враг унесёт до 30% остатка."},
 uk:{own:"Набіги відкриються, коли твоє лігво доросте до рів. 3.",young:"Це лігво ще маленьке. До рів. 3 на нього нападати не можна.",weak:"Цей вовк заслабкий для тебе. Нападати можна, якщо його лігво нижче твого не більше ніж на 2 рів.",shield:"Лігво під щитом ще",busy:"До цього лігва вже йде чийсь загін.",
  open:"Можна здійснити набіг: забрати частину деревини й отримати золото за перемогу.",spy:"Розвідати",again:"Розвідати ще раз",poor:"Бракує золота",seen:"Розвідка",ago:"тому",now:"щойно",units:"Воїни вдома",power:"Оборона",wood:"Можна забрати деревини до",
  path:"Дійде через",attack:"Почати набіг",away:"Твій загін уже в набігу.",lose:"Твій щит зникне.",going:"Набіг",
  home:"Тримай воїнів удома: вони захищають лігво.",mine:"Твій щит діє ще",logs:"Останні набіги",hitWon:"твоє лігво пограбовано",hitLost:"напад відбито",foes:"напало",foeAttack:"атака",ownDefense:"захист",weWon:"твій набіг вдався",weLost:"твій набіг не вдався",weNone:"здобичі не було",taken:"деревина",dead:"загинуло",risk:"Загине воїнів: за поразки",ifWon:"за перемоги",traps:"капкани",hurt:"поранено",limit:"Загальний вантаж до",safe:"Воїни вдома захищають лігво. Склад захищає по чверті своєї місткості в золоті та деревині. Ворог забере до 30% решти."},
 en:{own:"Raids open when your lair reaches lv. 3.",young:"This lair is still small. It cannot be attacked before lv. 3.",weak:"This wolf is too weak for you. A target may be at most 2 levels below your lair.",shield:"The lair is shielded for",busy:"Somebody's squad is already on the way here.",
  open:"You can raid it: take some of the wood and earn gold for a victory.",spy:"Scout",again:"Scout again",poor:"Not enough gold",seen:"Scouted",ago:"ago",now:"just now",units:"Warriors at home",power:"Defense",wood:"Wood to carry off, up to",
  path:"Arrives in",attack:"Start the raid",away:"Your squad is already raiding.",lose:"Your shield will be gone.",going:"Raid",
  home:"Keep warriors at home: they defend the lair.",mine:"Your shield lasts another",logs:"Recent raids",hitWon:"your lair was plundered",hitLost:"attack beaten off",foes:"attackers",foeAttack:"attack",ownDefense:"defense",weWon:"your raid succeeded",weLost:"your raid failed",weNone:"there was no loot",taken:"wood",dead:"dead",risk:"Warriors who will die: after a defeat",ifWon:"after a win",traps:"traps",hurt:"wounded",limit:"Max total load",safe:"Warriors at home defend the lair. Your storehouse protects a quarter of its capacity in each resource. Raiders can take up to 30% of the rest."},
 ar:{own:"تُتاح الغارات عند مستوى العرين 3.",young:"هذا العرين ما زال صغيرًا. لا يمكن مهاجمته قبل المستوى 3.",weak:"هذا الذئب أضعف منك كثيرًا. الهدف أدنى من عرينك بمستويين كحد أعلى.",shield:"العرين تحت الدرع لمدة",busy:"فرقة أخرى في طريقها إلى هنا.",
  open:"يمكنك الإغارة عليه: خذ بعض الخشب، ومع النصر ذهب أيضًا.",spy:"استطلاع",again:"استطلاع مجددًا",poor:"الذهب لا يكفي",seen:"تم الاستطلاع",ago:"مضت",now:"الآن",units:"المحاربون في البيت",power:"الدفاع",wood:"أقصى خشب يمكن أخذه",
  path:"الوصول بعد",attack:"هجوم",away:"فرقتك في غارة الآن.",lose:"سيزول درعك.",going:"غارة",
  home:"أبقِ المحاربين في البيت: يدافعون عن العرين.",mine:"درعك باقٍ لمدة",logs:"آخر الغارات",hitWon:"نُهب عرينك",hitLost:"صُدّ الهجوم",foes:"المهاجمون",foeAttack:"الهجوم",ownDefense:"الدفاع",weWon:"نجحت غارتك",weLost:"فشلت غارتك",weNone:"لم تكن هناك غنائم",taken:"خشب",dead:"القتلى",risk:"المحاربون الذين يموتون: عند الهزيمة",ifWon:"عند النصر",traps:"الفخاخ",hurt:"جرحى",limit:"أعلى حمولة كلية",safe:"يدافع المحاربون في البيت عن العرين. يحمي المستودع ربع سعته من كل مورد. لا يأخذ المهاجمون أكثر من 30% من الباقي."},
 zh:{own:"巢穴到3级时开放突袭。",young:"这座巢穴还小，到3级之前不能进攻。",weak:"这只狼对你来说太弱了。目标最多比你的巢穴低2级。",shield:"巢穴护盾还剩",busy:"已有一支小队前往这里。",
  open:"你可以突袭它：拿走一部分木材，获胜还得金币。",spy:"侦察",again:"再次侦察",poor:"金币不足",seen:"已侦察",ago:"前",now:"刚刚",units:"在家的战士",power:"防御",wood:"可带走的木材，最多",
  path:"到达还需",attack:"进攻",away:"你的小队已经在突袭。",lose:"你的护盾会消失。",going:"突袭",
  home:"把战士留在家：他们会防守巢穴。",mine:"你的护盾还剩",logs:"最近的突袭",hitWon:"你的巢穴被洗劫",hitLost:"进攻被击退",foes:"来袭",foeAttack:"攻击",ownDefense:"防御",weWon:"你的突袭成功",weLost:"你的突袭失败",weNone:"没有战利品",taken:"木材",dead:"阵亡",risk:"会死亡的战士：战败后",ifWon:"获胜后",traps:"陷阱",hurt:"受伤",limit:"最大总负重",safe:"在家的战士防守巢穴。仓库保护每种资源容量的四分之一。来犯者最多拿走剩余的30%。"},
 fr:{own:"Les raids s’ouvrent quand ton repaire atteint le niv. 3.",young:"Ce repaire est encore petit. On ne peut pas l’attaquer avant le niv. 3.",weak:"Ce loup est trop faible pour toi. Une cible peut être au plus 2 niveaux en dessous de ton repaire.",shield:"Le repaire est sous bouclier encore",busy:"Une troupe est déjà en route vers ici.",
  open:"Tu peux l’attaquer : prends une partie du bois et gagne de l’or en cas de victoire.",spy:"Espionner",again:"Espionner encore",poor:"Pas assez d’or",seen:"Espionné",ago:"plus tôt",now:"à l’instant",units:"Guerriers au repaire",power:"Défense",wood:"Bois à emporter, jusqu’à",
  path:"Arrivée dans",attack:"Attaquer",away:"Ta troupe est déjà en raid.",lose:"Ton bouclier disparaîtra.",going:"Expédition",
  home:"Garde des guerriers chez toi : ils défendent le repaire.",mine:"Ton bouclier tient encore",logs:"Derniers raids",hitWon:"ton repaire a été pillé",hitLost:"attaque repoussée",foes:"assaillants",foeAttack:"attaque",ownDefense:"défense",weWon:"ton raid a réussi",weLost:"ton raid a échoué",weNone:"il n’y avait pas de butin",taken:"bois",dead:"morts",risk:"Guerriers qui mourront : après une défaite",ifWon:"après une victoire",traps:"pièges",hurt:"blessés",limit:"Charge totale maximale",safe:"Les guerriers présents défendent le repaire. Ton entrepôt protège un quart de sa capacité pour chaque ressource. Les pillards peuvent prendre jusqu’à 30% du reste."}
};
// Clans on the map.
const banner={
 ru:{clan:"Клан",mate:"Твой соклановец. Своих не грабят.",call:"Пригласить в клан",sent:"Приглашение отправлено",none:"Без клана"},
 uk:{clan:"Клан",mate:"Твій соклановець. Своїх не грабують.",call:"Запросити до клану",sent:"Запрошення надіслано",none:"Без клану"},
 en:{clan:"Clan",mate:"Your clanmate. Wolves of one clan do not raid each other.",call:"Invite to the clan",sent:"The invitation is sent",none:"No clan"},
 ar:{clan:"العشيرة",mate:"ابن عشيرتك. ذئاب العشيرة الواحدة لا يغير بعضها على بعض.",call:"دعوة إلى العشيرة",sent:"أُرسلت الدعوة",none:"بلا عشيرة"},
 zh:{clan:"氏族",mate:"你的同族。同一氏族的狼不会互相突袭。",call:"邀请加入氏族",sent:"邀请已发送",none:"没有氏族"},
 fr:{clan:"Clan",mate:"Un membre de ton clan. Les loups d’un même clan ne s’attaquent pas.",call:"Inviter dans le clan",sent:"L’invitation est envoyée",none:"Sans clan"}
};
// The world boss.
const hunt={
 ru:{about:"Его бьют все игроки вместе. Здоровье общее, а награду получит каждый, кто ударил.",left:"Уйдёт через",wakes:"Проснётся через",fallen:"Босс повержен!",gone:"Босс ушёл отдыхать.",health:"Здоровье",stage:"Этап",hunters:"Охотников",mine:"Твой урон",tries:"Походы",used:"Все походы этого раза сделаны.",late:"Отряд уже не успеет дойти.",away:"Твой отряд уже у босса.",
  hit:"Урон",hurt:"ранено будет",attack:"Напасть",going:"Босс",claim:"Забрать награду",reward:"Награда за босса",done:"Отряд вернулся от босса! Встретить",back:"Отряд вернулся. Урон боссу",wounded:"ранено",top:"Лучшие охотники",you:"ты"},
 uk:{about:"Його б’ють усі гравці разом. Здоров’я спільне, а нагороду отримає кожен, хто вдарив.",left:"Піде через",wakes:"Прокинеться через",fallen:"Боса подолано!",gone:"Бос пішов відпочивати.",health:"Здоров’я",stage:"Етап",hunters:"Мисливців",mine:"Твоя шкода",tries:"Походи",used:"Усі походи цього разу зроблено.",late:"Загін уже не встигне дійти.",away:"Твій загін уже біля боса.",
  hit:"Шкода",hurt:"поранено буде",attack:"Напасти",going:"Бос",claim:"Забрати нагороду",reward:"Нагорода за боса",done:"Загін повернувся від боса! Зустріти",back:"Загін повернувся. Шкода босові",wounded:"поранено",top:"Найкращі мисливці",you:"ти"},
 en:{about:"Everybody fights it together. The health is shared, and all who struck get a reward.",left:"Leaves in",wakes:"Wakes in",fallen:"The boss has fallen!",gone:"The boss went to rest.",health:"Health",stage:"Stage",hunters:"Hunters",mine:"Your damage",tries:"Marches",used:"All your marches of this round are used.",late:"A squad would arrive too late.",away:"Your squad is already at the boss.",
  hit:"Damage",hurt:"wounded",attack:"Attack",going:"Boss",claim:"Collect the reward",reward:"Reward for the boss",done:"The squad is back from the boss! Welcome it",back:"The squad is back. Damage to the boss",wounded:"wounded",top:"Best hunters",you:"you"},
 ar:{about:"يقاتله الجميع معًا. الصحة مشتركة، ولكل من ضرب مكافأة.",left:"يغادر بعد",wakes:"يستيقظ بعد",fallen:"سقط الزعيم!",gone:"ذهب الزعيم ليستريح.",health:"الصحة",stage:"المرحلة",hunters:"الصيادون",mine:"ضررك",tries:"الخرجات",used:"انتهت خرجات هذه الجولة.",late:"لن تصل الفرقة في الوقت.",away:"فرقتك عند الزعيم الآن.",
  hit:"الضرر",hurt:"جرحى",attack:"هجوم",going:"الزعيم",claim:"خذ المكافأة",reward:"مكافأة الزعيم",done:"عادت الفرقة من عند الزعيم! استقبلها",back:"عادت الفرقة. الضرر على الزعيم",wounded:"جرحى",top:"أفضل الصيادين",you:"أنت"},
 zh:{about:"大家一起打它。生命是共有的，出过手的都有奖励。",left:"离开还需",wakes:"醒来还需",fallen:"首领倒下了！",gone:"首领去休息了。",health:"生命",stage:"阶段",hunters:"猎人",mine:"你的伤害",tries:"出征次数",used:"这一轮的出征次数已用完。",late:"小队赶不上了。",away:"你的小队已经在首领那里。",
  hit:"伤害",hurt:"受伤",attack:"进攻",going:"首领",claim:"领取奖励",reward:"首领奖励",done:"小队从首领那里回来了！迎接它",back:"小队回来了。对首领的伤害",wounded:"受伤",top:"最佳猎人",you:"你"},
 fr:{about:"Tout le monde le combat ensemble. La santé est commune, et tous ceux qui ont frappé reçoivent une récompense.",left:"Il part dans",wakes:"Il se réveille dans",fallen:"Le boss est tombé !",gone:"Le boss est parti se reposer.",health:"Santé",stage:"Phase",hunters:"Chasseurs",mine:"Tes dégâts",tries:"Marches",used:"Toutes tes marches de ce tour sont utilisées.",late:"Une troupe arriverait trop tard.",away:"Ta troupe est déjà chez le boss.",
  hit:"Dégâts",hurt:"blessés",attack:"Attaquer",going:"Boss",claim:"Prendre la récompense",reward:"Récompense du boss",done:"La troupe est revenue du boss ! L’accueillir",back:"La troupe est de retour. Dégâts au boss",wounded:"blessés",top:"Meilleurs chasseurs",you:"toi"}
};
const strongholds=[palace];
// How far a squad is along its road, 0 at home and 1 on the spot.
// A card opens under the finger that touched the land. Some phones then count the same touch, or a quick
// second one, as a press on a button of the card, so only a touch that begins on the settled card presses.
export function tapGuard(node,clock,settle=400){
 let since=0,fresh=false;
 node.addEventListener("pointerdown",()=>{fresh=clock()-since>=settle;},true);
 node.addEventListener("click",e=>{if(e.detail&&!fresh){e.preventDefault();e.stopImmediatePropagation();}},true);
 return ()=>{since=clock();fresh=false;};
}
export function progress(m,now){
 if(now<m.there)return {k:Math.max(0,(now-m.start)/Math.max(1,m.there-m.start)),back:false};
 if(now<m.leave)return {k:1,back:false,busy:true};
 return {k:Math.max(0,1-(now-m.leave)/Math.max(1,m.end-m.leave)),back:true};
}
// Never in the water, on a bridge or on a road.
const good=cell=>!homeClash(cell);
// A palace holder may also start a paid move directly from yellow ground.
export function movePick(cell,others,{holder,choosing,first,tied,mates=[],blocked=new Set()}){
 const war=landOf(cell);
 if(war&&!moveZone(cell,holder))return {war,...(choosing?{choosing:true}:{})};
 if(!war&&!choosing&&!first)return null;
 if(tied)return {choose:true};
 for(const mate of mates)if(near(cell,mate)<=3){
  const exact=sideHomes(mate,others,holder,blocked).find(c=>c!==null&&blockOf(c).cells.includes(cell));
  if(exact!==undefined)return good(exact)?{cell:exact,free:true}:{choose:true,bad:true};
 }
 const raw=fitHome(cell,others,holder,good);
 const fit=raw===null?null:alignedHome(raw,mates,others,holder,blocked);
 if(fit!==null&&good(fit))return {cell:fit,free:true};
 if(!war&&!choosing&&!canLive(cell,holder))return null;
 return canLive(cell,holder)&&good(cell)?{choose:true,close:true}:{choose:true,bad:true};
}
// Only sites in the same patch can hide a tree. Index the largest footprint
// once per frame, then check the exact wood or stone margin at draw time.
export function siteCover(crowd){
 const grid=new Map(),cell=x=>Math.floor(x/256),key=(x,y)=>y*256+x;
 for(const p of crowd){
  const home=p.home!==undefined,r=home?wideHome(p.level)*.5:0;
  // No stone lies right beside a lair.
  const site={x:p.x,y:p.y,wood:home?r+56:128,stone:home?r+64:100,top:home?150:70,bottom:home?178:168,base:home?205:110};
  for(let y=cell(p.y-site.top);y<=cell(p.y+Math.max(site.bottom,site.base));y++)for(let x=cell(p.x-site.wood);x<=cell(p.x+site.wood);x++){
   const k=key(x,y);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(site);
  }
 }
 return n=>{
  const list=grid.get(key(cell(n.x),cell(n.y)));if(!list)return false;
  const tree=isWood(n.k);
  return list.some(p=>Math.abs(p.x-n.x)<(tree?p.wood:p.stone)&&n.y>p.y-p.top&&n.y<p.y+(tree?p.bottom:p.base));
 };
}
// Cap the backing canvas on large high-density displays. CSS size and
// world coordinates stay unchanged. A phone gets every dot of its screen.
export const mapDensity=(w,h,ratio,sharp)=>Math.min(sharp,ratio||1,Math.sqrt((w*h<600000?4500000:3000000)/(w*h)));
// What a phone that cannot keep up gives away, step by step: the dots above two first, long before
// anything is seen to stutter, then mist and sparks, and only after them more dots.
export function ease({slow,plain,sharp},ms){
 slow=Math.max(0,slow+(ms>(sharp>2?24:40)?1:-1));
 if(slow>5&&sharp>2)return {slow:0,plain,sharp:Math.max(2,sharp-.5)};
 if(slow>5&&plain<2)return {slow:0,plain:plain+1,sharp};
 return slow>15&&sharp>1?{slow:0,plain,sharp:sharp-.5}:{slow,plain,sharp};
}
export function mountMap({doc,read,act,open,share=null,fresh=()=>{},onError=()=>{},reports=createReports(doc.defaultView)}){
 const root=doc.getElementById("world");
 if(!root||typeof read!=="function")return null;
 const win=doc.defaultView,make=(tag,cls,to)=>{const n=doc.createElement(tag);if(cls)n.className=cls;to.append(n);return n;};
 root.replaceChildren();
 const canvas=make("canvas","world-land",root),c=canvas.getContext?.("2d");
 if(!c)return null;
 canvas.setAttribute("role","img");
 const log=make("div","world-log",root),news=make("p","world-news",log),mine=make("button","world-march",log),target=make("button","world-home",root),card=make("section","world-card",root);
 const aside=make("div","world-aside",root),place=make("button","world-march world-place",aside),frame2=make("div","world-small",aside),little=make("canvas","",frame2),fold=make("button","world-march world-fold",aside),marks=createMarks(win);
 place.type=fold.type="button";const small=createSmallMap({doc,canvas:little,jump:(x,y)=>{glide=watching=null;center({x:x*CELL,y:y*CELL});}});
 const tidy=()=>{const g=guideWords(language),off=marks.folded();frame2.hidden=off;fold.textContent=off?"":"✕";fold.classList.toggle("world-chart",off);fold.setAttribute("aria-label",off?g.open:g.fold);fold.setAttribute("aria-expanded",String(!off));little.setAttribute("aria-label",g.small);};
 fold.onclick=()=>{marks.fold(!marks.folded());tidy();wake();};
 news.setAttribute("role","status");mine.type="button";target.type="button";target.append(iconNode(doc,"home"));
 const head=make("div","world-head",log),area=make("button","world-march world-area",head),lines=make("button","world-march world-lines",head),many=make("b","",lines);area.type=lines.type="button";area.onclick=()=>{glide=watching=null;center({x:palace.x,y:palace.y-110},Math.min(near1(),w/1240));};log.prepend(head);
 // Folded, only the lines that need nothing from the player are hidden: a warning, an answer and a reward stay.
 const quiet=()=>{const g=guideWords(language),off=marks.quiet();log.classList.toggle("quiet",off);lines.setAttribute("aria-label",off?g.show:g.hide);lines.setAttribute("aria-expanded",String(!off));count();};
 const count=()=>{const n=marks.quiet()?[mine,raid,pack,guard,aid].filter(b=>!b.hidden&&!b.classList.contains("world-done")).length:0;many.hidden=!n;if(many.textContent!==String(n))many.textContent=String(n);};
 lines.onclick=()=>{marks.hush(!marks.quiet());quiet();};
 for(const n of [news,mine,card])n.hidden=true;
 const opened=tapGuard(card,()=>win.performance.now());
 const calm=win.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
 let vista=null;
 const stopVista=()=>{vista?.stop();vista=null;};
 const alarm=make("p","world-news world-alarm",log),raid=make("button","world-march",log),pack=make("button","world-march",log);pack.type="button";pack.hidden=true;const guard=make("button","world-march",log),aid=make("button","world-march",log);const gift=make("button","world-march world-done",log),bell=make("button","world-march world-bell",log);bell.type="button";bell.hidden=true;bell.onclick=()=>{const f=live.find(f=>f.mine);if(f)pick({battle:f.id});};const follow=make("button","world-march world-follow",log);follow.type="button";follow.hidden=true;follow.onclick=()=>{const key=watching??lost;if(key)watch(key);};guard.type=aid.type=gift.type="button";guard.hidden=aid.hidden=gift.hidden=true;
 head.after(alarm);alarm.setAttribute("role","status");
 const raids=createAlarm({doc,after:head,defend:()=>pick({guard:true}),show:name=>{const p=(world?.players??[]).find(p=>!p.me&&p.name===name&&p.strike?.home===own().home);if(!p)return;glide=watching=null;pick(null);center(along(way(p.home,own().home,true,true),progress(p.strike,clock()).k),near1());}});
 raid.type="button";alarm.hidden=raid.hidden=true;
 let mv=moving.ru,sv=serviceWords("ru"),v=war.ru,b=hunt.ru,f=banner.ru,refusal="";
 const readUntil=reports.until,markRead=reports.mark;
 let snapshot=null,state={},language="ru",t=words.ru,clock=()=>0,world=null,failed=false,loading=false,asked=0,tried=false,closed=false,seen=null;
 const best=()=>marks.light()?1.5:Math.max(2,Math.min(3,win.devicePixelRatio||1));
 let sharp=best(),smooth=0,regained=false,slow=0,everybody=0,homes=[],loaded=null,glide=null,wish=0,view=null,w=0,h=0,dpr=1,frame=0,last=0,dirty=true,picked=null,chosen={},drawn="",update=()=>{},timer=0,land=null,lairs=null,sites=null,forest=null,hills=null,castle=null,army=null;
 const img={},shade={},rims=new Map(),routes=new Map(),halo={};
 // The fights of the moment, the one somebody watches, and a shield that has just thrown an attack back.
 const battles=createBattles();let fights=null,live=[],watched=null,fly=null,heard=0,answered=0,logged=0,reflect=null;
 const shown=()=>!closed&&!root.hidden&&doc.body?.dataset?.view==="map";
 const own=()=>snapshot?.lair?.map??null,march=()=>snapshot?.lair?.army?.march??null,strike=()=>snapshot?.lair?.army?.strike??null,squad=()=>snapshot?.lair?.army?.boss??null,post=()=>snapshot?.lair?.army?.guard??null;
 const denLevel=()=>snapshot?.lair?.buildings?.find(b=>b.id==="den")?.level??1;
 // The list of the map is fresher than the last snapshot, so it warns first.
 const holds=()=>world?.forts?.list??null,holder=()=>holds()?.[0]?.owner?.mine===true,garrison=()=>snapshot?.lair?.army?.fort??null,posts=()=>garrison()?[garrison(),...(snapshot.lair.army.more??[])]:[];
 // Those called home from the palace while the others stay there.
 const walkers=()=>(snapshot?.lair?.army?.parts??[]).map(k=>({f:1,start:k.start,there:k.start,leave:k.start,end:k.end}));
 // Every trip in one form: what for, where to, the times of the server and, for the own ones, how many.
 const tripsOf=(p,sieges)=>[p.march&&{kind:"take",m:p.march,goal:pointOf(p.march.p).cell},p.strike&&{kind:"raid",m:p.strike,goal:p.strike.home,den:true},p.hunt&&{kind:"boss",m:p.hunt,goal:huntCell(p.hunt)},...sieges.filter(x=>x.home===p.home).map(m=>({kind:"fort",m,goal:fortOf(m.f).cell}))].filter(Boolean);
 function trips(){
  const now=clock(),h=own()?.home;if(!Number.isInteger(h))return [];
  const m=march(),k=strike(),b=squad(),g=post(),sieges=(world?.forts?.moving??[]).filter(x=>x.home===h&&x.end>now).map(m=>({m,k:posts().find(k=>(k.w??0)===(m.w??0))})),aid=g&&aidTrip(g),log=own().log??[];
  return [m&&{key:"take",kind:"take",m,goal:pointOf(m.p).cell,sure:m.chance===100,...m},k&&{key:"raid",kind:"raid",m:k,goal:k.home,den:true,n:k.n,units:k.units,loot:log.some(e=>!e.in&&e.won&&e.at>=k.there-1000&&e.at<=k.end&&e.gold+e.wood>0)},
   b&&{key:"boss",kind:"boss",m:b,goal:huntCell(b),n:b.n,units:b.units},...sieges.map(({m,k})=>({key:m.w?"fort"+m.w:"fort",kind:"fort",m,goal:fortOf(m.f).cell,n:k?.n??0,units:k?.units})),
   // Those who stand guard at a clanmate are not on the road.
   aid&&(now<aid.there||aid.end<Infinity)&&{key:"aid",kind:"aid",m:aid,goal:g.home,den:true,n:g.n,units:g.units,name:g.name,...(g.end===undefined?{recall:"guard-back"}:{})},
   ...walkers().map((m,i)=>({key:"part"+i,kind:"fort",m,goal:palace.cell,n:snapshot.lair.army.parts[i].n}))].filter(x=>x&&x.m.end>now);
 }
 const whereOf=x=>along(way(own().home,x.goal,true,!!x.den),progress(x.m,clock()).k),onRoad=x=>!!x&&!progress(x.m,clock()).busy;
 const threatsAt=now=>{const all=new Map((own()?.threats??[]).map(x=>[x.name,x.there]));if(own()?.strikes)for(const p of world?.players??[])if(!p.me&&p.strike?.home===own().home)all.set(p.name,p.strike.there);return [...all].map(([name,there])=>({name,there})).filter(x=>x.there>now).sort((a,b)=>a.there-b.there);};
 const myCrest=()=>(world?.players??[]).find(p=>p.me)?.clan?.crest,crestOf=name=>(world?.players??[]).find(p=>!p.me&&p.name===name)?.clan?.crest;
 const army0=()=>({units:snapshot.lair.army.units.map(u=>u.ready),help:(own()?.guards??[]).reduce((n,g)=>n+(g.there<=clock()?g.n??0:0),0),spy:own()?.spy??null,name:snapshot.character.nickname,crest:myCrest(),crestOf});
 // Who fights now. The server is asked again as soon as it can know how a fight in sight has ended.
 function muster(now){
  live=snapshot&&world?battles.update({...army0(),now,read:answered,players:players(),clan:(world.players.find(p=>p.me)?.clan??world.clan)?.name,log:own()?.log??[],forts:world.forts}):[];
  // The numbers of a fight for the own lair stand in its log, which is read again when the fight has begun.
  const due=live.find(f=>f.def.me&&!f.again&&now>f.at+1500&&!(own()?.log??[]).some(e=>e.in&&e.at===f.at));
  if(due&&Date.now()-logged>8000){logged=Date.now();fresh();}
  // The same when a squad has just come to the palace.
  const gate1=(world?.forts?.list?.[0]?.coming??[]).some(s=>(s.till??s.there)<now&&answered<(s.till??s.there)+6000);
  if((gate1||live.some(f=>f.won===null&&!f.again&&answered<f.at+6000))&&Date.now()-asked>3500)void load();
  return live;
 }
 const bar=createWatchBar({doc,root,zoom:k=>{fly=null;zoom(k,w/2,h/2);},skip:()=>{if(watched)battles.skip(watched,clock());wake();},exit:()=>observe(null),report:()=>{const f=watched;observe(null);if(f)tell(f);},sound:warSound});
 // One smooth move of the camera, only because the player has asked for it; a finger ends it at once.
 function observe(f){
  watched=f;root.classList.toggle("world-watching",!!f);bar.render(f,clock(),language);heard=clock();if(!f){fly=null;tick();wake();return;}
  glide=watching=null;pick(null);chip();const z=Math.max(LEAST,Math.min(f.palace?.62:1.05,w/(f.palace?900:430)));fly={at:0,from:{...view},to:{x:f.x,y:f.y+(f.palace?-20:36)-bar.height()/2/z,z}};if(calm){view={...fly.to};fly=null;clamp();}wake();
 }
 function tell(f){
  if(f.palace){const e=holds()?.[0].log.find(e=>e.at===f.at&&e.report);pick(e?{palaceReport:e}:{cell:palace.cell,kind:"palace",fort:1});return;}
  const at=f.at,name=f.atk.me?f.def.name:f.atk.name,known=(own()?.log??[]).find(e=>e.at===at&&e.in===!f.atk.me);
  pick({report:known??(f.again||{at,name,in:!f.atk.me,won:f.won,n:f.atk.n,...(f.atk.me?{away:true,end:f.back}:{})})});
 }
 function repeat(e){
  const p=e.in?players().find(p=>p.me):players().find(p=>!p.me&&p.name===e.name);if(!p||e.won===null)return null;
  return ()=>{ground0();observe(battles.replay(e,p,clock(),army0()));};
 }
 const clanCrest=name=>holds()?.[0].owner?.name===name?holds()[0].owner.crest:holds()?.[0].coming.find(s=>s.clan?.name===name)?.clan.crest??(world?.players??[]).find(p=>p.clan?.name===name)?.clan.crest??null;
 const triumph=createTriumph({doc,root,report:e=>pick({palaceReport:e}),look:()=>{observe(null);pick(null);view.z=Math.min(view.z,.62);center({x:palace.x,y:keep.y1-120});}});
 // Whoever has taken the palace is greeted when the squads have walked in.
 function cheer(now){
  const e=shown()&&!picked?.choose&&!choosing?triumph.due(holds()?.[0],now):null;if(!e)return;
  const f=live.find(f=>f.palace);if(f&&now<f.start+f.end+4600)return;
  triumph.show(e,{language,crest:holds()[0].owner.crest});
 }
 const ground0=()=>{fights??=createFights({doc,load:loadPic,army});return fights;};
 // The server has refused a raid. When the lair has got its shield meanwhile, the shield is seen to throw the squad back.
 async function thrown(cell){
  const since=clock();if(!shown())open("map");for(let n=0;n<25&&!closed&&answered<=since;n++){void load();await new Promise(f=>win.setTimeout(f,200));}
  if(!shown()||answered<=since)return;const p=(world?.players??[]).find(p=>p.home===cell),up=p?.shield>clock();refusal=up?"shield:reflect":p?.busy?"strike:busy":"";
  if(up){reflect={home:cell,at:clock()};if(warSound.on())play("block");center(heart(cell));}tick();wake();
 }
 // Until when the own lair burns. The list may still show the fire the rain has just put out.
 const RAIN=5000;let rain={of:0,at:0};
 const burning=(seen=(world?.players??[]).find(p=>p.me)?.fire??0)=>{const until=Math.max(own()?.fire??0,seen);return until===rain.of?0:until;};
 function doused(){const r=state?.result;if(r?.haste!=="rain"||rain.r===r)return;rain={r,of:Number(r.command.split(":")[2]),at:clock()};wake();}
 // The own home and march come with every action, so they are fresher than the list.
 function players(){
  const list=(world?.players??[]).filter(p=>!p.me);
  if(Number.isInteger(own()?.home)){const m=march(),k=strike(),h=squad();const {clan,shield=0,fire=0}=(world?.players??[]).find(p=>p.me)??{};list.push({me:true,shield:Math.max(own().shield??0,k?0:shield),fire:burning(fire),...(clan?{clan}:{}),name:snapshot.character.nickname,home:own().home,level:snapshot.lair.buildings.find(b=>b.id==="den")?.level??1,...(m&&m.end>clock()?{march:m}:{}),...(k&&k.end>clock()?{strike:k}:{}),...(h&&h.end>clock()?{hunt:h}:{})});}
  return list;
 }
 // Until when a squad keeps a place busy. After that the place is gone.
 // The cells on the screen, a few more on every side when asked.
 const area0=(more=0)=>{const a=w/2/view.z,b=h/2/view.z,cell=n=>Math.min(SIZE-1,Math.max(0,Math.floor(n/CELL)));return {x0:cell(view.x-a-more*CELL),y0:cell(view.y-b-more*CELL),x1:cell(view.x+a+more*CELL),y1:cell(view.y+b+more*CELL)};};
 const total=()=>(world?.crowd??[]).reduce((a,n)=>a+n,0),openAt=(sector)=>openIn(sector,world.crowd[sector],total());
 // An emptied place stays, dark, until a new one takes its turn.
 const spentAt=id=>{const now=clock();return until(id)?0:world?.closed.find(c=>c[0]===id&&c[1]>now)?.[1]??0;};
 const until=id=>{const now=clock();return players().reduce((n,p)=>p.march?.p===id&&p.march.leave>now?Math.max(n,p.march.leave):n,0);};
 // What stands on the map now: free places of this wave and those with a squad.
 function spots(){
  if(!world||!view||!w)return [];
  const now=clock(),taken=new Set(world.closed.filter(c=>c[1]>now).map(c=>c[0])),busy=new Set(players().filter(p=>p.march?.leave>now).map(p=>p.march.p)),seen=area0(1);
  if(march())taken.add(march().p);
  const occupied=new Set(players().flatMap(p=>blockOf(p.home).cells));
  // Right beside a lair nothing new comes up; a place where a squad works stays until the squad leaves.
  const near1=new Set([...occupied].flatMap(c=>[-1,0,1].flatMap(y=>[-1,0,1].map(x=>c+y*SIZE+x))));
  return [...sectorsIn(seen).flatMap(s=>placesIn(s,now,openAt(s))).filter(p=>!taken.has(p.id)&&!busy.has(p.id)&&!near1.has(p.cell)),...[...busy].map(pointOf),...world.closed.filter(c=>c[1]>now&&!busy.has(c[0])).map(c=>({...pointOf(c[0]),spent:c[1]}))]
   .filter(p=>{const {x,y}=at(p.cell);return !occupied.has(p.cell)&&x>=seen.x0&&x<=seen.x1&&y>=seen.y0&&y<=seen.y1;}).map(p=>({...p,...middle(p.cell)}));
 }
 const wake=()=>{dirty=true;if(!frame&&shown())frame=win.requestAnimationFrame(paint);};
 const loadPic=(name,done)=>{const i=doc.createElement("img");i.decoding="async";i.onload=()=>{if(closed)return;done?.(i);wake();hire();if(!shown()&&land?.ready())warm();};i.src=new URL("./assets/map/"+name+".webp",import.meta.url).href;return i;};
 function pictures(){
  if(land)return;const load=loadPic;
  for(const name of Object.keys(size))if(!isWood(name)&&name!=="mount"&&name!=="lake")img[name]=load(name,i=>{shade[name]=castShadow(doc,i,size[name]);});
  for(const name of ["clash","dome","blaze"])img[name]=load(name);img.bar=load("../ui/bar");load("small",i=>small.land(i));
  hills=createPeaks({doc,load,wake,late:()=>{prepared="";land?.renew();warm();}});land=createLand({doc,load,wake,mirror:createMirror({forest:()=>forest,hills:()=>hills})});sites=createPlaces({doc,load});lairs=createHomes({doc,load});army=createSquads({doc,load});forest=createForest({doc,pic:land.forest});castle=createPalace({doc,load});
  for(const [name,color] of [["fire","#ffa64a55"],["cold","#4aa0c855"],["boss","#ff3a2060"]]){
   const o=halo[name]=doc.createElement("canvas");o.width=o.height=160;const g=o.getContext("2d"),r=g.createRadialGradient(80,80,6,80,80,80);
   r.addColorStop(0,color);r.addColorStop(1,color.slice(0,7)+"00");g.fillStyle=r;g.fillRect(0,0,160,160);
  }
 }
 // The helper that paints the land beside the game; without it the page goes on painting by itself.
 let baker=null,hired=false;
 function hire(){
  if(hired||closed||!land?.ready()||typeof win.Worker!=="function"||typeof win.OffscreenCanvas!=="function")return;
  hired=true;const look=doc.createElement("canvas");look.width=look.height=16;const g=look.getContext("2d",{willReadFrequently:true});
  baker=createBaker({start:()=>new win.Worker(new URL("./map-baker.mjs",import.meta.url),{type:"module"}),ready:()=>land.hire(baker),take:(key,o)=>land.take(key,o),lost:()=>{baker=null;land.hire(null);},asleep:()=>doc.hidden,fine:o=>{g.drawImage(o,0,0,16,16);return looksLikeLand(g.getImageData(0,0,16,16).data);}});
 }
 function clamp(){view.z=Math.min(1.6,Math.max(LEAST,view.z));const a=w/2/view.z,b=h/2/view.z;view.x=Math.min(WORLD-a,Math.max(a,view.x));view.y=Math.min(WORLD-b,Math.max(b,view.y));}
 function center(p,z){view={x:p.x,y:p.y,z:z??view?.z??near1()};if(w)clamp();wake();}
 // The zoom the player likes, but close enough to see a lair.
 const near1=()=>Math.max(.45,view?.z??marks.zoom()??.8);
 function fit(){
  if(!shown())return;
  const nw=root.clientWidth,nh=root.clientHeight;if(!nw||!nh)return;
  const d=mapDensity(nw,nh,win.devicePixelRatio,sharp);
  if(nw!==w||nh!==h||d!==dpr){w=nw;h=nh;dpr=d;canvas.width=w*dpr;canvas.height=h*dpr;}
  if(!view)center(Number.isInteger(own()?.home)?heart(own().home):palace,marks.zoom()??.8);
  clamp();wake();
 }
 function sprite(k,x,y,flip){
  const i=img[k];if(!i?.naturalWidth)return;
  const sw=size[k],sh=sw*i.naturalHeight/i.naturalWidth;
  if(flip){c.save();c.translate(x,0);c.scale(-1,1);c.drawImage(i,-sw/2,y-sh,sw,sh);c.restore();}else c.drawImage(i,x-sw/2,y-sh,sw,sh);
 }
 function shadow(k,x,y){const s=shade[k];if(s)c.drawImage(s.o,x-s.w*.5,y-s.h*.62,s.w,s.h);}
 // The width of a text is measured once; every second it is forgotten, so a font that came late counts too.
 const wide=new Map();
 // A plate of dark metal, its rim in the colour of its side: gold is own, blue a clanmate, red a stranger.
 function rim(color){let o=rims.get(color);if(!o){const i=img.bar;o=doc.createElement("canvas");o.width=i.naturalWidth;o.height=i.naturalHeight;const g=o.getContext("2d");g.drawImage(i,0,0);g.globalCompositeOperation="multiply";g.fillStyle=color;g.fillRect(0,0,o.width,o.height);g.globalCompositeOperation="destination-in";g.drawImage(i,0,0);rims.set(color,o);}return o;}
 const breadth=(text,crest,f)=>{c.font="700 "+14*f+"px Forum,Georgia,serif";if(!wide.has(text))wide.set(text,c.measureText(text).width/f);return (wide.get(text)+(crest?38:28))*f;};
 // The plates of lairs and places give way to each other; how far is worked out only when something changed.
 // Lairs whose plate hangs over their own gate: no guards behind it.
 const raised=new Set();let eased={key:"",by:new Map()};const slid=new Map();
 function plates(list){
  const f=Math.max(1,.85/view.z);
  const key=f+JSON.stringify(list.map(p=>[p.id,p.text,p.y,p.rank]));if(key!==eased.key)eased={key,by:spread(list,3*f)};
  let going=false;if(slid.size>400)slid.clear();
  for(const p of [...list].sort((a,b)=>b.rank-a.rank)){
   const to=eased.by.get(p.id),was=slid.get(p.id)??to,by=Math.abs(to-was)<.6||calm?to:was+(to-was)*.25;slid.set(p.id,by);if(by!==to)going=true;
   tag(p.text,p.x,p.y+by,p.color,p.crest,p.edge);
  }
  return going;
 }
 function tag(text,x,y,color,crest,edge="#ffffff"){
  const f=Math.max(1,.85/view.z),tw=breadth(text,crest,f),H=26*f,L=x-tw/2,T=y-2*f;
  if(img.bar?.naturalWidth){const o=rim(edge),h=o.height,e=24,E=e*H/h;c.drawImage(o,0,0,e,h,L,T,E,H);c.drawImage(o,e,0,o.width-2*e,h,L+E-.5,T,tw-2*E+1,H);c.drawImage(o,o.width-e,0,e,h,L+tw-E,T,E,H);}
  else{c.fillStyle="#14110cd9";c.fillRect(L,T,tw,H);}
  c.fillStyle=color;c.textAlign="center";c.textBaseline="middle";c.fillText(text,x+(crest?5*f:0),y+11.5*f);
  if(crest)paintCrest(c,crest,L-3*f,y-3*f,28*f);
 }
 // At most one new road in a frame: the others wait for the next one.
 let roads=0,pace=32,drift=0,lively=0,plain=marks.light()?2:0,floor=null,asking=false;
 // An experiment for the comparison of two ways to draw the land; it is fetched only when asked for.
 function ground(){
  if(asking||marks.render()!=="webgl")return;
  asking=true;import("./map-gl.mjs").then(m=>{if(!closed)floor=m.createFloor({doc,under:canvas,lost:()=>{floor=null;wake();}});wake();}).catch(()=>{});
 }
 // Squads leave and arrive in front of the walls, never inside them.
 const gate=home=>{const p=heart(home);return {x:p.x,y:p.y+80};};
 const goalOf=(cell,den)=>cell===palace.cell?gateway:BOSS_SPOTS.includes(cell)?{x:middle(cell).x,y:middle(cell).y+175}:den?gate(cell):middle(cell);
 const bossNow=()=>bossAt(bossRound(clock()).n),huntCell=h=>bossCell(bossRound(h.start).n);
 function way(home,cell,now=false,den=false){
  const key=home+"-"+cell;
  if(!routes.has(key)){if(!now&&roads>0){dirty=true;return null;}roads++;if(routes.size>200)routes.clear();const road=route(gate(home),goalOf(cell,den),wallsOf([...new Set([...homes,...players().map(p=>p.home)])].filter(c=>near(c,home)<40||near(c,cell)<40)));routes.set(key,cell===palace.cell?through(road):road);}
  return routes.get(key);
 }
 // Following a squad: only the camera moves. A finger that drags the map ends it.
 let watching=null,lost=null,lift=0;
 // With its card open the squad stands in the free part above it.
 const above=q=>({x:q.x,y:q.y-30+(card.hidden?0:lift/view.z)});
 function chip(){
  const x=trips().find(x=>x.key===(watching??lost)),w=marchWords(language);
  if(!watching&&!onRoad(x))lost=null;follow.hidden=!watching&&!lost;if(follow.hidden)return;
  const text=(watching?"✕ "+w.stop:"👁 "+w.again);if(follow.textContent!==text)follow.textContent=text;follow.dataset.trip=progress(x.m,clock()).back?"back":x.kind;
 }
 function watch(key){glide=null;if(watching===key){watching=null;lost=key;}else{watching=key;lost=null;}chip();tick();wake();}
 // A line above the map leads to its squad and opens the card of it.
 function show(key){const x=trips().find(x=>x.key===key);if(!x)return false;watching=null;glide=null;pick({army:key});center(whereOf(x),near1());center(above(whereOf(x)));return true;}
 const recall=run=>{const w=marchWords(language);confirmPay(doc,{title:w.ask,lines:[w.about],price:0,crystals:0,language,labels:{no:w.no},freeAction:w.call,run});};
 const lord=()=>own()?.boss&&world?.boss?world.boss:null;
 const awake=now=>{const l=lord();return !l||!l.dead&&now<l.until&&l.n===bossRound(now).n;};
 const health=l=>Math.max(l.dead?0:1,Math.ceil(100*(BOSS_HEALTH-l.damage)/BOSS_HEALTH));
 const bossTag=now=>{const l=lord();return !l?t.boss[0]:awake(now)?"❤ "+health(l)+"%":"⏳ "+duration(Math.max(1000,bossRound(now).next-now),t);};
 function paint(stamp){
  frame=0;if(!shown()||doc.hidden||!view||!w||!land)return;
  if(glide){const k=Math.min(3,(stamp-glide.at)/16);if(k>0){view.x-=glide.x*k;view.y-=glide.y*k;glide.x*=.93**k;glide.y*=.93**k;glide.at=stamp;clamp();dirty=true;}if(Math.hypot(glide.x,glide.y)*view.z<.4)glide=null;}
  roads=0;const fighting=muster(clock());
  if(fly){fly.at||=stamp;const k=Math.min(1,(stamp-fly.at)/900),e=k*k*(3-2*k),{from,to}=fly;view.z=from.z*(to.z/from.z)**e;view.x=from.x+(to.x-from.x)*e;view.y=from.y+(to.y-from.y)*e;clamp();dirty=true;if(k>=1)fly=null;}
  if(watching){
   const x=trips().find(x=>x.key===watching);
   // The camera rests as soon as the squad is there or at home.
   if(!onRoad(x)){lost=watching;watching=null;chip();}
   else{const q=above(whereOf(x)),f=1-Math.exp(-Math.min(200,stamp-last)/220),dx=q.x-view.x,dy=q.y-view.y;if(fingers.size<2&&Math.hypot(dx,dy)*view.z>.25){view.x+=dx*f;view.y+=dy*f;clamp();dirty=true;}}
  }
  // Squads walk slowly: thirty pictures a second are plenty, a finger gets all.
  const list=players(),sieges=(world?.forts?.moving??[]).filter(m=>m.end>clock());let moving=false,glow=false;
  if(!dirty&&stamp-last<(calm?1000:pace)){frame=win.requestAnimationFrame(paint);return;}
  // A phone that cannot keep up while the land is moving gets fewer pixels, not fewer trees.
  // The mist and the sparks go first, then extra squad members and flag motion.
  if(dirty&&(fingers.size||glide)&&stamp-last<250){
   const was=sharp;({slow,plain,sharp}=ease({slow,plain,sharp},stamp-last));
   // The first seconds are busy with loading: five smooth seconds under a finger bring the finest dots back, once.
   if(sharp===2&&!plain&&!regained&&best()>2){smooth=stamp-last<20?smooth+1:0;if(smooth>300){regained=true;sharp=best();}}
   if(sharp!==was)fit();
  }
  drift+=Math.min(66,stamp-last);last=stamp;dirty=false;const now=clock();
  const under=floor?.begin(w,h,dpr);if(under){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);}
  c.setTransform(dpr*view.z,0,0,dpr*view.z,dpr*(w/2-view.x*view.z),dpr*(h/2-view.y*view.z));
  if(!under){c.fillStyle="#2b3a26";c.fillRect(0,0,WORLD,WORLD);}
  // While no finger waits the land may take more of every picture.
  if(land.draw(under??c,{...view,w,h,dpr},undefined,fingers.size||glide?5:10))dirty=true;
  if(under)floor?.end();
  // The land of a stronghold wears the colour of its clan.
  const warAt=now,scene=(id,f=fighting.find(f=>f.id===id))=>f&&!phaseOf({...f,dur:f.end},warAt).done?f:null,sceneOf=home=>fighting.find(f=>f.home===home&&!phaseOf({...f,dur:f.end},warAt).over)??null,siege1=fighting.find(f=>f.palace)??null;
  const belt=(edge,color)=>{c.fillStyle=color;c.fillRect(edge*CELL,edge*CELL,(SIZE-2*edge)*CELL,(SIZE-2*edge)*CELL);};
  belt(GREEN,"#c9a23a0c");belt(RED,"#b8322a0e");
  for(const f of holds()??[]){
   const x=GREEN*CELL,y=x,s=(SIZE-2*GREEN)*CELL;
   if(f.owner){c.globalAlpha=.07;c.fillStyle=crestColor(f.owner.crest);c.fillRect(x,y,s,s);c.globalAlpha=1;}
   c.strokeStyle=f.owner?crestColor(f.owner.crest):"#d8c7a055";c.lineWidth=4;c.setLineDash([24,16]);c.strokeRect(x+6,y+6,s-12,s-12);c.setLineDash([]);
  }
  // The edge of every belt, wide enough to be seen from far away.
  for(const [edge,color] of [[GREEN,"#e0c060"],[RED,"#ff7a5c"]]){c.strokeStyle=color+"aa";c.lineWidth=Math.max(6,2/view.z);c.setLineDash([48,28]);c.strokeRect(edge*CELL,edge*CELL,(SIZE-2*edge)*CELL,(SIZE-2*edge)*CELL);c.setLineDash([]);}
  // Nobody settles on the land of the clan war or next to another lair.
  if(choosing){const edge=holder()?RED:GREEN;c.fillStyle="#5a14147a";c.fillRect(edge*CELL,edge*CELL,(SIZE-2*edge)*CELL,(SIZE-2*edge)*CELL);c.fillStyle="#5a14144d";for(const p of list)if(!p.me){const m=heart(p.home);c.fillRect(m.x-CELL,m.y-40-CELL,2*CELL,2*CELL);}}
  const x0=view.x-w/2/view.z-250,x1=view.x+w/2/view.z+250,y0=view.y-h/2/view.z-120,y1=view.y+h/2/view.z+320,on=o=>o.x>x0&&o.x<x1&&o.y>y0&&o.y<y1;
  const dens=list.map(p=>({...p,...heart(p.home),...(q=>({fight:underAttack(p,list,now),shield:q.until,since:q.since}))(shieldOf(p,list,now))})),places=[...spots(),...(holds()?strongholds:[]),bossNow()],items=[],wolves=[],crowd=[...dens,...places.filter(p=>p.id)].filter(on);
  const coveredBySite=siteCover(crowd),attacked=dens.filter(p=>p.fight);
  // Wind and birds: for a phone that keeps up, near enough to be seen, and only while somebody looks at the map.
  if(fingers.size||glide||!lively)lively=stamp;
  const air=!calm&&!plain&&view.z>.3&&stamp-lively<REST,wind=air?Math.min(1,(stamp-lively)/900):0;if(air)glow=true;
  // Water, bridges and mountains. The water runs while somebody looks at the map from near enough.
  const area={x0:x0+80,x1:x1-80,y0:y0+80,y1:y1-240};
  const runs=!calm&&!plain&&stamp-lively<REST;
  if(land.ready()&&drawFlow(c,area,runs?stamp:1400,view.z,!!(fingers.size||glide))&&runs){glow=true;if(view.z>.45)moving=true;}
  if(land.ready())hills.bridges(c,{x0,x1,y0,y1:y1+60},view.z>.4?halo.fire:null,dens);
  const court=holds()&&Math.abs(palace.x-view.x)<=w/2/view.z+665&&Math.abs(palace.y-view.y)<=h/2/view.z+1060;
  for(const s of sectorsIn(area0(2)))for(const n of natureOf(s))if(on(n)&&still(n)&&!(court&&onCourt(n.x,n.y,n.r+(isWood(n.k)?12:0)))&&(view.z>.24||n.r>40)&&!coveredBySite(n)){const tree=isWood(n.k);if(view.z>.24)tree?forest.shadow(c,n):shadow(n.k,n.x,n.y);const thin=attacked.some(p=>hides(n,p));items.push({y:n.y>keep.y0&&n.y>(wallAt(n.x)??WORLD)?Math.max(n.y,keep.y1-109):n.y,f:()=>{const W=size[n.k]*(tree?1.3:1);let hide=0;for(const q of wolves)hide=Math.max(hide,veil(n,W,q));c.globalAlpha=thin?.3:1-.64*hide;if(tree)forest.draw(c,n,view.z*dpr,stamp,wind);else sprite(n.k,n.x,n.y);c.globalAlpha=1;}});}
  for(const p of peaks){
   if(p.x+p.w*.7<x0+250||p.x-p.w*.52>x1-250||p.y+p.w*.1<y0+120||p.y-p.w*.86>y1-320)continue;
   const k=room(p,dens);if(!k)continue;const W=p.w*k,H=tall(p)*k;
   hills.shadow(c,p,k);
   items.push({y:p.y-2,f:()=>{
    const by=q=>Math.abs(q.x-p.x)<W*.46&&q.y<p.y-W*.06&&q.y>p.y-H-10;c.globalAlpha=wolves.some(by)||squads.some(s=>by(s.q))?.42:1;hills.draw(c,p,view.z*dpr,k);c.globalAlpha=1;
    if(p.solid===2)hills.fall(c,p,runs?stamp:1400,plain||view.z<.45,!!(fingers.size||glide));if(!plain&&view.z>.3)hills.veil(c,p,k);
   }});
  }
  for(const p of crowd)if(p.home===undefined)land.patch(c,p.x,p.y+2,118);else land.patch(c,p.x,p.y-40,170,true);
  // The land of a lair is a square of two by two cells, so neighbours stand wall to wall.
  const plot=p=>{const mine=!p.me&&p.clan?.mine,on=p.home===picked?.cell;const x0=p.x-CELL+6,y0=p.y-34-CELL,q=2*CELL-12,e=on?q/2:44;c.strokeStyle=on?"#ffe29a":p.me?"#e8c574":mine?"#7fc0ffcc":"#e0826a99";c.lineWidth=on||p.me?4:3;c.beginPath();for(const [X,Y,i,j] of [[x0,y0,1,1],[x0+q,y0,-1,1],[x0+q,y0+q,-1,-1],[x0,y0+q,1,-1]]){c.moveTo(X+i*e,Y);c.lineTo(X,Y);c.lineTo(X,Y+j*e);}c.stroke();};
  const base=o=>{if(o.cell===picked?.cell){c.strokeStyle="#ffe29a";c.lineWidth=4;c.beginPath();c.ellipse(o.x,o.y+4,size.boss*.56,size.boss*.27,0,0,7);c.stroke();}};
  for(const p of places)if(p.fort){
   if(!court)continue;
   castle.ground(c,calm||plain?0:stamp,plain);
   let o=holds()[0].owner,up=1;glow=true;
   // While they fight the banners of the old holder stay; then they come down and the new ones rise.
   if(siege1){const past=now-siege1.start-siege1.end,same=siege1.before?.name===siege1.after?.name;if(!same){if(past<2100){o=siege1.before;up=past<200?1:Math.max(0,1-(past-200)/1900);}else{o=siege1.after;up=Math.min(1,(past-2100)/2100);}if(calm)up=1;}}
if(picked?.fort){c.strokeStyle="#ffe29a";c.lineWidth=5;c.beginPath();c.ellipse(p.x,keep.y1-300,640,330,0,0,7);c.stroke();}
   items.push({y:keep.y1-110,f:()=>{
    if(!castle.draw(c,view.z*dpr,o?crestColor(o.crest):null))return;
    castle.flag(c,o?crestColor(o.crest):"#a89a80",o?(x,y,s)=>paintCrest(c,o.crest,x,y,s):null,calm?0:stamp,up);
    if(!plain)castle.haze(c,calm?0:stamp);
   }});
  }else if(on(p)&&p.id){
   // Work in a place is seen: the cart runs, the wheel turns. An empty one is dark.
   const busy=!!until(p.id),near=view.z>.45,r=165;if(!p.spent)c.drawImage(halo[p.kind==="vault"||p.kind==="ruins"?"cold":"fire"],p.x-r,p.y-24-r,2*r,2*r);
   sites.shadow(c,p);if(p.cell===picked?.cell)sites.ring(c,p);if(runs&&near){glow=true;if(busy)moving=true;}
   items.push({y:p.y+32,f:()=>sites.draw(c,p,{sharp:view.z*dpr,stamp,live:runs&&near,busy,spent:!!p.spent})});
  }else if(on(p)){
   const shut=!awake(now),r=330;
   if(!shut)c.drawImage(halo.boss,p.x-r,p.y-24-r,2*r,2*r);
   shadow(p.kind,p.x,p.y+40);base(p);
   items.push({y:p.y+32,f:()=>{c.globalAlpha=shut?.5:1;sprite(p.kind,p.x,p.y+40);c.globalAlpha=1;}});
  }
  for(const p of dens)if(on(p)){p.cell=p.home;c.drawImage(halo.fire,p.x-240,p.y-280,480,480);plot(p);const near=view.z>.45,seen=view.z>.3,dome=p.shield>now&&!p.fight,o={sharp:view.z*dpr,stamp,live:runs&&seen,few:!!plain};lairs.shadow(c,p);const hit=p.fight&&sceneOf(p.home);if(hit)drawAlarm(c,img.blaze,p,stamp,calm);if(dome)drawRing(c,p,p.since,now,plain>1||!near?null:calm?0:stamp);
   const wet=p.me&&rain.at?(now-rain.at)/RAIN:1,ends=p.fight&&!hit&&live.find(f=>f.home===p.home&&!f.gone),burns=!hit&&p.fire>now,hot=burns?ends?Math.max(.05,Math.min(1,(now-ends.start-ends.end)/2500)):1:wet<1?Math.max(0,1-wet*1.6):0;if((hot||wet<1)&&view.z>.24)moving=!calm||moving;if(o.live)glow=true;
   items.push({y:p.y+32,f:()=>{lairs.draw(c,p,{...o,burn:hot});if(hot)drawBlaze(c,img.blaze,p,stamp,calm,hot);if(hit&&now-hit.start>hit.end*.66)drawSiege(c,img.blaze,p,stamp,calm||plain>1);if(seen&&!hit&&!ends&&army.ready()&&!raised.has(p.home))lairs.guards(c,p,army,o);if(wet<1&&!calm)drawRain(c,p,stamp,wet);if(dome)drawDome(c,img.dome,p,p.since,now,calm?0:stamp,!calm&&view.z>.4,near&&plain<2);if(reflect?.home===p.home&&now-reflect.at<2600)drawReflect(c,img.dome,p,(now-reflect.at)/2600,stamp,plain>0||calm);}});
   if(p.fight||reflect?.home===p.home&&now-reflect.at<2600)moving=true;else if(dome&&view.z>.4)glow=true;}
  if(picked?.free){const p=heart(picked.cell);c.strokeStyle="#ffe29a";c.lineWidth=4;c.setLineDash([12,10]);c.strokeRect(p.x-122,p.y-162,244,244);c.setLineDash([]);}
  const squads=[],far=view.z<.28,work=new Map();
  // Near enough and in sight a fight is shown in full, three at the most; the others wear only the sign.
  const near0=far?[]:fighting.filter(f=>f.x>x0-150&&f.x<x1+150&&f.y>y0-200&&f.y<y1+(f.palace?300:50)&&!phaseOf({...f,dur:f.end},now).done).sort((a,b)=>(b===watched)-(a===watched)||Math.hypot(a.x-view.x,a.y-view.y)-Math.hypot(b.x-view.x,b.y-view.y)).slice(0,plain?2:4),full=near0.length&&ground0().ready()?near0:[];
  const most=view.z>=.6?plain?5:9:view.z>=.4?3:2;
  for(const p of dens)for(const trip of p.me?trips():tripsOf(p,sieges)){
   const {m,den,kind}=trip,end=goalOf(trip.goal,den);if(now>=m.end)continue;
   // The squad stops before the walls, the line turns to the middle of the lair and goes under it.
   // A road that never crosses the screen costs nothing.
   if(Math.max(p.x,end.x)<x0-500||Math.min(p.x,end.x)>x1+500||Math.max(p.y,end.y)<y0-500||Math.min(p.y,end.y)>y1+500)continue;
   const {k,back,busy}=progress(m,now),safe=m.p&&["mine","wood"].includes(pointOf(m.p).kind);
   const r=way(p.home,trip.goal,p.me,den);if(!r)continue;
   const q=along(r,k),color=ROADS[back?"back":kind],war=kind!=="take"&&kind!=="aid";
   drawRoad(c,r,{from:p,to:end,den,color,back,z:view.z,stamp,mine:p.me,calm,few:plain>1||!p.me&&squads.length>25,view:win,area:{x0,x1,y0,y1}});
   squads.push({p,q,war,color,key:trip.key,stay:kind==="take"&&busy&&!far,...(p.me?{n:trip.n,wait:busy&&m.leave<Infinity?m.leave:0}:{})});
   if(kind==="take"&&busy)work.set(m.p,!!p.me||!!work.get(m.p));
   if(q.x<x0||q.x>x1||q.y<y0-120||q.y>y1){if(!calm&&view.z>.24)glow=true;continue;}
   moving=true;
   if(far){const [q]=packOf(r,k,back,1);items.push({y:WORLD,f:()=>drawMark(c,q,view.z,color,busy)});continue;}
   const n=Math.min(most,plain>1?2:9,p.me?showing(trip.n):3);
   // On the spot of a raid the fight is drawn instead: it begins where the squad has stopped and ends there.
   if(busy&&kind==="raid"){const f=full.find(f=>f.id==="raid."+trip.goal+"."+m.there+"."+p.home);if(f){f.from??=packOf(r,1,false,Math.min(9,p.me?showing(trip.n):3)).sort((a,b)=>a.i-b.i).map(({x,y})=>({x,y}));squads.at(-1).n=0;continue;}}
   if(kind==="fort"&&back&&siege1&&full.includes(siege1)&&Math.hypot(q.x-siege1.x,q.y-siege1.y)<760)continue;
   const fight=busy&&(kind==="boss"||kind==="take"&&!safe),carry=back&&(kind==="take"?safe||trip.sure:!!trip.loot),pose=marchPose(calm,plain,p.clan?.crest);
   for(const q of busy&&kind==="take"&&safe?workOf(r.p.at(-1),n,stamp,calm||plain>1):packOf(r,k,back,n)){
    if(carry&&(q.i>1&&q.i%3===2||n===1))q.sack=true;wolves.push(q);q.id=p.home+(trip.key??kind)+q.i;const last=squads.at(-1);last.low=Math.max(last.low??q.y,q.y);
    if(fight&&q.i!==1){items.push({y:q.y,f:()=>drawAssault(c,img.clash,q,stamp,pose.calm)});continue;}
    items.push({y:q.y,f:()=>{const sink=plain?0:wadeAt(q);if(!sink&&!q.still&&!pose.calm&&!plain&&view.z>.5)drawDust(c,doc,q,stamp);army.draw(c,q,stamp,sink?{...pose,sink}:pose);if(sink&&!calm)drawWade(c,q,stamp);}});
   }
  }
  for(const v of battles.traces(now))if(!far)(fights??ground0()).traces(c,{x:v.x,y:v.y+(v.palace?30:56),...(v.palace?{wide:560}:{})},v.seed,v.a);
  for(const f of full){moving=true;const drawnNow=fights.push(items,c,f,now,stamp,{few:!!plain||view.z<.4,light:plain>1||full.length>2,calm});wolves.push(...drawnNow.spots.map(q=>({...q,id:f.id})));}
  // Guards, lanterns and sparks; the patrol makes way for real squads. It moves smoothly while the phone keeps up.
  if(court){
   const still=calm||plain>1;if(!calm&&!plain&&y0<keep.y1)moving=true;
   items.push(...castle.scene(c,still?1400:stamp,view.z,q=>Math.min(...[...squads.map(s=>s.q),...wolves].map(o=>Math.hypot(o.x-q.x,o.y-q.y)))));
  }
  if(!plain&&!calm&&!far)for(const q of mistIn({x0,x1,y0,y1},drift))if(![...crowd,...squads.map(s=>s.q)].some(o=>Math.abs(o.x-q.x)<q.r+110&&Math.abs(o.y-q.y)<210))items.push({y:q.y+40,f:()=>drawMist(c,doc,q)});
  items.sort((a,b)=>a.y-b.y);for(const i of items)i.f();
  for(const f of fighting){const s=phaseOf({...f,dur:f.end},now);if(s.over||f.x<x0||f.x>x1||f.y<y0||f.y>y1+300)continue;moving=true;if(f.side>0||!f.palace&&f!==fighting.find(o=>o.home===f.home))continue;drawBadge(c,f.x,f.palace?f.y-244:f.y-tallHome(f.level)-58,view.z,s.u,stamp,calm);}
  if(fights)for(const f of full)fights.loot(c,f,now,view.z);
  // Only the watched fight is heard, and only what has happened since the last picture.
  if(watched){const S=fights?.ready()&&live.includes(watched)?fights.plan(watched):null;if(S&&warSound.on()&&now-heard<500)for(const name of soundsOf({...watched,end:watched.end},S,heard-watched.start,now-watched.start))play(name);heard=now;bar.render(watched,now,language);}
  if(air){
   const birds=birdsAt(stamp);if(birds.length){moving=true;c.save();c.setTransform(dpr,0,0,dpr,0,0);drawBirds(c,birds,w,h);c.restore();}
  }
  for(const p of places)if(p.fort&&court){
   const now1=holds()[p.fort-1],f=siege1&&now-siege1.start-siege1.end<2100?{...now1,owner:siege1.before}:now1,foe=f.coming.some(s=>(s.till??s.there)>now&&(f.owner?.mine?!s.clan?.mine:s.clan?.name!==f.owner?.name));
   castle.plate(c,(foe?"⚔️ ":"")+(f.owner?.name??fortWords(language).names[p.fort-1]),f.owner?.crest,f.owner?.mine?"#ffe29a":f.owner?"#ffb3a1":"#e0d3b4",view.z);
  }
  const names=[];
  for(const p of places)if(on(p)&&!p.fort&&!work.get(p.id)&&(p.kind==="boss"||view.z>.55)){const shut=p.id&&(until(p.id)||p.spent);names.push({id:p.id??"boss",rank:4,text:p.kind==="boss"?bossTag(now):shut?"⏳ "+duration(shut-now,t):t.level+" "+p.level,x:p.x,y:p.y+(work.has(p.id)&&!far?152+25*Math.max(1,.85/view.z):44),color:shut?"#b9b09b":p.kind==="boss"?"#ffb3a1":"#e0d3b4"});}
  for(const p of dens)if(on(p)&&(p.me||p.clan?.mine||p.cell===picked?.cell||view.z>.3))names.push({id:p.home,rank:p.me?0:p.cell===picked?.cell?1:p.clan?.mine?2:3,text:(p.fight?"⚔️ ":(p.shield>now?"🛡 ":"")+(p.fire>now?"🔥 ":""))+wolfName(p.name)+" · 🏰 "+p.level,x:p.x,y:p.y+(fighting.some(f=>f.home===p.home)&&!far?-tallHome(p.level)-30:46),color:p.me?"#ffe29a":p.clan?.mine?"#bfe0ff":"#ffcdbf",crest:p.clan?.crest,edge:p.me?"#ffd277":p.clan?.mine?"#79bdff":"#ff8d74"});
  // The rest of the shield of the chosen lair.
  for(const p of dens)if(on(p)&&p.home===picked?.cell&&p.shield>now&&!p.fight)names.push({id:"shield",rank:1,text:"🛡 "+left(p.shield,now),x:p.x,y:p.y+46+30*Math.max(1,.85/view.z),color:"#cfe6ff",crest:0,edge:"#79bdff"});
  {const f=Math.max(1,.85/view.z);for(const p of names){p.w=breadth(p.text,p.crest,f)+(p.crest?6*f:0);p.h=26*f;}}
  const plain0=new Map(names.map(p=>[p.id,p.y]));clearOf(names,dens.filter(on).map(p=>({id:p.home,x:p.x,w:wideHome(p.level),top:p.y-40-tallHome(p.level),tall:tallHome(p.level)})));raised.clear();for(const p of names)if(p.y<plain0.get(p.id)-12)raised.add(p.id);
  if(plates(names))glow=true;
  for(const {p,q,war,stay,low,color} of squads)if(!p.me&&view.z>.5&&!dens.some(o=>Math.hypot(o.x-q.x,o.y-q.y)<150))tag((war?"⚔️ ":"")+wolfName(p.name),q.x,low===undefined?q.y+20:low+8,war?"#ffcdbf":"#e6ecf2",p.clan?.crest,color);
  for(const {q,n,wait,low,color} of squads)if(n)tag("🐺 "+n+(wait?" · "+left(wait,now):""),q.x,far||low===undefined?q.y+20/view.z:low+10,"#fff0c9",0,color);
  pointer();
  const a=area0();small.draw(a.x0,a.y0,a.x1+1,a.y1+1);place.textContent=spell(placeOf(view.x,view.y));
  if(world&&!covered()&&!wish)wish=win.setTimeout(()=>{wish=0;void load();},250);
  pace=moving?32:view.z<.3?100:66;if((moving||glow||glide||dirty)&&!frame)frame=win.requestAnimationFrame(paint);
 }
 // Where the own lair is when it is off the screen: an arrow on the edge and the distance in cells.
 let sign=null;
 function pointer(){
  sign=null;if(!Number.isInteger(own()?.home))return;
  const p=heart(own().home),dx=(p.x-view.x)*view.z,dy=(p.y-view.y)*view.z;
  if(Math.abs(dx)<w/2&&Math.abs(dy)<h/2)return;
  const k=Math.min((w/2-36)/Math.abs(dx||1),(h/2-(dy<0?96:36))/Math.abs(dy||1)),x=w/2+dx*k,y=h/2+dy*k,far=near(own().home,placeOf(view.x,view.y));sign={x,y};
  c.setTransform(dpr,0,0,dpr,dpr*x,dpr*y);c.fillStyle="#14110ce6";c.strokeStyle="#ffe29a";c.lineWidth=2;c.beginPath();c.arc(0,0,20,0,7);c.fill();c.stroke();
  c.save();c.rotate(Math.atan2(dy,dx));c.fillStyle="#ffe29a";c.beginPath();c.moveTo(31,0);c.lineTo(20,-8);c.lineTo(20,8);c.fill();c.restore();
  c.fillStyle="#ffe29a";c.font="700 14px Forum,Georgia,serif";c.textAlign="center";c.textBaseline="middle";c.fillText(String(far),0,1);
 }
 // Has the server answered for everything on the screen?
 const covered=()=>{const a=area0();return !!loaded&&a.x0>=loaded.x0&&a.y0>=loaded.y0&&a.x1<=loaded.x1&&a.y1<=loaded.y1;};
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
  const k=strike();raids(threatsAt(now),now,language);
  raid.hidden=!k;
  if(k){
   const done=k.end<=now;
   raid.classList.toggle("world-done",done);raid.disabled=done&&busy;
   raid.textContent=done?t.collect:v.going+", "+wolfName(k.name)+": "+(now<k.there?t.going+" "+left(k.there,now):now<k.leave?t.there+" "+left(k.leave,now):t.coming+" "+left(k.end,now));
  }
  const h=squad();pack.hidden=!h;
  if(h){
   const done=h.end<=now;
   pack.classList.toggle("world-done",done);pack.disabled=done&&busy;
   pack.textContent=done?b.done:b.going+": "+(now<h.there?t.going+" "+left(h.there,now):now<h.leave?t.there+" "+left(h.leave,now):t.coming+" "+left(h.end,now));
  }
  for(const [b,key] of [[mine,"take"],[raid,"raid"],[pack,"boss"],[guard,"fort"],[aid,"aid"]]){const x=trips().find(x=>x.key.startsWith(key));b.dataset.trip=x&&progress(x.m,now).back?"back":key;}
  const fights1=muster(now).filter(f=>f.mine&&!phaseOf({...f,dur:f.end},now).over);bell.hidden=!fights1.length||!!watched;
  if(fights1.length){const f=fights1[0],bw=battleWords(language),line="⚔️ "+(f.palace?bw.palace:bw.title+": "+wolfName(f.atk.me?f.def.name:f.atk.name))+(fights1.length>1?" · "+fights1.length:"");if(bell.textContent!==line)bell.textContent=line;}
  bar.render(watched,now,language);chip();
  cheer(now);const all=postsAt(posts(),world?.forts),g=firstPost(all,now);guard.hidden=!g;
  if(g){const trip=fortTrip(g.own,g.me,now,language,t);guard.classList.toggle("world-done",trip.done);guard.disabled=trip.done&&busy;guard.textContent=trip.text+(all.length>1?" · 🐺 "+all.length+" / "+FORT.waves:"");}
  const sent=post();aid.hidden=!sent;
  if(sent){const trip=guardTrip(sent,now,language,t);aid.classList.toggle("world-done",trip.done);aid.disabled=trip.done&&busy;aid.textContent=trip.text;}
  gift.hidden=!(world?.forts?.prize>now)||!!snapshot.lair.palace;gift.disabled=busy;count();const won=prizeText(language);if(gift.textContent!==won)gift.textContent=won;
  const warning=fortAlarm(world?.forts,now,language,t);
  alarm.hidden=!warning;if(alarm.textContent!==warning)alarm.textContent=warning;
  const r=state.result;
  const text=failed?t.offline:own()?.home===null&&!refusal?t.settling:back(r)&&seen!==r?r.command==="rally"?b.back+": "+r.dmg+(r.wounded?" · "+b.wounded+": "+r.wounded:""):r.command.startsWith("trophy:")?b.reward+": "+lootText(r.loot,language,true)+(r.dust?" · "+dustText(r.dust,t)+" · 🪶 ×1":""):r.command==="fort-prize"?prizeText(language)+" ✓":r.command==="fort-home"?fortReport(r,language):r.command==="guard-home"?guardReport(r,language):armyMessage(r,language):refusal==="horn"?mv.hornBlocked:refusal==="cell_taken"?mv.taken:refusal==="place_taken"?mv.gone:refusal==="district_full"?mv.crowded:refusal==="strike:busy"?v.busy:refusal==="shield:reflect"?"🛡 "+battleWords(language).reflect:refusal.startsWith("guard:")?guardRefusal(refusal,language):refusal.startsWith("fort:")?fortWords(language)[refusal==="fort:insufficient_energy"?"tiredNow":"refused"]:r?.command?.startsWith("clan-invite:")&&seen!==r?f.sent:r?.command?.startsWith("move:")&&seen!==r?mv.done:["lair_unavailable","insufficient_crystals"].includes(refusal)?mv.refused:clanError(refusal,language);
  news.hidden=!text;if(news.textContent!==text)news.textContent=text;
  update(now);
  // A place that has just appeared or gone is drawn at once, and its card closes.
  const here=spots().map(p=>p.id+(p.spent?"-":"")),stand=here.join();
  if(stand!==standing){standing=stand;wake();}
  if(world&&(world.forts?.moving.length||walkers().some(k=>k.end>clock())||players().some(p=>p.march||p.strike||p.hunt)))wake();
  if(picked?.id&&world&&(picked.spent?now>=picked.spent:!until(picked.id)&&(!isLive(picked.id,now,openAt(sectorOf(pointOf(picked.id).cell)))||world.closed.some(c=>c[0]===picked.id&&c[1]>now)))){picked=null;draw(true);}
 }
 const back=r=>/^horn[qm]?$/.test(r?.haste)||["collect","regroup","rally","fort-home","fort-prize","guard-home"].includes(r?.command)||!!r?.command?.startsWith("trophy:");
 function pick(p){if(p)opened();picked=p;refusal="";if(back(state.result)||/^(clan-invite|move):/.test(state.result?.command??""))seen=state.result;draw(true);wake();}
 // A paid move: free ground answers a tap only while a place is being chosen.
 let choosing=false,standing="";
 const price=()=>snapshot?.lair?.prices?.move??0,ties=()=>[march(),strike(),squad(),garrison(),post(),threatsAt(clock()).length],tied=()=>ties().some(Boolean);
 function choose(){
  if(!Number.isInteger(own()?.home)){open("map");return;}
  open("map");choosing=!tied();center(heart(own().home),near1());pick({choose:true});
 }
 const facing=()=>picked&&!picked.me&&!picked.free&&!picked.choose&&!picked.nav&&!picked.war&&!picked.guard&&!picked.battle&&!picked.report&&!picked.palaceReport&&!picked.id&&!picked.fort&&picked.kind!=="boss"?(world?.players??[]).find(p=>!p.me&&p.home===picked.cell)??null:null;
 function draw(force){
  if(!shown())return;
  const busy=!!(state.busy||state.pending||state.refreshRequired),a=snapshot?.lair?.army,m=march();
  const own1=picked?.army&&trips().find(x=>x.key===picked.army);
  if(picked?.army&&!own1){picked=null;force=true;}
  if(picked?.free){
   if(!moveZone(picked.cell,holder()))picked={war:landOf(picked.cell)};
   else if(tied())picked={choose:true};
  }
  const key=JSON.stringify([picked,own1?.recall,own1?.m,own1&&snapshot?.lair?.haste,language,busy,m?.p,a?.units.map(u=>u.ready),own(),burning()>clock()&&burning(),snapshot?.lair?.haste?.rain,strike()?.home,!!squad(),posts(),a?.parts?.filter(k=>k.end>clock()).length,post(),picked?.fort&&[holds(),world?.forts?.mine,holds()?.[picked.fort-1]?.truce>clock()],picked?.kind==="boss"&&[lord(),awake(clock())],facing(),facing()?.shield>clock(),own()?.calm>clock(),tied(),snapshot?.wallet.crystals,world?.clan,snapshot?.wallet.gold,snapshot?.character.energy,picked?.id&&until(picked.id),picked?.name,picked?.level]);
  // Numbers somebody is typing stay, whatever arrives meanwhile.
  if(!force&&(key===drawn||picked?.nav)){tick();return;}
  drawn=key;update=()=>{};card.hidden=!picked;aside.hidden=!!picked;card.replaceChildren();
  if(!picked?.fort||!holds()||!snapshot)stopVista();
  if(!picked||!snapshot){tick();return;}
  const add=(tag,text,cls,to=card)=>{const n=make(tag,cls,to);if(text!==undefined)n.textContent=text;return n;};
  const button=(text,run,off=false,cls="")=>{const b=add("button",text,cls);b.type="button";b.disabled=off;b.onclick=()=>{if(!b.disabled){b.disabled=true;run();}};return b;};
  const order=async command=>{try{return await act(command);}catch(e){onError(e);}};
  const shut=add("button","✕","world-close");shut.type="button";shut.setAttribute("aria-label",t.close);shut.onclick=()=>{choosing=false;pick(null);};
  const aw=alarmWords(language);
  if(picked.guard){
   const g=post();
   update=defenseCard({add,button,language,units:a.units,names:unitNames(language),wall:snapshot.lair.wall,defense:own().defense,guards:()=>guardList({add,guards:own().guards,now:clock(),language,t}),clan:!!world?.clan?.role,threats:threatsAt,open,
    back:g&&g.end===undefined?()=>{const b=button("🐺 "+marchWords(language).call+": "+wolfName(g.name),()=>{b.disabled=false;recall(()=>{pick(null);void order("guard-back").then(why=>{if(why){refusal="guard:"+why;tick();}void load();});});},busy);return b;}:null});
   tick();return;
  }
  if(picked.battle){
   const f=battles.get(picked.battle);if(!f){picked=null;card.hidden=true;aside.hidden=false;tick();return;}
   update=battleCard({doc,add,button,language,f,now:clock(),snapshot,watch:()=>{ground0();observe(f);},fold:()=>pick(null),place:()=>{if(f.palace){center(palace);pick({cell:palace.cell,kind:"palace",fort:1});return;}const p=players().find(p=>p.home===f.home);pick(p?{cell:p.home,name:p.name,level:p.level,...(p.me?{me:true}:{})}:null);},report:tell});
   tick();return;
  }
  if(picked.palaceReport){
   palaceReport({doc,add,button,language,e:picked.palaceReport,snapshot,crestOf:clanCrest,back:()=>pick({cell:palace.cell,kind:"palace",fort:1})});tick();return;
  }
  if(picked.report){
   const e=(own()?.log??[]).find(e=>e.at===picked.report.at&&!!e.in===!!picked.report.in)??picked.report;update=reportCard({doc,add,button,language,t,e,snapshot,crests:{mine:myCrest(),of:crestOf},again:repeat(e)});tick();return;
  }
  if(own1){
   const x=own1,p=x.m.p&&pointOf(x.m.p),place=x.kind==="take"?t.kinds[p.kind][0]+" · "+t.level+" "+p.level:x.kind==="boss"?t.boss[0]:x.kind==="fort"?fortWords(language).names[0]:wolfName(x.name??strike().name);
   update=marchCard({doc,add,button,language,t,busy,trip:x,place,cell:x.goal,snapshot,progress,watched:()=>watching===x.key,watch:()=>{const key=x.key;watch(key);if(watching===key)pick(null);},run:command=>{pick(null);void order(command).then(why=>{if(why){refusal=/^haste:horn[qm]?:/.test(command)?"horn":"guard:"+why;tick();}void load();});}});
   lift=card.offsetHeight/2||0;tick();return;
  }
  if(picked.nav){
   const to=p=>{glide=watching=null;pick(null);center(p,near1());};
   guideCard({add,button,language,cell:picked.cell,marks,go:cell=>{to(middle(cell));wake();},home:Number.isInteger(own()?.home)?()=>to(heart(own().home)):null,heart:()=>to(palace),redraw:()=>draw(true),light:()=>{plain=marks.light()?2:0;sharp=best();slow=0;fit();wake();},
    share:(text,copied)=>{const whole="📍 "+districtName(world?.district,language)+" · "+text;if(share)share(whole);else void Promise.resolve(win.navigator?.clipboard?.writeText(whole)).then(copied).catch(()=>{});}});
   tick();return;
  }
  if(picked.kind==="boss"){add("h2",t.boss[0],"title-face");if(lord())bossCard(add,button,order,busy);else add("p",t.boss[1]);}
  else if(picked.fort){
   if(!holds()){picked=null;card.hidden=true;tick();return;}
   update=fortCard({doc,add,button,sliders,language,t,now:clock(),busy,fort:holds()[picked.fort-1],forts:world.forts,paid:!!snapshot.lair.palace,posts:posts(),report:e=>pick({palaceReport:e}),home:own().home,army:a,den:denLevel(),energy:snapshot.character.energy,clan:world.clan,open,recall,scout:own().scout,explore:command=>void order(command).then(why=>{if(why){refusal="fort:"+why;tick();}void load();}),pay:o=>confirmPay(doc,{...o,crystals:snapshot.wallet.crystals,language}),
    run:command=>{pick(null);void order(command).then(why=>{if(why){refusal="fort:"+why;tick();}void load();});}});
   vista??=palaceVista(doc,()=>clock(),()=>holds()?.[0],calm);
   vista.attach(card,fortWords(language).names[0]);
  }
  else if(picked.war){
   const fw=fortWords(language),f=holds()?.[picked.war-1];
   add("h2","⚔️ "+fw.land);add("p",fw.noHome);
   if(f)add("p","🏰 "+fw.names[f.id-1]+": "+(f.owner?fw.held+" «"+f.owner.name+"»":fw.nobody)+". "+fw.more,"world-facts");
   if(picked.choosing)add("p",mv.how);
  }
  else if(picked.choose){
   const free=own().moved===false;add("h2",sv.move);add("p",tied()?mv.out+" "+mv.ties.filter((_,i)=>ties()[i]).join("; ")+".":picked.close?mv.close:picked.bad?mv.bad:mv.how);
   if(!tied())add("p",fortWords(language).noHome,"world-facts");
   add("p",sv.cost+": "+(free?sv.free:price()+" 💎 · "+sv.have+": "+snapshot.wallet.crystals+" 💎"),"world-facts");
  }
  else if(picked.me){add("h2",t.mine[0]);add("p","🏰 "+aw.den+": "+picked.level+" · "+looks(language)[lookOf(picked.level)-1],"world-facts");add("p","🐺 "+aw.hero+": "+snapshot.character.level,"world-facts");if(own().defense){const d=defenseSum(own().defense,language);add("p",d.total,"defense-total");for(const text of d.parts)add("p",text,"world-facts");if(d.extra)add("p",d.extra,"march-note");}add("p",t.mine[1]+" 📍 "+spell(own().home));if(own().strikes){raidLog(add);guardList({add,guards:own().guards,now:clock(),language,t});} {const end=burning(),offer=end>clock()&&rainOffer(doc,end,{snapshot,language,run:order,onError});if(offer){const line=add("p","","world-facts");const shield=update;update=n=>{shield(n);line.textContent="🔥 "+sv.burns+" "+left(end,n);};button(offer.label,offer.go,busy);}}
   if(!own().moved){add("p",t.moveOnce);button(sv.pick,()=>choose(),busy);}else if(price())button(sv.move+" · "+price()+" 💎",()=>choose(),busy);button(t.enter,()=>open("home"));}
  else if(picked.free){
   const cell=picked.cell,go=command=>{choosing=false;pick(null);void order(command).then(why=>{if(why){refusal=why;tick();}});};
   add("h2",t.free);
   const lines=[mv.ask,mv.from+": "+spell(own().home),mv.to+": "+spell(cell)],end=[mv.quiet,mv.safe],labels={no:mv.no,yes:mv.yes};
   add("p",mv.to+": "+spell(cell),"world-facts");
   if(!own().moved){
    const b=button(t.move,()=>{b.disabled=false;confirmPay(doc,{title:mv.title,lines:[...lines,mv.gift+" "+price()+" "+mv.crystals+".",...end],price:0,crystals:0,language,labels,freeAction:mv.yes,run:()=>go("move:"+cell)});},busy);
   }
   else{
    const cost=price(),crystals=snapshot.wallet.crystals,poor=crystals<cost;
    add("p",sv.cost+": "+cost+" 💎 · "+sv.have+": "+crystals+" 💎","world-facts");
    const b=button(poor?sv.lack:sv.here+" · "+cost+" 💎",()=>{b.disabled=false;confirmPay(doc,{title:mv.title,lines:[...lines,...end],price:cost,crystals,language,labels,run:()=>go("move:"+cell+":"+cost)});},busy||poor);
   }
  }
  else if(!picked.id){add("h2",wolfName(picked.name));if(worldWolf(picked.name))add("p",worldLabel(language),"world-facts");add("p","🏰 "+aw.den+": "+picked.level+" · "+looks(language)[lookOf(picked.level)-1]+" · 📍 "+spell(picked.cell),"world-facts");if(!own()?.strikes)add("p",t.neighbour);else{kin(add,button,order,busy);
   if(!facing()?.clan?.mine)neighbour(add,button,order,busy);
   else if(own().guards)update=guardCard({add,button,sliders,language,t,now:clock(),busy,cell:picked.cell,level:facing().level,own:post(),home:own().home,army:a,open,recall,
    run:command=>{pick(null);void order(command).then(why=>{if(why){refusal="guard:"+why;tick();}void load();});}});}}
  else{
   const point=pointOf(picked.id),[name,about]=t.kinds[point.kind],units=a?.units??[],ready=units.reduce((n,u)=>n+u.ready,0),closedAt=until(point.id);
   add("h2",name+" · "+t.level+" "+point.level);add("p",about+" 📍 "+spell(point.cell));if(headGold(point)&&!m&&!closedAt)add("p",t.head+": "+headGold(point)+" · "+t.today+": "+own().left.gold,"world-facts");
   if(spentAt(point.id)){const line=add("p","","world-facts");update=now=>{line.textContent=spentWord[language]+" "+left(goneAt(point.id),now);};}
   else if(m)add("p",t.away);
   else if(closedAt)add("p",t.closed);
   else if(ready<MIN_MARCH){add("p",t.few+": "+ready+" / "+MIN_MARCH);button(t.hire,()=>open("barracks"));}
   else{
    const facts=add("p","","world-facts"),loot=add("p","","world-facts"),bag=Object.keys(KINDS[point.kind].materials).length?add("p","","world-facts"):null,fades=add("p","","world-facts");
    update=now=>{fades.textContent=t.fades+" "+left(goneAt(point.id),now);if(bag){const ore=point.kind==="mine",kept=own().left,n=ore?kept.ore??kept.items:kept.items;bag.textContent="🎒 "+t.bag[ore?0:1]+" "+n+" / "+(ore?DAILY.ore:DAILY.items)+(n?"":" · "+t.bag[2]+" "+left(nextDay(now),now));}};
    const team=sliders(add,units,()=>count());
    const send=button("",()=>{const sent=team.order();pick(null);void order("march:"+point.id+":"+sent).then(why=>{if(why){refusal=why;tick();void load();}});},false,"world-send");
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
   rows:()=>rows.map(r=>({...r.u,n:value(r.u.id)})),power(bonus){return squadOf(this.rows(),bonus);},order:()=>units.map(u=>value(u.id)).join(".")};
 }
 const since=(at,now)=>now-at<60000?v.now:duration(now-at,t)+" "+v.ago;
 function myShield(now){
  const list=players(),me=list.find(p=>p.me);
  return me?shieldOf(me,list,now).until:0;
 }
 function raidLog(add){
  const now=clock(),{log}=own();
  add("p",v.safe,"world-facts");
  const timerLine=add("p","","world-facts");
  update=time=>{
   const until=myShield(time);
   timerLine.hidden=until<=time;
   timerLine.textContent=timerLine.hidden?"":"🛡 "+v.mine+" "+left(until,time);
  };
  if(!log.length)return;
  const box=add("p","","world-facts");add("b",v.logs,"",box);
  const see=(line,e)=>{const b=make("button","world-log-see",line);b.type="button";b.textContent="📜 "+battleWords(language).report;b.onclick=()=>pick({report:e});};
  for(const e of log)see(add("span",(e.in?(e.won?"🔥 ":"🛡 ")+wolfName(e.name)+": "+(e.won?v.hitWon:v.hitLost):(e.won?"🏆 ":"💢 ")+wolfName(e.name)+": "+(e.won?v.weWon:v.weLost))+(!e.in&&e.won&&!e.gold&&!e.wood?" · "+v.weNone:"")+(e.gold?" · 💰 "+(e.in?"−":"+")+e.gold:"")+(e.wood?" · "+v.taken+" "+(e.in?"−":"+")+e.wood:"")+(e.in&&e.foes?" · 🐺 "+v.foes+": "+e.foes+" · ⚔️ "+v.foeAttack+" "+e.attack+" · 🛡 "+v.ownDefense+" "+e.defense:"")+(e.edge||e.held?" · 🏹 "+rangeNames(language)[2]+" "+[e.edge,e.held].filter(Boolean).map(n=>"+"+n).join(" / "):"")+(e.traps?" · 🪤 "+v.traps+" "+e.traps:"")+(e.hurt?" · "+v.hurt+" "+e.hurt:"")+(e.dead?" · ☠️ "+v.dead+" "+e.dead:"")+helpNote(e.help,language)+" · "+since(e.at,now),"world-log-line",box),e);
  markRead(Math.max(...log.map(e=>e.at)));
 }
 // Whose banner flies over this lair, and an invitation from those who may send it.
 function kin(add,button,order,busy){
  if(!world?.clan)return;
  const clan=facing()?.clan,cell=picked.cell,line=add("p","","world-facts world-clan");
  if(clan)line.append(crestNode(doc,clan.crest));
  add("span",clan?f.clan+" «"+clan.name+"»":f.none,"",line);
  if(clan?.mine){
   add("p",f.mate);
   if(!tied()&&(!own().moved||price())){
    const others=world.players.filter(p=>!p.me).map(p=>p.home);
    const slots=sideHomes(cell,others,holder(),new Set(spots().map(p=>p.cell))).map(c=>c!==null&&good(c)?c:null);
    add("p",sv.move,"world-facts");
    const row=add("div",undefined,"world-two");
    slots.forEach((home,i)=>{
     const arrow=["↑","↓","←","→"][i];
     row.append(button(arrow+(home===null?"":" "+spell(home)),()=>pick({cell:home,free:true}),busy||home===null||home===own().home));
    });
   }
  }
  else if(!clan&&["leader","officer"].includes(world.clan.role))button(f.call,()=>{pick(null);void order("clan-invite:"+cell).then(why=>{refusal=why??"";tick();});},busy);
 }
 function neighbour(add,button,order,busy){
  const now=clock(),p=facing(),a=snapshot.lair.army,cell=picked.cell,target={level:p?.level??picked.level,shield:p?.shield??0,busy:!!p?.busy},block=strikeBlock(denLevel(),target,now);
  const line=add("p","");update=time=>{line.textContent=block?v[block]+(block==="shield"?" "+left(target.shield,time):""):v.open;};
  if(["own","young","weak"].includes(block))return;
  const spy=own().spy?.home===cell?own().spy:null;
  if(spy){
   const names=unitNames(language);
   add("p","👁 "+v.seen+" ("+since(spy.at,now)+"): "+v.power+" "+spy.defense+(spy.traps?" · 🪤 "+v.traps+" "+spy.traps:"")+(spy.help?" · 🤝 "+spy.help:"")+" · "+v.wood+" "+spy.wood,"world-facts");
   add("p",v.units+": "+a.units.map((u,i)=>i<3||spy.units[i]?names[u.id]+" "+spy.units[i]:"").filter(Boolean).join(" · "),"world-facts");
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
  const facts=add("p","","world-facts"),team=sliders(add,a.units,()=>count()),odds=add("p","","world-facts"),risk=add("p","","world-facts");
  scout();
  const send=button("",()=>{const units=team.order();pick(null);void order("strike:"+cell+":"+units).then(why=>{if(why)void thrown(cell);});},false,"world-send"),road=strikeWalk(own().home,cell);
  const count=()=>{
   const n=team.show(),power=team.power(a.bonus),tired=snapshot.character.energy<STRIKE.energy,lame=caught(n,spy?.traps??0);
   // Raiders of the squad count more against the fangs at home, raiders at home against the fangs of the squad.
   const {force,edge,held}=forecast(team.rows(),power.attack,spy);odds.textContent=oddsText(language,force,spy?.defense,0,edge,held);
   risk.textContent="☠️ "+v.risk+" "+fallen(strikeHurt(n,false,lame),false)+", "+v.ifWon+" "+fallen(strikeHurt(n,true,lame),true)+".";
   const load=strikeLoad(uncaught(power.carry,n,lame));
   facts.textContent=v.path+" "+duration(road,t)+" · "+t.loot+": 💰 ≤30%, 🪵 ≤30% · "+v.limit+" "+load+" · "+t.energy+" −"+STRIKE.energy+(myShield(now)>now?" · "+v.lose:"");
   send.disabled=busy||n<MIN_MARCH||tired;send.textContent=tired?t.tired:n<MIN_MARCH?t.few+": "+n+" / "+MIN_MARCH:v.attack+" · "+t.back+" "+duration(2*road+STRIKE.fight,t);
  };
  count();
 }
 function bossCard(add,button,order,busy){
  const now=clock(),l=lord(),a=snapshot.lair.army,up=awake(now),next=l.n===bossRound(now).n?l.next:bossRound(now).next,road=moonRoad(walk(own().home,bossNow().cell),now);
  add("p",up?b.about:l.dead?b.fallen:b.gone);
  const time=add("p","","world-facts");update=n=>{time.textContent=(up?b.left:b.wakes)+" "+left(up?l.until:next,n)+" · "+b.hunters+": "+l.hunters;};
  if(up){
   const bar=add("progress",undefined,"world-health"),rest=BOSS_HEALTH-l.damage;bar.max=BOSS_HEALTH;bar.value=rest;bar.setAttribute("aria-label",b.health);
   add("p","❤ "+rest+" / "+BOSS_HEALTH+" · "+b.stage+" "+l.stage+" / "+BOSS.stages.length,"world-facts");
  }
  if(l.top.length)add("p",b.top+": "+l.top.map((x,i)=>i+1+". "+(x.me?b.you:wolfName(x.name))+" "+x.dmg).join(" · "),"world-facts");
  if(l.reward){
   add("p","🏆 "+b.reward+" ("+b.stage+" "+l.reward.stage+" / "+BOSS.stages.length+"): "+lootText(bossReward(l.reward.stage,l.reward.own),language,true)+(snapshot.lair.dust?" · "+dustText(bossDust(l.reward.stage),t)+" · 🪶 ×1":""));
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
  // The page asks for the screen and one step around it, and for all lairs now and then.
  const area=view&&w?area0(8):null,all=Date.now()-everybody>EVERYBODY;
  if(!area){loading=false;asked=0;return;}
  try{
   const next=await read([area.x0,area.y0,area.x1,area.y1].join(".")+(all?":all":""));if(closed)return;
   world=next;answered=clock();loaded=area;failed=false;if(next.homes){if(next.homes.join()!==homes.join())routes.clear();homes=next.homes;everybody=Date.now();}
   small.base({homes,mates:next.mates,own:own()?.home,forts:holds()});
  }
  catch(e){if(closed)return;if(e?.message==="authentication_required")onError(e);else failed=true;}
  finally{loading=false;if(!closed){if(!card.querySelector("input:active,button:active"))draw();wake();}}
 }
 // A new player gets a home the first time the map is opened, once per visit.
 function settle(){
  if(tried||!shown()||own()?.home!==null||state.busy||state.pending||state.refreshRequired)return;
  tried=true;void Promise.resolve(act("settle")).then(why=>{if(why){refusal=why;tick();}}).catch(onError);
 }
 // Warm just the opening viewport during idle time in camp. No world
 // requests, player actions or hidden animation loop are needed.
 let pending=null,prepared="";
 const idle=typeof win.requestIdleCallback==="function"&&typeof win.cancelIdleCallback==="function";
 function stopWarm(){
  if(pending===null)return;
  if(idle)win.cancelIdleCallback(pending);else win.clearTimeout(pending);
  pending=null;
 }
 function warm(){
  const home=own()?.home;
  if(pending!==null||closed||doc.hidden||view||doc.body?.dataset?.view!=="home"||!Number.isInteger(home)||win.navigator?.connection?.saveData)return;
  const run=()=>{
   pending=null;
   if(closed||doc.hidden||view||doc.body?.dataset?.view!=="home"||own()?.home!==home)return;
   pictures();
   if(!land.ready())return;
   const camp=doc.getElementById("camp"),w=camp?.clientWidth||win.innerWidth,h=camp?.clientHeight||win.innerHeight;
   if(!w||!h)return;
   const z=marks.zoom()??.8,dpr=mapDensity(w,h,win.devicePixelRatio,sharp),key=[home,w,h,z,dpr].join();
   if(prepared===key)return;
   const p=heart(home),a=w/2/z,b=h/2/z;
   if(land.prepare({x:Math.min(WORLD-a,Math.max(a,p.x)),y:Math.min(WORLD-b,Math.max(b,p.y)),w,h,z,dpr}))warm();
   else prepared=key;
  };
  pending=idle?win.requestIdleCallback(run,{timeout:350}):win.setTimeout(run,32);
 }
 function enter(){
  root.hidden=doc.body?.dataset?.view!=="map"||!own();
  if(!shown()){stopVista();picked=glide=watching=lost=null;choosing=false;if(watched)observe(null);clearInterval(timer);timer=0;floor?.rest();warm();return;}
  stopWarm();pictures();ground();fit();settle();
  if(!timer){timer=setInterval(()=>{if(Date.now()-asked>=RELOAD)void load();wide.clear();tick();},1000);void load();}
  draw();wake();seek();
 }
 target.onclick=()=>{if(Number.isInteger(own()?.home)){glide=watching=null;center(heart(own().home),near1());pick({cell:own().home,me:true,level:players().at(-1).level});}};
 mine.onclick=()=>{
  const m=march();if(!m)return;
  if(m.end<=clock()){mine.disabled=true;void Promise.resolve(act("collect")).catch(onError);return;}
  show("take");
 };
 raid.onclick=()=>{
  const k=strike();if(!k)return;
  if(k.end<=clock()){raid.disabled=true;void Promise.resolve(act("regroup")).catch(onError);return;}
  show("raid");
 };
 pack.onclick=()=>{
  const h=squad();if(!h)return;
  if(h.end<=clock()){pack.disabled=true;void Promise.resolve(act("rally")).catch(onError);return;}
  show("boss");
 };
 guard.onclick=()=>{
  const g=firstPost(postsAt(posts(),world?.forts),clock());if(!g)return;const me=g.me;
  if(me?.phase==="back"&&me.at<=clock()){guard.disabled=true;void Promise.resolve(act("fort-home")).then(why=>{if(why){refusal="fort:"+why;tick();}}).catch(onError);return;}
  if(show(g.own.w?"fort"+g.own.w:"fort"))return;
  const p=strongholds[g.own.f-1];center(p);if(holds())pick(p);
 };
 gift.onclick=()=>{gift.disabled=true;void Promise.resolve(act("fort-prize")).then(why=>{if(why){refusal="fort:"+why;tick();}}).catch(onError);};
 aid.onclick=()=>{
  const g=post();if(!g)return;
  if(g.end<=clock()){aid.disabled=true;void Promise.resolve(act("guard-home")).then(why=>{if(why){refusal="guard:"+why;tick();}}).catch(onError);return;}
  if(show("aid"))return;
  const p=(world?.players??[]).find(p=>p.home===g.home);center(heart(g.home),near1());if(p)pick({cell:p.home,name:p.name,level:p.level});
 };
 place.onclick=()=>pick({nav:true,cell:picked?.cell??placeOf(view.x,view.y)});
 const fingers=new Map();let moved=0,gap=0,speed=null;
 function zoom(k,x,y){const X=view.x+(x-w/2)/view.z,Y=view.y+(y-h/2)/view.z;view.z*=k;clamp();view.x=X-(x-w/2)/view.z;view.y=Y-(y-h/2)/view.z;clamp();wake();}
 // The canvas does not move under a finger: its place is asked for when a touch begins, not at every step of it.
 let box=null;
 const spot=e=>{if(!box||e.type!=="pointermove")box=canvas.getBoundingClientRect();const b=box;return [e.clientX-b.left,e.clientY-b.top];};
 canvas.onpointerdown=e=>{try{canvas.setPointerCapture(e.pointerId);}catch{}fingers.set(e.pointerId,spot(e));moved=fingers.size===1?0:Infinity;gap=0;glide=speed=fly=null;};
 canvas.onpointermove=e=>{
  const was=fingers.get(e.pointerId);if(!was||!view)return;
  const now=spot(e);fingers.set(e.pointerId,now);
  if(fingers.size===1){moved+=Math.hypot(now[0]-was[0],now[1]-was[1]);if(moved>8){if(watching){lost=watching;watching=null;chip();}view.x-=(now[0]-was[0])/view.z;view.y-=(now[1]-was[1])/view.z;clamp();wake();const t0=win.performance.now(),d=Math.max(1,t0-(speed?.at??t0-16)),mix=(a,b)=>a*.4+b*.6;speed={at:t0,x:mix(speed?.x??0,(now[0]-was[0])/d*16),y:mix(speed?.y??0,(now[1]-was[1])/d*16)};}}
  else{const [a,b]=[...fingers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)zoom(d/gap,(a[0]+b[0])/2,(a[1]+b[1])/2);gap=d;}
 };
 canvas.addEventListener("touchend",e=>{if(e.cancelable)e.preventDefault();},{passive:false});
 canvas.onpointercancel=e=>{fingers.delete(e.pointerId);gap=0;};
 canvas.onpointerup=e=>{
  const known=fingers.delete(e.pointerId);gap=0;
  if(view&&!fingers.size)marks.keepZoom(view.z);
  // The land keeps rolling a little after a quick push.
  if(known&&moved>8&&moved<Infinity&&view&&speed&&!calm&&win.performance.now()-speed.at<60&&Math.hypot(speed.x,speed.y)>4){const top=Math.min(1,50/Math.hypot(speed.x,speed.y));glide={x:speed.x*top/view.z,y:speed.y*top/view.z,at:win.performance.now()};wake();}
  if(!known||moved>8||!view)return;
  const [px,py]=spot(e);
  if(sign&&Math.hypot(px-sign.x,py-sign.y)<28){center(heart(own().home),near1());return;}
  const x=view.x+(px-w/2)/view.z,y=view.y+(py-h/2)/view.z;
  // A fight under the finger opens its panel.
  const war1=choosing||watched?null:live.filter(f=>!phaseOf({...f,dur:f.end},clock()).done).map(f=>({f,d:Math.hypot(x-f.x,y-(f.y+(f.palace?70:70)))})).filter(({f,d})=>d<(f.palace?330:150)||Math.hypot(x-f.x,y-(f.palace?f.y-244:f.y-tallHome(f.level)-58))<Math.max(40,28/view.z)).sort((a,b)=>a.d-b.d)[0];
  if(war1){pick({battle:war1.f.id});return;}
  if(watched)return;
  // An own squad under the finger opens its card.
  const reach=Math.max(56,26/view.z),mineAt=choosing?null:trips().filter(onRoad).map(o=>({key:o.key,q:whereOf(o)})).map(({key,q})=>({key,d:Math.hypot(q.x-x,q.y-36-y)})).sort((a,b)=>a.d-b.d)[0];
  if(mineAt?.d<reach){pick({army:mineAt.key});return;}
  const things=[...[...spots(),...(holds()?strongholds:[]),bossNow()].map(p=>({...p,s:p.id?wideOf(p):size[p.kind]??1152})),...players().map(p=>({...heart(p.home),cell:p.home,name:p.name,level:p.level,...(p.me?{me:true}:{}),s:wideHome(p.level),up:tallHome(p.level)}))];
  // While a new place is being chosen, free land behind a tall neighbour can be tapped too.
  const cell=placeOf(x,y),others=(world?.players??[]).filter(p=>!p.me).map(p=>p.home);
  const target=movePick(cell,others,{blocked:new Set(things.filter(p=>p.id).map(p=>p.cell)),mates:(world?.mates??[]).map(p=>p.home),holder:holder(),choosing,first:own()?.moved===false,tied:tied()});
  if(choosing&&target?.free&&!blockOf(own().home).cells.includes(cell)&&!things.some(p=>p.id&&p.cell===cell)){pick(target);return;}
  const hit=things.filter(p=>Math.abs(p.x-x)<p.s*.5&&(p.fort?y<keep.y1&&y>p.y-520:y<p.y+66&&y>p.y+40-(p.up?p.up*.9+30:p.s*.85))).sort((a,b)=>!!b.id-!!a.id||b.y-a.y)[0];
  if(hit){const {cell,id,kind,name,level,me,fort,spent}=hit;pick({cell,id,kind,name,level,me,...(spent?{spent}:{}),...(fort?{fort}:{})});return;}
  pick(target);
 };
 canvas.addEventListener("wheel",e=>{if(!view)return;e.preventDefault();const [x,y]=spot(e);zoom(Math.exp(-e.deltaY*.0015),x,y);},{passive:false});
 // The arrows of a keyboard, see desk.mjs.
 const steer=e=>{const {x=0,y=0,zoom:by}=e.detail??{};if(!view||closed||watched)return;glide=null;if(by){zoom(by,w/2,h/2);marks.keepZoom(view.z);}else{view.x+=x/view.z;view.y+=y/view.z;clamp();wake();}};
 root.addEventListener("map-move",steer);
 const resized=win.ResizeObserver?new win.ResizeObserver(fit):null;resized?.observe(root);
 // A wolf chosen in the camp: the map opens right above its lair.
 let wanted=null;
 const seek=()=>{if(!wanted||!view||!shown())return;const p=wanted;wanted=null;center((p.id?middle:heart)(p.cell),near1());pick(p);};
 const wakeUp=()=>{if(doc.hidden)stopWarm();else if(shown()){void load();wake();}else warm();};
 doc.addEventListener("clan-view",enter);doc.addEventListener("visibilitychange",wakeUp);
 return Object.freeze({
  render(next){
   const before=state.result,home=own()?.home;
   ({snapshot,state,language,now:clock}=next);t=words[language]??words.ru;v=war[language]??war.ru;mv=moving[language]??moving.ru;sv=serviceWords(language);b=hunt[language]??hunt.ru;f=banner[language]??banner.ru;
   const zone=districtName(world?.district,language);canvas.setAttribute("aria-label",t.land+". "+zone);area.textContent=zone+" · "+t.heart;place.setAttribute("aria-label",guideWords(language).where);tidy();quiet();target.setAttribute("aria-label",t.home);
   doused();enter();if(!shown())return;
   if(own()?.home!==home&&Number.isInteger(own()?.home)){center(heart(own().home),near1());everybody=0;}
   if(state.result&&state.result!==before)void load();
  },
  choose,
  look(p){wanted=p;open("map");seek();},
  close(){stopWarm();stopVista();closed=true;root.removeEventListener("map-move",steer);battles.clear();fights?.close();bar.close();floor?.close();baker?.close();clearInterval(timer);win.clearTimeout(wish);win.cancelAnimationFrame(frame);resized?.disconnect();doc.removeEventListener("clan-view",enter);doc.removeEventListener("visibilitychange",wakeUp);root.hidden=true;root.replaceChildren();}
 });
}
