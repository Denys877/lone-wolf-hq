
function show(id){
document.querySelectorAll('section').forEach(
s=>s.classList.remove('active')
);
document.getElementById(id).classList.add('active');
window.scrollTo(0,0);
document.querySelectorAll("nav button[data-tab]").forEach(b=>{if(b.dataset.tab===id)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});
try{if(id==="home")tg?.BackButton.hide();else tg?.BackButton.show();tg?.HapticFeedback.selectionChanged();}catch{}
if(id==='profile'&&typeof mlbbIdentity==='function'&&state?.me){mlbbIdentity();birthdayProfile();}
}

const tg=window.Telegram?.WebApp;
if(tg){
tg.ready();
tg.expand();
try{tg.setHeaderColor("#101216");}catch{}
try{tg.setBackgroundColor("#101216");}catch{}
try{if(tg.isVersionAtLeast("7.10"))tg.setBottomBarColor("#101216");}catch{}
if(tg.isVersionAtLeast("8.0")&&typeof tg.requestFullscreen==="function"){
 const syncInsets=()=>{
  const safe=tg.safeAreaInset||{},content=tg.contentSafeAreaInset||{};
  document.documentElement.style.setProperty("--lw-top",tg.isFullscreen?((safe.top||0)+(content.top||0))+"px":"0px");
  document.documentElement.style.setProperty("--lw-bottom",tg.isFullscreen?((safe.bottom||0)+(content.bottom||0))+"px":"0px");
 };
 for(const event of ["fullscreenChanged","safeAreaChanged","contentSafeAreaChanged"])tg.onEvent(event,syncInsets);
 tg.onEvent("fullscreenFailed",()=>{tg.expand();syncInsets();});
 syncInsets();
 try{if(!tg.isFullscreen)tg.requestFullscreen();}catch{tg.expand();}
}
}
const translations=[["Досуг","Дозвілля"],["Шахматы","Шахи"],["Дракон","Дракон"],["Добро пожаловать","Вітаємо"],["Боец LONE WOLF","Боєць LONE WOLF"],["Участники*","Учасники*"],["Штаб клана","Штаб клану"],["Личный состав","Особовий склад"],["Рейтинг бойцов","Рейтинг бійців"],["Воинские звания","Військові звання"],["Устав клана","Статут клану"],["Турниры","Турніри"],["Командование","Командування"],["Предварительный состав","Попередній склад"],["Рейтинговый сезон","Рейтинговий сезон"],["Система баллов готовится к запуску.","Система балів готується до запуску."],["Иерархия клана","Ієрархія клану"],["Командир клана","Командир клану"],["Офицер командования","Офіцер командування"],["Опытный участник","Досвідчений учасник"],["Новый участник","Новий учасник"],["Уважение к участникам.","Повага до учасників."],["Дисциплина и командная игра.","Дисципліна та командна гра."],["Стремление к развитию.","Прагнення до розвитку."],["Запрет оскорблений и спама.","Заборона образ і спаму."],["Соблюдение правил клана.","Дотримання правил клану."],["Расписание пока не опубликовано.","Розклад ще не опубліковано."],["Панель находится в разработке.","Панель у розробці."],["Управление будет доступно после подключения защищённой базы данных.","Керування буде доступне після підключення захищеної бази даних."],["Демонстрационные данные","Демонстраційні дані"],["Состав","Склад"],["Админ","Адмін"]];
const lwEnglish={"Досуг":"Leisure","Шахматы":"Chess","Дракон":"Dragon","Добро пожаловать":"Welcome","Боец LONE WOLF":"LONE WOLF fighter","Участники*":"Members*","Штаб клана":"Clan HQ","Личный состав":"Roster","Рейтинг бойцов":"Member rankings","Воинские звания":"Ranks","Устав клана":"Clan charter","Турниры":"Tournaments","Командование":"Command","Голосовой чат":"Voice chat","Клан":"Clan","Соревнования и игры":"Competitions and games","Моё":"Personal","Шашки":"Checkers","Голос":"Voice","Рейтинг":"Rankings","Дни рождения":"Birthdays","Центр безопасности":"Security center","Тест микрофона":"Microphone test","Настройки связи":"Audio settings","Резервный режим":"Fallback mode","Открыть браузер":"Open browser","Копировать ссылку для Safari":"Copy Safari link","Выберите комнату":"Choose a room","Статистика":"Statistics","Зал славы":"Hall of fame","Награды":"Awards","Мой профиль":"My profile","Профиль":"Profile","Прогресс звания":"Rank progress","История очков":"Points history","Последние 30 операций":"Last 30 transactions","Всего очков":"Total points","Участники":"Members","Обновить":"Refresh","Состав":"Roster","Штаб":"HQ","Админ":"Admin","Рекрут":"Recruit","НАЧАЛЬНИК":"COMMANDER","начальник":"commander","баллов":"points","Загрузка…":"Loading…","Данные обновлены":"Data updated","Отправить результат":"Submit result","Победа":"Victory","Поражение":"Defeat","Мои матчи · проверить статус":"My matches · check status","История матчей клана":"Clan match history","Микрофон включён":"Microphone on","Микрофон выключен":"Microphone off","Общий канал":"General","Назад":"Back","Сохранить / Зберегти":"Save","Сохранить":"Save","Результат":"Result","Скриншот":"Screenshot","ID матча":"Match ID","Герой (необязательно)":"Hero (optional)","Не определён":"Unknown","Новая партия":"New game","Пригласить соперника":"Invite opponent","Мои партии":"My games","Обновить партии":"Refresh games","Онлайн-шашки":"Online checkers","Кодекс чести":"Code of honor"};const lwEnglishPairs=Object.entries(lwEnglish).sort((a,b)=>b[0].length-a[0].length);const nodes=[];const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(walker.nextNode()){const n=walker.currentNode;if(!n.parentElement.closest('script,style,#lang-uk,#lang-ru,#lang-en'))nodes.push([n,n.nodeValue]);}
function applyLanguage(lang){document.documentElement.lang=lang;for(const [n,original] of nodes){let value=original;if(lang==='uk')for(const [ru,uk] of translations)value=value.replaceAll(ru,uk);if(lang==='en')for(const [ru,en] of lwEnglishPairs)value=value.replaceAll(ru,en);n.nodeValue=value;}for(const l of ['uk','ru','en']){const b=document.getElementById('lang-'+l);b.style.borderColor=l===lang?'#d4af37':'#594923';b.setAttribute('aria-pressed',String(l===lang));}try{localStorage.setItem('lw-language',lang)}catch{}}
const api="https://ncbsueoengjrqeovushl.supabase.co/functions/v1/mini-app-api";
let state=null,busy=false;
const tr=(ru,uk)=>document.documentElement.lang==="uk"?uk:document.documentElement.lang==="en"?(lwEnglish[ru]??ru):ru;
function rankTitle(rank){return rank==="ALPHA"?"НАЧАЛЬНИК":rank==="RECRUE"?tr("Рекрут","Рекрут"):rank;}
function lwRankKey(rank){return ({ALPHA:"alpha",OFFICER:"officer",ELITA:"elita","VÉTÉRAN":"veteran",RECRUE:"recrue"})[rank]||"unknown";}
function lwInsignia(rank){
 const key=lwRankKey(rank),ns="http://www.w3.org/2000/svg";
 const svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 64 72");svg.setAttribute("aria-hidden","true");svg.setAttribute("class","lw-insignia lw-"+key);
 const path=(d,fill="none",stroke="currentColor",width="2")=>{const p=document.createElementNS(ns,"path");for(const [k,v] of Object.entries({d,fill,stroke,"stroke-width":width,"stroke-linejoin":"round"}))p.setAttribute(k,v);svg.append(p);};
 path("M32 3 L58 12 V40 Q55 57 32 69 Q9 57 6 40 V12 Z","#15171b");path("M32 8 L53 16 V39 Q50 53 32 63 Q14 53 11 39 V16 Z","none","currentColor","0.8");
 const marks={alpha:"M16 23 L24 31 L32 17 L40 31 L48 23 L44 43 H20 Z M20 48 H44",officer:"M18 18 L46 46 M46 18 L18 46 M14 39 L25 50 M39 50 L50 39",elita:"M32 16 L37 29 L51 30 L40 39 L43 53 L32 45 L21 53 L24 39 L13 30 L27 29 Z",veteran:"M17 25 L32 37 L47 25 M17 37 L32 49 L47 37",recrue:"M17 20 L29 29 L32 25 L35 29 L47 20 L43 42 L32 54 L21 42 Z M23 35 L29 39 M41 35 L35 39"};
 if(marks[key])path(marks[key],key==="elita"?"currentColor":"none","currentColor","3");return svg;
}

