
function show(id){
document.querySelectorAll('section').forEach(
s=>s.classList.remove('active')
);
document.getElementById(id).classList.add('active');
window.scrollTo(0,0);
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
const translations=[["Добро пожаловать","Вітаємо"],["Боец LONE WOLF","Боєць LONE WOLF"],["Участники*","Учасники*"],["Штаб клана","Штаб клану"],["Личный состав","Особовий склад"],["Рейтинг бойцов","Рейтинг бійців"],["Воинские звания","Військові звання"],["Устав клана","Статут клану"],["Турниры","Турніри"],["Командование","Командування"],["Предварительный состав","Попередній склад"],["Рейтинговый сезон","Рейтинговий сезон"],["Система баллов готовится к запуску.","Система балів готується до запуску."],["Иерархия клана","Ієрархія клану"],["Командир клана","Командир клану"],["Офицер командования","Офіцер командування"],["Опытный участник","Досвідчений учасник"],["Новый участник","Новий учасник"],["Уважение к участникам.","Повага до учасників."],["Дисциплина и командная игра.","Дисципліна та командна гра."],["Стремление к развитию.","Прагнення до розвитку."],["Запрет оскорблений и спама.","Заборона образ і спаму."],["Соблюдение правил клана.","Дотримання правил клану."],["Расписание пока не опубликовано.","Розклад ще не опубліковано."],["Панель находится в разработке.","Панель у розробці."],["Управление будет доступно после подключения защищённой базы данных.","Керування буде доступне після підключення захищеної бази даних."],["Демонстрационные данные","Демонстраційні дані"],["Состав","Склад"],["Админ","Адмін"]];
const nodes=[];const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(walker.nextNode()){const n=walker.currentNode;if(!n.parentElement.closest('script,style,#lang-uk,#lang-ru'))nodes.push([n,n.nodeValue]);}
function applyLanguage(lang){document.documentElement.lang=lang;for(const [n,original] of nodes){let value=original;if(lang==='uk')for(const [ru,uk] of translations)value=value.replaceAll(ru,uk);n.nodeValue=value;}for(const l of ['uk','ru']){const b=document.getElementById('lang-'+l);b.style.borderColor=l===lang?'#d4af37':'#594923';b.setAttribute('aria-pressed',String(l===lang));}try{localStorage.setItem('lw-language',lang)}catch{}}
const api="https://ncbsueoengjrqeovushl.supabase.co/functions/v1/mini-app-api";
let state=null,busy=false;
const tr=(ru,uk)=>document.documentElement.lang==="uk"?uk:ru;
function rankTitle(rank){return rank==="ALPHA"?"НАЧАЛЬНИК":rank;}