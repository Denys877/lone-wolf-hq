import {localReset} from "./local-time.mjs";
// DOM-only view; never calculates or credits rewards.
const labels={
 ru:{title:"Задания стаи",daily:"Ежедневные",weekly:"Еженедельные",daily_hunts:"Зов леса: выйди на охоту",daily_wins:"Дань костру: победи в охоте",weekly_hunts:"Семь ночей в пути: охоться",weekly_wins:"Песня о тебе: побеждай",gold:"Золото",crystals:"Кристаллы",xp:"Опыт",claim:"Получить награду",done:"Получено",pending:"В процессе",busy:"Загрузка…",error:"Не удалось обновить задания"},
 uk:{title:"Завдання зграї",daily:"Щоденні",weekly:"Щотижневі",daily_hunts:"Поклик лісу: вийди на полювання",daily_wins:"Данина багаттю: переможи на полюванні",weekly_hunts:"Сім ночей у дорозі: полюй",weekly_wins:"Пісня про тебе: перемагай",gold:"Золото",crystals:"Кристали",xp:"Досвід",claim:"Отримати нагороду",done:"Отримано",pending:"У процесі",busy:"Завантаження…",error:"Не вдалося оновити завдання"},
 en:{title:"Pack quests",daily:"Daily",weekly:"Weekly",daily_hunts:"Call of the forest: go hunting",daily_wins:"Tribute to the fire: win hunts",weekly_hunts:"Seven nights on the trail: hunt",weekly_wins:"A song about you: win hunts",gold:"Gold",crystals:"Crystals",xp:"XP",claim:"Claim reward",done:"Claimed",pending:"In progress",busy:"Loading…",error:"Could not refresh quests"}
};
export function questCountdown(end,now){if(!Number.isFinite(end)||!Number.isFinite(now))return null;const seconds=Math.max(0,Math.ceil((end-now)/1000));return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,"0")).join(":");}
export function updateQuestTimers(root,now){for(const node of root.querySelectorAll("[data-quest-end]"))node.textContent=questCountdown(Number(node.dataset.questEnd),now);}
export function renderQuests(root,{lang="ru",quests=[],busy=false,error=false,onClaim,now=null}={}){
 const t=labels[lang]??labels.ru;
 const doc=root.ownerDocument;
 const el=(tag,cls,value)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
 const frag=doc.createDocumentFragment();
 frag.append(el("h1","quest-title",t.title));
 const status=el("p","quest-status",error?t.error:busy?t.busy:"");status.setAttribute("role","status");frag.append(status);
 for(const period of ["daily","weekly"]){
 const group=el("section","quest-group");group.append(el("h2","quest-heading",t[period]));
 const entries=quests.filter(q=>q.id.startsWith(period+"_"));if(Number.isFinite(now)&&Number.isFinite(entries[0]?.endMs)){const timer=el("span","quest-timer",questCountdown(entries[0].endMs,now));timer.dataset.questEnd=String(entries[0].endMs);const label=el("p","quest-reset",({ru:"До обновления: ",uk:"До оновлення: ",en:"Resets in: "})[lang]??"Resets in: ");label.append(timer);group.append(label);}
 for(const q of entries){
 const card=el("article","quest-card");card.append(el("h3","quest-name",t[q.id]));
 const progress=el("progress","quest-progress");progress.max=q.target;progress.value=q.progress;progress.setAttribute("aria-label",t[q.id]);card.append(progress,el("p","quest-count",q.progress+"/"+q.target));
 card.append(el("p","quest-reward",["gold","xp","crystals"].filter(k=>q.reward[k]>0).map(k=>t[k]+": "+q.reward[k]).join(" · ")));
 const button=el("button","quest-claim",q.claimed?t.done:q.complete?t.claim:t.pending);button.type="button";button.disabled=busy||error||q.claimed||!q.complete||typeof onClaim!=="function";button.addEventListener("click",()=>onClaim(q.id));card.append(button);group.append(card);
 }
 frag.append(group);
 }
 root.replaceChildren(frag);
}
// The notes of the camp board: how far every quest is and what it pays. The
// server counts and pays: gold, experience and, for a wolf with a lair, moon dust.
const board={
 ru:{dust:{daily:"15 мин",weekly:"1 ч"},note:"Забери награду до обновления: потом счёт начнётся заново.",off:"Счёт идёт сам, пока ты охотишься. Награды за задания пока не включены.",daily:"Новые каждый день в {t}",weekly:"Новая неделя: {w}",full:"Выполнено",paid:"Получено",take:"Забрать",gold:"золота",xp:"опыта",fight:"Сначала закончи бой."},
 uk:{dust:{daily:"15 хв",weekly:"1 год"},note:"Забери нагороду до оновлення: потім лічба почнеться заново.",off:"Лічба йде сама, поки ти полюєш. Нагороди за завдання поки не ввімкнено.",daily:"Нові щодня о {t}",weekly:"Новий тиждень: {w}",full:"Виконано",paid:"Отримано",take:"Забрати",gold:"золота",xp:"досвіду",fight:"Спершу закінчи бій."},
 en:{dust:{daily:"15 min",weekly:"1 h"},note:"Take the reward before the reset: then the count starts again.",off:"It counts by itself while you hunt. Quest rewards are not switched on yet.",daily:"New ones every day at {t}",weekly:"New week: {w}",full:"Done",paid:"Claimed",take:"Claim",gold:"gold",xp:"XP",fight:"Finish the fight first."}
};
export const questReady=snapshot=>snapshot?.wilds?.quests===true&&!!snapshot.quests?.some(q=>q.complete&&!q.claimed);
// claim: {disabled,fighting,dust,run} exists only when the server pays rewards.
export function renderQuestBoard(root,quests,language,claim=null){
 if(!root)return;
 root.hidden=!quests;root.replaceChildren();
 if(!quests)return;
 const t=labels[language]??labels.ru,b=board[language]??board.ru,doc=root.ownerDocument;
 const add=(to,tag,text="")=>{const n=doc.createElement(tag);n.textContent=text;to.append(n);return n;};
 for(const period of ["daily","weekly"]){
  add(root,"h3",t[period]);
  const list=add(root,"ul");
  for(const q of quests.filter(q=>q.id.startsWith(period+"_"))){
   const li=add(list,"li"),line=add(li,"div"),bar=add(li,"progress"),full=q.progress>=q.target,pay="+"+q.reward.gold+" "+b.gold+" · +"+q.reward.xp+" "+b.xp+(claim?.dust?" · 🌙 "+b.dust[period]:"");
   add(line,"span",t[q.id]);add(line,"b",(full?"✓ "+b.full+" · ":"")+q.progress+" / "+q.target).className=full?"quest-full":"";
   bar.max=q.target;bar.value=q.progress;bar.setAttribute("aria-label",t[q.id]);
   if(!claim)continue;
   if(!full||q.claimed){add(li,"small",(q.claimed?"✓ "+b.paid+": ":"")+pay);continue;}
   const take=add(li,"button",b.take+" · "+pay);take.type="button";take.className="quest-claim";take.disabled=!!(claim.disabled||claim.fighting);
   take.onclick=()=>{if(take.disabled)return;take.disabled=true;void claim.run(q.id);};
   if(claim.fighting)add(li,"small",b.fight);
  }
  add(root,"small",b[period].replace("{t}",localReset(language)).replace("{w}",localReset(language,true)));
 }
 add(root,"p",claim?b.note:b.off);
}