function lwRenderHierarchy(){
 const ranks=["ALPHA","OFFICER","ELITA","VÉTÉRAN","RECRUE"];
 document.querySelectorAll("#ranks .card h3").forEach((heading,i)=>{
  if(!ranks[i])return;
  heading.dataset.rank=lwRankKey(ranks[i]);
  heading.style.cssText="display:flex;align-items:center;gap:12px;color:var(--rank);border-left-color:var(--rank)";
  const label=document.createElement("span");label.textContent=rankTitle(ranks[i]);
  heading.replaceChildren(lwInsignia(ranks[i]),label);
 });
}
lwRenderHierarchy();

try{tg?.BackButton.onClick(()=>{const id=document.querySelector("section.active")?.id;if(id==="online-checkers")openCheckers();else if(id==="dragon")closeDragon();else if(id==="chess")closeChess();else show(id==="checkers"?"leisure":"home");});}catch{}
translations.push(["Голосовой чат","Голосовий чат"],["Клан","Клан"],["Соревнования и игры","Змагання та ігри"],["Моё","Моє"],["Шашки","Шашки"],["Голос","Голос"],["Рейтинг","Рейтинг"],["Дни рождения","Дні народження"],["Центр безопасности","Центр безпеки"]);

translations.push(["Тест микрофона","Тест мікрофона"],["Настройки связи","Налаштування зв’язку"],["Резервный режим","Резервний режим"],["Открыть браузер","Відкрити браузер"],["Копировать ссылку для Safari","Копіювати посилання для Safari"],["Выберите комнату","Оберіть кімнату"],["Закройте и снова откройте штаб.","Закрийте та знову відкрийте штаб."],["настройки телефона","налаштування телефону"],["разрешения","дозволи"],["микрофон","мікрофон"],["Статистика","Статистика"]);

