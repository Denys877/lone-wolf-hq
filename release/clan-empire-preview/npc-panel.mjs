import {foldCard} from "./fold.mjs";
// The panel of the owner: the wolves led by the server. It is fetched only for an owner,
// and every press is checked by the server again.
const list=(keys,texts)=>Object.fromEntries(keys.split(" ").map((k,i)=>[k,texts.split("|")[i]]));
const SWITCH="enabled dryRun farm build equipment expeditions attackNpc attackPlayers revenge clan",NUMBER="most initial minMinutes maxMinutes tick batch attacks targetAttacks newbieHours minPower maxPower restHours logDays",
 STAT="total active resting expeditions battle recovering actions watched attacks wins losses errors ms",NATURE="conqueror hunter farmer gatherer avenger guardian supplier chief",FOCUS="army hunt economy gather defense gear clan",
 DOING="battle recovery expedition rest free paused archived",PART="den sawmill store barracks wall market",WORD="title load failed refused on off save saved create stop pauseAll resumeAll sure yes no switches numbers wolves own name nature focus aggression caution wakes pack edit pause resume archive log battles bag foes level power gold wood next last buildings clan empty watch danger record",
 DID="hunt march raid strike spy build train traps leader equip sell break upgrade craft rest trade clan guard wait";
const words={
 ru:{w:list(WORD,"Управление NPC|Загружаем…|Нет связи с игрой. Попробуй ещё раз.|Не принято. Проверь значения.|Включено|Выключено|Сохранить|Сохранено|Создать стаю|Остановить всех|Приостановить всех|Возобновить всех|Точно?|Да|Нет|Переключатели|Параметры|Волки|Новый NPC|Имя|Характер|Главное дело|Агрессивность, %|Осторожность, %|Просыпается, час|Стая (латиницей)|Изменить|Пауза|Продолжить|В архив|Действия|Бои|Инвентарь|Противники|ур.|сила|золото|дерево|Следующее решение|Последнее решение|Постройки|клан|Пока пусто|Наблюдение: решения записываются, игра не меняется.|NPC начнут нападать на настоящих игроков.|победы / поражения"),
  s:list(SWITCH,"Система NPC|Режим наблюдения|Автоматический фарм|Улучшение зданий|Улучшение экипировки|Автоматические походы|Нападения на NPC|Нападения на игроков|Система мести|Клановая активность"),
  n:list(NUMBER,"Максимум NPC|Создавать сразу|Пауза от, минут|Пауза до, минут|Проверка очереди, секунд|NPC за один проход|Нападений одного NPC за сутки|Нападений на одну цель за сутки|Защита новичка, часов|Сила цели от, %|Сила цели до, %|Отдых в сутки, часов|Хранить журнал, дней"),
  t:list(STAT,"Всего|Активны|Отдыхают|В походах|В бою|Лечатся|Действий за сутки|Решений наблюдения|Нападений|Побед|Поражений|Ошибок|Решение, мс"),
  a:list(NATURE,"Завоеватель|Охотник|Фермер|Собиратель|Мститель|Защитник|Снабженец|Вожак"),f:list(FOCUS,"Войско|Охота|Хозяйство|Сбор|Оборона|Снаряжение|Клан"),d:list(DOING,"в бою|лечится|в походе|отдыхает|свободен|на паузе|в архиве"),b:list(PART,"логово|лесопилка|склад|казармы|частокол|рынок"),
  x:list(DID,"охота|отряд за добычей|вылазка|нападение|разведка|постройка|обучение воинов|ловушка|командир|новая вещь|продажа|разбор|улучшение вещи|создание вещи|отдых|обмен|дела клана|подкрепление|копит силы")},
 uk:{w:list(WORD,"Керування NPC|Завантажуємо…|Немає зв’язку з грою. Спробуй ще раз.|Не прийнято. Перевір значення.|Увімкнено|Вимкнено|Зберегти|Збережено|Створити зграю|Зупинити всіх|Призупинити всіх|Відновити всіх|Точно?|Так|Ні|Перемикачі|Параметри|Вовки|Новий NPC|Ім’я|Характер|Головна справа|Агресивність, %|Обережність, %|Прокидається, година|Зграя (латиницею)|Змінити|Пауза|Продовжити|До архіву|Дії|Бої|Інвентар|Противники|рів.|сила|золото|дерево|Наступне рішення|Останнє рішення|Будівлі|клан|Поки порожньо|Спостереження: рішення записуються, гра не змінюється.|NPC почнуть нападати на справжніх гравців.|перемоги / поразки"),
  s:list(SWITCH,"Система NPC|Режим спостереження|Автоматичний фарм|Покращення будівель|Покращення спорядження|Автоматичні походи|Напади на NPC|Напади на гравців|Система помсти|Кланова активність"),
  n:list(NUMBER,"Найбільше NPC|Створювати одразу|Пауза від, хвилин|Пауза до, хвилин|Перевірка черги, секунд|NPC за один прохід|Нападів одного NPC за добу|Нападів на одну ціль за добу|Захист новачка, годин|Сила цілі від, %|Сила цілі до, %|Відпочинок на добу, годин|Зберігати журнал, днів"),
  t:list(STAT,"Усього|Активні|Відпочивають|У походах|У бою|Лікуються|Дій за добу|Рішень спостереження|Нападів|Перемог|Поразок|Помилок|Рішення, мс"),
  a:list(NATURE,"Завойовник|Мисливець|Фермер|Збирач|Месник|Захисник|Постачальник|Ватажок"),f:list(FOCUS,"Військо|Полювання|Господарство|Збір|Оборона|Спорядження|Клан"),d:list(DOING,"у бою|лікується|у поході|відпочиває|вільний|на паузі|в архіві"),b:list(PART,"лігво|лісопилка|склад|казарми|частокіл|ринок"),
  x:list(DID,"полювання|загін по здобич|вилазка|напад|розвідка|будівництво|навчання воїнів|пастка|командир|нова річ|продаж|розбирання|покращення речі|створення речі|відпочинок|обмін|справи клану|підкріплення|збирає сили")},
 en:{w:list(WORD,"NPC control|Loading…|No answer from the game. Try again.|Not accepted. Check the values.|On|Off|Save|Saved|Create the pack|Stop all|Pause all|Resume all|Sure?|Yes|No|Switches|Settings|Wolves|New NPC|Name|Nature|Main concern|Aggression, %|Caution, %|Wakes at, hour|Pack (Latin letters)|Edit|Pause|Resume|Archive|Actions|Battles|Inventory|Opponents|lv.|power|gold|wood|Next decision|Last decision|Buildings|clan|Nothing yet|Watching: decisions are written down, the game does not change.|NPCs will start attacking real players.|wins / losses"),
  s:list(SWITCH,"NPC system|Watching mode|Automatic farming|Building upgrades|Gear upgrades|Automatic marches|Attacks on NPCs|Attacks on players|Revenge|Clan activity"),
  n:list(NUMBER,"Most NPCs|Create at once|Pause from, minutes|Pause to, minutes|Queue check, seconds|NPCs in one pass|Attacks of one NPC a day|Attacks on one target a day|Newcomer protection, hours|Target power from, %|Target power to, %|Rest a day, hours|Keep the log, days"),
  t:list(STAT,"Total|Active|Resting|On marches|In battle|Recovering|Actions today|Watched decisions|Attacks|Wins|Losses|Errors|Decision, ms"),
  a:list(NATURE,"Conqueror|Hunter|Farmer|Gatherer|Avenger|Guardian|Supplier|Leader"),f:list(FOCUS,"Army|Hunting|Economy|Gathering|Defense|Gear|Clan"),d:list(DOING,"in battle|recovering|on a march|resting|free|paused|archived"),b:list(PART,"lair|sawmill|store|barracks|palisade|market"),
  x:list(DID,"hunt|squad for loot|barracks raid|attack|scouting|construction|training|trap|commander|new item|sale|taking apart|item upgrade|crafting|rest|trade|clan affairs|reinforcement|saving strength")},
 fr:{w:list(WORD,"Gestion des NPC|Chargement…|Le jeu ne répond pas. Réessaie.|Refusé. Vérifie les valeurs.|Activé|Désactivé|Enregistrer|Enregistré|Créer la meute|Tout arrêter|Tout mettre en pause|Tout reprendre|Sûr ?|Oui|Non|Interrupteurs|Réglages|Loups|Nouveau NPC|Nom|Caractère|Souci principal|Agressivité, %|Prudence, %|Réveil, heure|Meute (lettres latines)|Modifier|Pause|Reprendre|Archiver|Actions|Combats|Inventaire|Adversaires|niv.|puissance|or|bois|Prochaine décision|Dernière décision|Bâtiments|clan|Encore vide|Observation : les décisions sont notées, le jeu ne change pas.|Les NPC attaqueront de vrais joueurs.|victoires / défaites"),
  s:list(SWITCH,"Système des NPC|Mode observation|Récolte automatique|Amélioration des bâtiments|Amélioration de l’équipement|Marches automatiques|Attaques contre les NPC|Attaques contre les joueurs|Vengeance|Activité de clan"),
  n:list(NUMBER,"NPC au maximum|Créer d’un coup|Pause de, minutes|Pause à, minutes|Contrôle de la file, secondes|NPC par passage|Attaques d’un NPC par jour|Attaques sur une cible par jour|Protection du débutant, heures|Puissance de la cible de, %|Puissance de la cible à, %|Repos par jour, heures|Garder le journal, jours"),
  t:list(STAT,"Total|Actifs|Au repos|En marche|Au combat|En soin|Actions du jour|Décisions observées|Attaques|Victoires|Défaites|Erreurs|Décision, ms"),
  a:list(NATURE,"Conquérant|Chasseur|Fermier|Cueilleur|Vengeur|Protecteur|Fournisseur|Chef"),f:list(FOCUS,"Armée|Chasse|Économie|Récolte|Défense|Équipement|Clan"),d:list(DOING,"au combat|en soin|en marche|au repos|libre|en pause|archivé"),b:list(PART,"repaire|scierie|dépôt|caserne|palissade|marché"),
  x:list(DID,"chasse|troupe de butin|sortie|attaque|espionnage|construction|entraînement|piège|commandant|nouvel objet|vente|démontage|amélioration d’objet|fabrication|repos|échange|affaires du clan|renfort|garde ses forces")},
 zh:{w:list(WORD,"NPC管理|加载中……|游戏没有回应，请重试。|没有接受，请检查数值。|开|关|保存|已保存|创建狼群|全部停止|全部暂停|全部恢复|确定吗？|是|否|开关|参数|狼|新NPC|名字|性格|主要目标|攻击性，%|谨慎，%|醒来时间（几点）|狼群（拉丁字母）|修改|暂停|恢复|归档|行动|战斗|背包|对手|等级|实力|金币|木材|下次决定|上次决定|建筑|氏族|还没有内容|观察中：只记录决定，游戏没有变化。|NPC将开始攻击真实玩家。|胜 / 负"),
  s:list(SWITCH,"NPC系统|观察模式|自动采集|建筑升级|装备升级|自动行军|攻击NPC|攻击玩家|复仇|氏族活动"),
  n:list(NUMBER,"NPC上限|一次创建|间隔下限，分钟|间隔上限，分钟|队列检查，秒|每轮NPC数|每个NPC每天攻击次数|每个目标每天被攻击次数|新手保护，小时|目标实力下限，%|目标实力上限，%|每天休息，小时|日志保留，天"),
  t:list(STAT,"总数|活跃|休息|行军中|战斗中|恢复中|今日行动|观察决定|攻击|胜利|失败|错误|决定用时，毫秒"),
  a:list(NATURE,"征服者|猎手|农夫|采集者|复仇者|守护者|补给者|首领"),f:list(FOCUS,"军队|狩猎|经济|采集|防御|装备|氏族"),d:list(DOING,"战斗中|恢复中|行军中|休息|空闲|已暂停|已归档"),b:list(PART,"巢穴|锯木厂|仓库|兵营|木栅|市场"),
  x:list(DID,"狩猎|采集小队|出击|攻击|侦察|建造|训练|陷阱|指挥官|新装备|出售|拆解|升级装备|制作|休息|交换|氏族事务|增援|积蓄力量")},
 ar:{w:list(WORD,"إدارة NPC|جارٍ التحميل...|لا رد من اللعبة. حاول مجددًا.|لم يُقبل. تحقق من القيم.|مفعّل|متوقف|حفظ|حُفظ|إنشاء القطيع|إيقاف الجميع|تعليق الجميع|استئناف الجميع|متأكد؟|نعم|لا|المفاتيح|الإعدادات|الذئاب|NPC جديد|الاسم|الطبع|الاهتمام الأول|العدوانية، %|الحذر، %|يستيقظ، الساعة|القطيع (بحروف لاتينية)|تعديل|تعليق|استئناف|أرشفة|الأفعال|المعارك|الحقيبة|الخصوم|المستوى|القوة|ذهب|خشب|القرار التالي|آخر قرار|المباني|العشيرة|لا شيء بعد|مراقبة: تُسجَّل القرارات واللعبة على حالها.|سيبدأ NPC بمهاجمة لاعبين حقيقيين.|انتصارات / هزائم"),
  s:list(SWITCH,"نظام NPC|وضع المراقبة|الجمع التلقائي|ترقية المباني|ترقية العتاد|المسيرات التلقائية|الهجوم على NPC|الهجوم على اللاعبين|الانتقام|نشاط العشيرة"),
  n:list(NUMBER,"أقصى عدد NPC|إنشاء دفعة|الفاصل من، دقائق|الفاصل إلى، دقائق|فحص الطابور، ثوانٍ|NPC في الجولة|هجمات كل NPC في اليوم|الهجمات على هدف في اليوم|حماية المبتدئ، ساعات|قوة الهدف من، %|قوة الهدف إلى، %|الراحة في اليوم، ساعات|حفظ السجل، أيام"),
  t:list(STAT,"المجموع|نشطون|في راحة|في مسيرة|في معركة|يتعافون|أفعال اليوم|قرارات المراقبة|هجمات|انتصارات|هزائم|أخطاء|القرار، م.ث"),
  a:list(NATURE,"فاتح|صياد|مزارع|جامع|منتقم|حامٍ|مموّن|زعيم"),f:list(FOCUS,"الجيش|الصيد|الاقتصاد|الجمع|الدفاع|العتاد|العشيرة"),d:list(DOING,"في معركة|يتعافى|في مسيرة|يستريح|متفرغ|معلّق|مؤرشف"),b:list(PART,"العرين|المنشرة|المخزن|الثكنة|السياج|السوق"),
  x:list(DID,"صيد|فرقة للغنائم|غارة الثكنة|هجوم|استطلاع|بناء|تدريب|فخ|قائد|قطعة جديدة|بيع|تفكيك|ترقية قطعة|صناعة|راحة|تبادل|شؤون العشيرة|مدد|يجمع قوته")}
};
export const LANGUAGES=Object.keys(words),panelWords=words;
export function mountNpcPanel({doc,ask,onError=()=>{}}){
 const root=doc.getElementById("npc-panel");
 if(!root||typeof ask!=="function")return null;
 let language="ru",page=null,busy=false,note="",shown=null,view=null,editing=null,sure="",closed=false,seek="",stand="";
 const t=()=>words[language]??words.ru;
 const add=(tag,text,className="",parent=root)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(className)n.className=className;parent.append(n);return n;};
 const time=at=>at?new Date(at).toLocaleString(language,{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}):"";
 // The hour is kept for the whole world and shown by the clock of the owner.
 const local=(hour,side)=>(hour+side*Math.round(new Date().getTimezoneOffset()/60)+24)%24;
 async function send(action,data={},keep=""){
  if(busy||closed)return;
  busy=true;note="";sure="";draw();
  try{const got=await ask(action,data);if(action==="view")view=got;else{page=got;note=keep;}}
  catch(e){note=e?.message==="service_unavailable"||e?.message==="invalid_response"?t().w.failed:t().w.refused;if(["rate_limited","authentication_required"].includes(e?.message))onError(e);}
  busy=false;draw();
 }
 const press=(text,run,parent,className="")=>{const b=add("button",text,className,parent);b.type="button";b.disabled=busy;b.onclick=run;return b;};
 // What cannot be taken back, or reaches real players, is asked twice.
 function careful(key,text,run,parent,className="",warning=""){
  if(sure!==key){press(text,()=>{sure=key;draw();},parent,className);return;}
  const box=add("div",undefined,"clan-row",parent);if(warning)add("p",warning,"clan-note",parent);
  press(t().w.sure+" "+t().w.yes,run,box,"clan-danger");press(t().w.no,()=>{sure="";draw();},box);
 }
 const field=(label,parent)=>{const f=add("label",label,"clan-field",parent);return f;};
 function number(label,value,[min,max],parent){const i=add("input",undefined,"",field(label,parent));i.type="number";i.inputMode="numeric";i.min=min;i.max=max;i.value=value;return i;}
 function choice(label,names,value,parent){const s=add("select",undefined,"",field(label,parent));for(const [k,v] of Object.entries(names)){const o=add("option",v,"",s);o.value=k;}s.value=value;return s;}
 function form(w,parent,done){
  const T=t(),name=add("input",undefined,"",field(T.w.name,parent));name.value=w.name??"";name.maxLength=28;
  const nature=choice(T.w.nature,T.a,w.nature??"farmer",parent),focus=choice(T.w.focus,T.f,w.focus??"economy",parent),row=add("div",undefined,"clan-row",parent);
  const aggression=number(T.w.aggression,w.aggression??20,[0,100],row),caution=number(T.w.caution,w.caution??50,[0,100],row),wakes=number(T.w.wakes,local(w.schedule?.wakes??6,-1),[0,23],row),pack=add("input",undefined,"",field(T.w.pack,row));pack.value=w.pack??"black";
  press(T.w.save,()=>done({name:name.value.trim(),nature:nature.value,focus:focus.value,aggression:Number(aggression.value),caution:Number(caution.value),schedule:{wakes:local(Number(wakes.value),1)},pack:pack.value.trim()}),parent,"clan-main");
 }
 function rows(box){
  const T=t();
  if(view.kind==="bag"){
   for(const i of view.rows.items)add("p",(i.worn?"✓ ":"")+i.id.replace("_"," ")+(i.rank?" +"+i.rank:""),"clan-wolf",box);
   const m=Object.entries(view.rows.materials);if(m.length)add("p",m.map(([k,n])=>k+" "+n).join(" · "),"clan-label",box);
   if(!m.length&&!view.rows.items.length)add("p",T.w.empty,"clan-label",box);return;
  }
  if(!view.rows.length)add("p",T.w.empty,"clan-label",box);
  for(const r of view.rows){
   const p=add("p",undefined,"clan-wolf",box);
   if(view.kind==="foes"){add("b",r.name,"",p);add("span",`${r.level} (${r.hostility}) · ${T.w.record}: ${r.wins} / ${r.losses} · ${time(r.at)}`,"",p);}
   else{add("b",time(r.at)+(r.dry?" · 👁":""),"",p);add("span",r.note||r.action,"",p);}
  }
 }
 const status=w=>w.status==="active"?w.doing:w.status;
 function wolf(w,parent){
  const T=t(),box=add("section",undefined,"clan-card",parent),state=T.d[status(w)];
  foldCard(box,add("h3",`${w.name} · ${state}`,"",box),"npc-"+w.no);
  add("p",`NPC · ${T.w.level} ${w.level} · ${T.w.power} ${w.power} · ${T.w.gold} ${w.gold} · 💎 ${w.crystals} · ${T.w.wood} ${w.wood}`,"clan-sum",box);
  add("p",`${T.a[w.nature]} · ${T.f[w.focus]} · ${T.w.aggression.split(/[,،，]/)[0]} ${w.aggression}% · ${T.w.caution.split(/[,،，]/)[0]} ${w.caution}%${w.clan?` · ${T.w.clan}: ${w.clan}`:""}`,"",box);
  if(w.buildings)add("p",T.w.buildings+": "+Object.entries(w.buildings).filter(([,n])=>n).map(([k,n])=>`${T.b[k]??k} ${n}`).join(", "),"",box);
  add("p",`${T.w.record}: ${w.wins} / ${w.losses}`,"",box);
  if(w.last?.did)add("p",`${T.w.last}: ${T.x[w.last.did]??w.last.did} · ${time(w.last.at)}. ${w.last.why??""}`,"",box);
  if(w.status==="active")add("p",`${T.w.next}: ${time(w.nextAt)}`,"clan-label",box);
  const looks=add("div",undefined,"clan-row",box);
  for(const kind of ["log","battles","bag","foes"])press(T.w[kind],()=>{if(view?.no===w.no&&view.kind===kind){view=null;draw();}else void send("view",{no:w.no,kind});},looks).setAttribute("aria-pressed",String(view?.no===w.no&&view.kind===kind));
  if(view?.no===w.no)rows(box);
  if(w.status==="archived")return;
  const acts=add("div",undefined,"clan-row",box);
  press(T.w.edit,()=>{editing=editing===w.no?null:w.no;draw();},acts);
  press(w.status==="paused"?T.w.resume:T.w.pause,()=>send("status",{no:w.no,status:w.status==="paused"?"active":"paused"}),acts);
  careful("archive"+w.no,T.w.archive,()=>send("status",{no:w.no,status:"archived"}),box,"clan-danger");
  if(editing===w.no)form(w,box,patch=>{editing=null;void send("edit",{no:w.no,patch},T.w.saved);});
 }
 function draw(){
  if(closed)return;
  const T=t(),held=doc.activeElement;
  // Never take the field away from under the fingers of whoever types.
  if(held&&root.contains?.(held)&&/^(INPUT|SELECT)$/.test(held.tagName)&&!busy&&!note&&shown===language)return;
  shown=language;root.hidden=false;root.replaceChildren();
  const box=add("section",undefined,"clan-card clan-hot");foldCard(box,add("h3",T.w.title,"",box),"npc-top",true);
  if(!page){add("p",note||T.w.load,"",box);press("↻",()=>send("list"),box);return;}
  const s=page.settings;
  if(note)add("p",note,"clan-note",box);
  add("p",T.s.enabled+": "+(s.enabled?T.w.on:T.w.off),"clan-sum",box);if(s.dryRun)add("p",T.w.watch,"clan-note",box);
  const stats=add("div",undefined,"clan-row",box);for(const [k,label] of Object.entries(T.t))add("p",`${label}: ${page.stats[k]}`,"clan-label",stats);
  press("↻",()=>send("list"),box);
  careful("stop",T.w.stop,()=>send("stop"),box,"clan-danger");
  const all=add("div",undefined,"clan-row",box);press(T.w.pauseAll,()=>send("status",{no:null,status:"paused"}),all);press(T.w.resumeAll,()=>send("status",{no:null,status:"active"}),all);
  if(page.stats.total<s.initial)press(T.w.create,()=>send("create"),box,"clan-main");
  const flips=add("section",undefined,"clan-card");foldCard(flips,add("h3",T.w.switches,"",flips),"npc-switches",true);
  for(const [k,label] of Object.entries(T.s)){
   const text=`${label}: ${s[k]?T.w.on:T.w.off}`,run=()=>send("save",{patch:{[k]:!s[k]}});
   if(k==="attackPlayers"&&!s[k])careful(k,text,run,flips,"",T.w.danger);else press(text,run,flips).setAttribute("aria-pressed",String(s[k]));
  }
  const numbers=add("section",undefined,"clan-card");foldCard(numbers,add("h3",T.w.numbers,"",numbers),"npc-numbers",true);
  const grid=add("div",undefined,"clan-row",numbers),inputs=Object.entries(T.n).map(([k,label])=>[k,number(label,s[k],page.limits[k].slice(1),grid)]);
  press(T.w.save,()=>{const patch=Object.fromEntries(inputs.map(([k,i])=>[k,Number(i.value)]).filter(([k,v])=>v!==s[k]));if(Object.keys(patch).length)void send("save",{patch},T.w.saved);},numbers,"clan-main");
  const pack=add("section",undefined,"clan-card");foldCard(pack,add("h3",T.w.wolves+": "+page.wolves.length,"",pack),"npc-wolves",true);
  if(page.wolves.length>4){
   // Found by a part of the name and by what the wolf is doing; nothing is asked of the server.
   const tools=add("div",undefined,"clan-row",pack),name=add("input",undefined,"",field(T.w.name,tools)),state=add("select",undefined,"",add("div",undefined,"clan-field",tools));
   name.type="search";name.value=seek;state.setAttribute("aria-label",T.t.active);
   const has=new Set(page.wolves.map(status));for(const [k,v] of [["",T.t.total],...Object.entries(T.d).filter(([k])=>has.has(k))]){const o=add("option",v,"",state);o.value=k;}
   state.value=has.has(stand)?stand:stand="";
   const sift=()=>{seek=name.value;stand=state.value;for(const w of page.wolves){const card=pack.querySelector(`[data-fold=npc-${w.no}]`);if(card)card.hidden=!w.name.toLowerCase().includes(seek.trim().toLowerCase())||!!stand&&status(w)!==stand;}};
   name.oninput=state.onchange=sift;for(const w of page.wolves)wolf(w,pack);sift();
  }else for(const w of page.wolves)wolf(w,pack);
  const own=add("section",undefined,"clan-card");foldCard(own,add("h3",T.w.own,"",own),"npc-own",true);
  form({},own,made=>void send("create",{wolf:{...made,form:"black"}},T.w.saved));
 }
 return Object.freeze({
  render({language:next}){const first=!page&&!busy&&!note;if(next!==shown){language=next;draw();}if(first)void send("list");},
  close(){closed=true;root.hidden=true;root.replaceChildren();}
 });
}
