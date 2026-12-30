import {MEMORIES} from "./fire-world.mjs";
import {armyNames} from "./army-view.mjs";
import {names as bossNames} from "./boss-names.mjs";
import {materialName} from "./materials.mjs";
// Two quiet pages of the camp fire: what this wolf has lived through and what
// is new in the clan. They only read; nothing here is rewarded. The texts never
// assume whether the player is a wolf or a she-wolf.
const FRESH=20000,bosses=["forest_guardian","blood_fang","cursed_werewolf","ancient_alpha","dark_lord"];
const words={
 ru:{past:"Воспоминания волка",pastNote:"Что уже пройдено и когда",voices:"Голоса стаи",voicesNote:"Что нового у соклановцев",wait:"Огонь вспоминает…",fail:"Не удалось расслышать. Проверь связь.",again:"Попробовать ещё раз",back:"Назад",long:"Когда-то давно",tap:"Нажми на воспоминание, чтобы его прочитать.",
  empty:"Пока огню нечего рассказать. Первое воспоминание появится после удачной охоты.",ahead:"Ещё впереди",unsure:"До этого дня костёр не вёл записей, поэтому раньше тоже могло случиться такое же.",
  names:{hunt:"Первая удачная охота",den:"Первое улучшение логова",leader:"Первый командир",raid:"Первая удачная вылазка",boss:"Первый побеждённый босс",clan:"Своя стая",world:"Победа над мировым боссом"},later:{raid:"Удачная вылазка"},
  tales:{hunt:"Первая добыча. С того дня лес знает твой шаг.",den:"Логово стало крепче. Внутри теперь теплее, а ветер ищет щели в другом месте.",leader:"К отряду присоединился командир. Теперь воинам есть за кем идти.",raid:"Отряд вернулся с победой и добычей. У огня в тот вечер было тесно.",boss:"Большой зверь пал. О таком у костра рассказывают долго.",clan:"Теперь на твой вой есть кому ответить.",world:"Его брали всем миром, и в этой победе есть доля твоего отряда."},
  detail:{leader:"Командир",raid:"Место",boss:"Босс",clan:"Стая"},
  alone:"У этого костра пока слышно только тебя. Вступи в стаю, и сюда долетят голоса её волков.",find:"Найти стаю",visit:"Открыть клан",quiet:"В стае пока тихо. Новости появятся здесь.",
  told:{founded:"Стая основана",joined:"Теперь в стае",left:"Больше не в стае",lead:"Теперь вожак стаи",gift:"Дар в казну",den:"Логово улучшено, уровень",leader:"Новый командир",raid:"Удачная вылазка",beast:"Побеждён босс",world:"Доля в победе над мировым боссом"},gold:"Золото",wood:"Дерево"},
 uk:{past:"Спогади вовка",pastNote:"Що вже пройдено і коли",voices:"Голоси зграї",voicesNote:"Що нового в соклановців",wait:"Вогонь пригадує…",fail:"Не вдалося розчути. Перевір зв’язок.",again:"Спробувати ще раз",back:"Назад",long:"Колись давно",tap:"Торкнись спогаду, щоб його прочитати.",
  empty:"Поки вогню нічого розповісти. Перший спогад з’явиться після вдалого полювання.",ahead:"Ще попереду",unsure:"До цього дня багаття не вело записів, тому раніше теж могло статися таке саме.",
  names:{hunt:"Перше вдале полювання",den:"Перше покращення лігва",leader:"Перший командир",raid:"Перша вдала вилазка",boss:"Перший переможений бос",clan:"Своя зграя",world:"Перемога над світовим босом"},later:{raid:"Вдала вилазка"},
  tales:{hunt:"Перша здобич. З того дня ліс знає твій крок.",den:"Лігво стало міцнішим. Усередині тепер тепліше, а вітер шукає щілини деінде.",leader:"До загону приєднався командир. Тепер воїнам є за ким іти.",raid:"Загін повернувся з перемогою і здобиччю. Біля вогню того вечора було тісно.",boss:"Великий звір упав. Про таке біля багаття розповідають довго.",clan:"Тепер на твоє виття є кому відповісти.",world:"Його долали всім світом, і в цій перемозі є частка твого загону."},
  detail:{leader:"Командир",raid:"Місце",boss:"Бос",clan:"Зграя"},
  alone:"Біля цього багаття поки чути лише тебе. Вступи до зграї, і сюди долетять голоси її вовків.",find:"Знайти зграю",visit:"Відкрити клан",quiet:"У зграї поки тихо. Новини з’являться тут.",
  told:{founded:"Зграю засновано",joined:"Тепер у зграї",left:"Більше не у зграї",lead:"Тепер ватажок зграї",gift:"Дар у скарбницю",den:"Лігво покращено, рівень",leader:"Новий командир",raid:"Вдала вилазка",beast:"Переможено боса",world:"Частка в перемозі над світовим босом"},gold:"Золото",wood:"Деревина"},
 en:{past:"Memories of the wolf",pastNote:"What lies behind you, and when",voices:"Voices of the pack",voicesNote:"What is new with your clanmates",wait:"The fire is remembering…",fail:"Could not hear a thing. Check your connection.",again:"Try again",back:"Back",long:"Long ago",tap:"Tap a memory to read it.",
  empty:"The fire has nothing to tell yet. The first memory comes with your first successful hunt.",ahead:"Still ahead",unsure:"The fire kept no records before that day, so it may have happened earlier too.",
  names:{hunt:"First successful hunt",den:"First upgrade of the den",leader:"First commander",raid:"First successful raid",boss:"First boss defeated",clan:"A pack of your own",world:"Victory over the world boss"},later:{raid:"Successful raid"},
  tales:{hunt:"The first prey. The forest has known your step ever since.",den:"The den grew stronger. It is warmer inside, and the wind looks for cracks elsewhere.",leader:"A commander joined the squad. Now the warriors have someone to follow.",raid:"The squad came home with victory and loot. It was crowded by the fire that night.",boss:"A great beast has fallen. Such tales are told by the fire for a long time.",clan:"Now there is someone to answer your howl.",world:"The whole world hunted it, and your squad has a share in this victory."},
  detail:{leader:"Commander",raid:"Place",boss:"Boss",clan:"Pack"},
  alone:"Only you can be heard by this fire so far. Join a pack and the voices of its wolves will reach you here.",find:"Find a pack",visit:"Open the clan",quiet:"The pack is quiet for now. News will appear here.",
  told:{founded:"The pack was founded",joined:"Now in the pack",left:"No longer in the pack",lead:"Now leads the pack",gift:"A gift to the treasury",den:"Den upgraded, level",leader:"New commander",raid:"Successful raid",beast:"Boss defeated",world:"A share in the victory over the world boss"},gold:"Gold",wood:"Wood"},
 ar:{past:"ذكريات الذئب",pastNote:"دربك والوقت",voices:"صوت القطيع",voicesNote:"جديد أبناء العشيرة",wait:"النار تتذكر...",fail:"لا يُسمع شيء. تحقق من الاتصال.",again:"حاول مجددًا",back:"رجوع",long:"منذ زمن بعيد",tap:"المس ذكرى لتقرأها.",
  empty:"ليس لدى النار ما ترويه بعد. ستظهر أول ذكرى بعد أول صيد ناجح.",ahead:"ما زال أمامك",unsure:"لم تكن النار تسجل قبل ذلك اليوم، فربما حدث هذا أبكر.",
  names:{hunt:"أول صيد ناجح",den:"أول ترقية للعرين",leader:"أول قائد",raid:"أول حملة ناجحة",boss:"أول نصر على زعيم",clan:"قطيع لك",world:"نصر على زعيم العالم"},later:{raid:"حملة ناجحة"},
  tales:{hunt:"أول طريدة. ومنذ ذلك اليوم تعرف الغابة خطواتك.",den:"صار العرين أمتن. الجو أدفأ في الداخل، والريح تبحث عن شق آخر.",leader:"انضم قائد إلى الفرقة. صار للمحاربين من يتبعونه.",raid:"عادت الفرقة بنصر وغنائم. كان المكان ضيقًا حول النار تلك الليلة.",boss:"سقط وحش عظيم. قصص كهذه تُروى طويلًا قرب النار.",clan:"صار هناك من يجيب عواءك.",world:"طارده العالم كله، ولفرقتك نصيب من هذا النصر."},
  detail:{leader:"القائد",raid:"المكان",boss:"الزعيم",clan:"القطيع"},
  alone:"هذه النار لا تسمع سواك الآن. انضم إلى قطيع، وستصل أصوات رفاقك إلى هنا.",find:"البحث عن قطيع",visit:"فتح العشيرة",quiet:"القطيع هادئ الآن. ستظهر الأخبار هنا.",
  told:{founded:"تأسس القطيع",joined:"انضم إلى القطيع",left:"غادر القطيع",lead:"يقود القطيع الآن",gift:"تبرع للخزينة",den:"ترقية العرين الرئيسي، المستوى",leader:"قائد جديد",raid:"حملة ناجحة",beast:"نصر على الزعيم",world:"ساهم في النصر على زعيم العالم"},gold:"ذهب",wood:"خشب"},
 zh:{past:"狼的回忆",pastNote:"你走过的路，以及时间",voices:"狼群的声音",voicesNote:"同族的新消息",wait:"火焰在回忆……",fail:"什么也听不到。请检查网络。",again:"再试一次",back:"返回",long:"很久以前",tap:"点一段回忆来阅读。",
  empty:"火焰还没有故事可讲。第一次狩猎成功后，就会有第一段回忆。",ahead:"还在前方",unsure:"火焰在那天之前没有记录，所以事情也许发生得更早。",
  names:{hunt:"第一次狩猎成功",den:"第一次升级主巢",leader:"第一位指挥官",raid:"第一次远征成功",boss:"第一次击败首领",clan:"有了自己的狼群",world:"战胜世界首领"},later:{raid:"远征成功"},
  tales:{hunt:"第一只猎物。从那以后，森林认得你的脚步。",den:"主巢更坚固了。里面更暖和，风只好去别处找缝隙。",leader:"一位指挥官加入了小队。战士们有了可以追随的人。",raid:"小队带着胜利和战利品回来。那一夜，火边挤满了狼。",boss:"一头巨兽倒下了。这样的故事会在火边讲很久。",clan:"现在，有谁会回应你的嚎叫了。",world:"全世界都在追猎它，这场胜利也有你小队的一份。"},
  detail:{leader:"指挥官",raid:"地点",boss:"首领",clan:"狼群"},
  alone:"这堆火现在只听得到你。加入一个狼群，伙伴们的声音就会传到这里。",find:"寻找狼群",visit:"打开氏族",quiet:"狼群现在很安静。新消息会出现在这里。",
  told:{founded:"狼群成立了",joined:"加入了狼群",left:"离开了狼群",lead:"现在带领狼群",gift:"向宝库捐献",den:"主巢升级，等级",leader:"新指挥官",raid:"远征成功",beast:"击败首领",world:"为战胜世界首领出了力"},gold:"金币",wood:"木材"},
 fr:{past:"Souvenirs du loup",pastNote:"Ce que tu as vécu, et quand",voices:"Voix de la meute",voicesNote:"Les nouvelles de ton clan",wait:"Le feu se souvient…",fail:"On n’entend rien. Vérifie ta connexion.",again:"Réessayer",back:"Retour",long:"Il y a longtemps",tap:"Touche un souvenir pour le lire.",
  empty:"Le feu n’a encore rien à raconter. Le premier souvenir viendra avec ta première chasse réussie.",ahead:"Encore à venir",unsure:"Le feu ne notait rien avant ce jour : cela a peut-être eu lieu plus tôt.",
  names:{hunt:"Première chasse réussie",den:"Première amélioration de la tanière",leader:"Premier commandant",raid:"Première expédition réussie",boss:"Premier boss vaincu",clan:"Ta propre meute",world:"Victoire sur le boss mondial"},later:{raid:"Expédition réussie"},
  tales:{hunt:"La première proie. Depuis, la forêt reconnaît ton pas.",den:"La tanière est plus solide. Il y fait plus chaud, et le vent cherche des fentes ailleurs.",leader:"Un commandant a rejoint la troupe. Les guerriers ont maintenant quelqu’un à suivre.",raid:"La troupe est rentrée avec la victoire et du butin. Cette nuit-là, on se serrait autour du feu.",boss:"Une grande bête est tombée. On raconte longtemps ces histoires-là au coin du feu.",clan:"Quelqu’un répond maintenant à ton hurlement.",world:"Le monde entier la chassait, et ta troupe a sa part de cette victoire."},
  detail:{leader:"Commandant",raid:"Lieu",boss:"Boss",clan:"Meute"},
  alone:"Ce feu n’entend encore que toi. Rejoins une meute, et les voix de ses loups viendront jusqu’ici.",find:"Trouver une meute",visit:"Ouvrir le clan",quiet:"La meute est calme pour l’instant. Les nouvelles apparaîtront ici.",
  told:{founded:"La meute est fondée",joined:"A rejoint la meute",left:"A quitté la meute",lead:"Mène maintenant la meute",gift:"Don au trésor",den:"Tanière améliorée, niveau",leader:"Nouveau commandant",raid:"Expédition réussie",beast:"Boss vaincu",world:"Une part de la victoire sur le boss mondial"},gold:"Or",wood:"Bois"}
};
export const memoryWords=language=>words[language]??words.ru;
export const PAGES=Object.freeze(["past","voices"]);
const day=(at,language)=>new Intl.DateTimeFormat(["uk","en","fr","zh","ar"].includes(language)?(language==="ar"?"ar-u-nu-latn":language):"ru",{day:"numeric",month:"long",year:"numeric"}).format(at);
const moment=(at,language)=>new Intl.DateTimeFormat(["uk","en","fr","zh","ar"].includes(language)?(language==="ar"?"ar-u-nu-latn":language):"ru",{day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"}).format(at);
const nameOf=(kind,detail,language)=>{
 const own=armyNames(language),i=bosses.indexOf(detail);
 return kind==="leader"?own.leaders[detail]?.[1]??"":kind==="raid"?own.raids[detail]?.[1]??"":kind==="boss"||kind==="beast"?i<0?"":(bossNames[language]??bossNames.ru)[i+1]:kind==="clan"||kind==="den"?detail:"";
};
export const memoryTitle=(m,language)=>{const t=memoryWords(language);return !m.first&&t.later[m.kind]||t.names[m.kind];};
export function voiceLine(v,language){
 const t=memoryWords(language),head=t.told[v.kind];
 if(v.kind==="gift"){
  const [gold=0,wood=0]=v.detail.split(".").map(Number);
  return head+": "+[gold?t.gold+" "+gold:"",wood?t.wood+" "+wood:""].filter(Boolean).join(", ");
 }
 const name=nameOf(v.kind,v.detail,language);
 return !name?head:v.kind==="den"?head+" "+name:head+": "+name;
}
export function mountMemories({read,open=()=>{},redraw}){
 let data=null,asked=0,loading=false,failed=false,chosen=null;
 async function load(){
  if(loading)return;
  loading=true;failed=false;
  try{data=await read();asked=Date.now();}catch{failed=true;}
  finally{loading=false;redraw();}
 }
 return Object.freeze({
  // The list is fetched only when somebody sits down to listen.
  enter(){chosen=null;if(!data||Date.now()-asked>FRESH)void load();},
  key:()=>[loading,failed,asked,chosen],
  draw(page,add,language,leave){
   const t=memoryWords(language),button=(label,cls,onclick)=>{const b=add("button",label,cls);b.type="button";b.onclick=onclick;return b;};
   const memory=page==="past"&&chosen&&data?.memories.find(m=>m.kind===chosen);
   if(memory){
    const name=nameOf(memory.kind,memory.detail,language),label=t.detail[memory.kind];
    add("h2",memoryTitle(memory,language));add("p",memory.at===null?t.long:day(memory.at,language),"guest-gift");add("p",t.tales[memory.kind]);
    if(name&&label)add("p",label+": "+name);
    if(!memory.first)add("p",t.unsure,"world-facts");
    button(t.back,"",()=>{chosen=null;redraw();});return;
   }
   add("h2",t[page]);
   if(!data||failed){
    add("p",failed?t.fail:t.wait).setAttribute("role","status");
    if(failed)button(t.again,"clan-main",()=>{void load();redraw();});
   }else if(page==="past"){
    const have=new Set(data.memories.map(m=>m.kind)),rest=MEMORIES.filter(k=>!have.has(k));
    add("p",data.memories.length?t.tap:t.empty);
    for(const m of data.memories){
     const b=button("","guest-pick",()=>{chosen=m.kind;redraw();});
     add("span",memoryTitle(m,language),"",b);add("small",m.at===null?t.long:day(m.at,language),"",b);
    }
    if(rest.length)add("p",t.ahead+": "+rest.map(k=>t.names[k].toLocaleLowerCase(language)).join(", ")+".","world-facts");
   }else if(data.clan===null){
    add("p",t.alone);button(t.find,"clan-main",()=>open("clan"));
   }else{
    add("p","«"+data.clan+"»","guest-gift");
    if(!data.voices.length)add("p",t.quiet);
    else{
     const list=add("ul","","fire-voices");
     for(const v of data.voices){const li=add("li","","",list);add("b",v.name,"",li);add("span",voiceLine(v,language),"",li);add("small",moment(v.at,language),"",li);}
    }
    button(t.visit,"clan-main",()=>open("clan"));
   }
   button(t.back,"",leave);
  }
 });
}