translations.unshift(...[["Кодекс чести","Кодекс честі"],["Каждый человек умирает, но не каждый по-настоящему живёт.","Кожна людина помирає, але не кожна по-справжньому живе."],["Уильям Уоллес — «Храброе сердце»","Вільям Воллес — «Хоробре серце»"],["ЧЕСТЬ","ЧЕСТЬ"],["Уважай соратников и противников. Честь воина дороже любой победы.","Поважай побратимів і супротивників. Честь воїна дорожча за будь-яку перемогу."],["БРАТСТВО","БРАТЕРСТВО"],["Никогда не оставляй товарища. Сила волка — в его стае.","Ніколи не залишай товариша. Сила вовка — у його зграї."],["ДИСЦИПЛИНА","ДИСЦИПЛІНА"],["Держи своё слово, соблюдай порядок и уважай командование.","Дотримуйся свого слова, порядку та поважай командування."],["МУЖЕСТВО","МУЖНІСТЬ"],["Не бойся сильного противника. Не сдавайся перед лицом поражения.","Не бійся сильного супротивника. Не здавайся перед поразкою."],["СОВЕРШЕНСТВО","ВДОСКОНАЛЕННЯ"],["Становись сильнее с каждым боем. Учись на своих ошибках.","Ставай сильнішим із кожним боєм. Вчися на своїх помилках."],["ДОСТОИНСТВО","ГІДНІСТЬ"],["Оскорбления, предательство и унижение недостойны воина.","Образи, зрада та приниження негідні воїна."],["ВЕРНОСТЬ","ВІРНІСТЬ"],["Защищай честь клана и заслуживай своё звание поступками.","Захищай честь клану та заслужи своє звання вчинками."],["Честь · Верность · Свобода","Честь · Вірність · Свобода"],["Мы не просто игроки. Мы — братство.","Ми не просто гравці. Ми — братерство."]]);
