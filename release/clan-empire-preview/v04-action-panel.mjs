import {sectionDisclosure,usesSectionDisclosures} from "./inventory-view.mjs";

const sections={
 hunt:{ru:"Охота",uk:"Полювання",en:"Hunt"},
 craft:{ru:"Крафт",uk:"Крафт",en:"Crafting"},
 training:{ru:"Тренировка",uk:"Тренування",en:"Training"}
};
const strings={
 ru:{busy:"Выполняется…",refresh:"Обновить данные",retry:"Повторить запрос",pending:"Есть незавершённая операция",error:"Не удалось завершить действие"},
 uk:{busy:"Виконується…",refresh:"Оновити дані",retry:"Повторити запит",pending:"Є незавершена операція",error:"Не вдалося завершити дію"},
 en:{busy:"Working…",refresh:"Refresh data",retry:"Retry request",pending:"An operation is pending",error:"Could not complete action"}
};
// The caller supplies server-derived action descriptors, never local reward calculations.
export function renderV04ActionPanel(root,{session,state,actions,snapshot,onRefresh=()=>session.refresh(),language="ru",onError=()=>{}}){
 const t=strings[language]??strings.ru,doc=root.ownerDocument;
 const fragment=doc.createDocumentFragment();
 function button(label,disabled,fn,parent=fragment){
  const b=doc.createElement("button");b.type="button";b.textContent=label;b.disabled=disabled;
  b.onclick=async()=>{b.disabled=true;try{await fn();}catch(e){onError(e);}finally{if(b.isConnected)b.disabled=disabled;}};
  parent.append(b);
 }
 const status=doc.createElement("p");status.setAttribute("role","status");
 const expired=state.error==="authentication_required";
 const login={ru:"Откройте игру заново в Telegram для повторного входа.",uk:"Відкрийте гру знову в Telegram для повторного входу.",en:"Reopen the game in Telegram to sign in again."};
 status.textContent=state.busy?t.busy:expired?(login[language]??login.ru):state.pending?t.pending:state.error?t.error:"";
 if(!state.busy&&["invalid_pending_operation","storage_unavailable"].includes(state.error)){
  const messages={
   ru:["Не удалось прочитать запись об операции. Действия приостановлены.","Хранилище недоступно. Проверьте доступ и обновите данные."],
   uk:["Не вдалося прочитати запис про операцію. Дії призупинено.","Сховище недоступне. Перевірте доступ і оновіть дані."],
   en:["Cannot read the saved operation. Actions are paused.","Storage unavailable. Check access and refresh data."]
  };
  status.textContent=(messages[language]??messages.ru)[state.error==="storage_unavailable"?1:0];
 }
 if(!state.busy&&!expired){
  const words={
   ru:["Действие выполнено. Обновите данные.","Лимит запросов. Пауза до обновления","с","Можно обновить данные."],
   uk:["Дію виконано. Оновіть дані.","Ліміт запитів. Пауза до оновлення","с","Можна оновити дані."],
   en:["Action completed. Refresh your data.","Request limit reached. Wait before refreshing","s","You can refresh your data."]
  };
  const labels=words[language]??words.ru;
  const completed=state.error==="action_completed_refresh_required";
  if(completed)status.textContent=labels[0];
  if(state.wait>0)status.textContent=(completed?labels[0]+" ":"")+labels[1]+" · "+state.wait+" "+labels[2];
  else if(state.error==="rate_limited")status.textContent=labels[3];
 }
 fragment.append(status);
 if(expired){root.replaceChildren(fragment);return;}
 const r=state.result;
 if(r&&typeof r.victory==="boolean"&&(typeof r.enemyId==="string"||typeof r.bossId==="string")&&Array.isArray(r.rounds)){
  const labels=({ru:["Победа","Поражение","Опыт","Золото","Кристаллы","Получена добыча"],uk:["Перемога","Поразка","Досвід","Золото","Кристали","Отримано здобич"],en:["Victory","Defeat","XP","Gold","Crystals","Loot received"]})[language]??["Victory","Defeat","XP","Gold","Crystals","Loot received"];
  const result=doc.createElement("p");result.textContent=[r.victory?labels[0]:labels[1],labels[2]+": "+r.xp,...(r.reward?[labels[3]+": "+r.reward.gold,labels[4]+": "+r.reward.crystals]:[]),...(r.lootItemId?[labels[5]]:[])].join(" · ");fragment.append(result);
  const terms=({ru:["Ход боя","Раунд","Нанесено","Получено","Здоровье","Здоровье врага"],uk:["Хід бою","Раунд","Завдано","Отримано","Здоров’я","Здоров’я ворога"],en:["Battle log","Round","Damage dealt","Damage received","Health","Enemy health"]})[language]??["Battle log","Round","Damage dealt","Damage received","Health","Enemy health"];
  const details=doc.createElement("details"),summary=doc.createElement("summary"),list=doc.createElement("ol");summary.textContent=terms[0];
  for(const round of r.rounds){const li=doc.createElement("li");li.textContent=[terms[1]+" "+round.turn,terms[2]+": "+round.dealt,terms[3]+": "+round.received,terms[4]+": "+round.health,terms[5]+": "+round.enemyHealth].join(" · ");list.append(li);}
  details.append(summary,list);fragment.append(details);
 }
 if(r&&Number.isSafeInteger(r.xp)&&Number.isSafeInteger(r.level)&&Number.isSafeInteger(r.energy)&&typeof r.victory!=="boolean"){
  const labels=({ru:["Тренировка завершена","Уровень","Энергия"],uk:["Тренування завершено","Рівень","Енергія"],en:["Training complete","Level","Energy"]})[language]??["Training complete","Level","Energy"];
  // A replayed receipt describes the original training. The latest level
  // and energy can already include additional actions on another device.
  const current=snapshot?.character;
  const result=doc.createElement("p");
  result.textContent=labels[0]+" · +"+r.xp+" XP";
  if(current)result.textContent+=" · "+labels[1]+": "+current.level+" · "+labels[2]+": "+current.energy;
  fragment.append(result);
 }
 if(r&&typeof r.alreadyClaimed==="boolean"&&typeof r.day==="string"){
  const words={
   ru:["Награда получена","Награда уже получена","День","Золото"],
   uk:["Нагороду отримано","Нагороду вже отримано","День","Золото"],
   en:["Reward claimed","Reward already claimed","Day","Gold"]
  };
  const labels=words[language]??words.ru;
  const result=doc.createElement("p");
  result.textContent=[labels[Number(r.alreadyClaimed)],r.day+" UTC",labels[2]+" "+r.step+"/7",labels[3]+": "+r.gold].join(" · ");
  fragment.append(result);
 }
 if(state.refreshRequired)button(t.refresh,!!(state.busy||state.wait),onRefresh);
 if(state.pending)button(t.retry,state.busy||state.refreshRequired,()=>session.retry());
 const groups=new Map();
 if(usesSectionDisclosures(root)){
  for(const [kind,titles] of Object.entries(sections)){
   if(actions.some(action=>action.kind===kind)){
    groups.set(kind,sectionDisclosure(root,kind,titles[language]??titles.ru,fragment));
   }
  }
 }
 for(const action of actions){
  if(!["training","hunt","boss","potion","forge","craft","daily"].includes(action.kind)||!Array.isArray(action.args))throw Error("invalid_action");
  button(action.label,!!(state.busy||state.pending||state.refreshRequired||action.disabled),()=>session.execute(action.kind,...action.args),groups.get(action.kind));
 }
 if(snapshot&&!state.refreshRequired&&!state.pending&&typeof session?.refresh==="function"){
  button(t.refresh,!!state.busy,onRefresh);
 }
 root.replaceChildren(fragment);
}
