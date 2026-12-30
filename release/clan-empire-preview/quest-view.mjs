import {localReset} from "./local-time.mjs";
// DOM-only view; never calculates or credits rewards.
const labels={
 ru:{title:"Задания стаи",daily:"Ежедневные",weekly:"Еженедельные",daily_hunts:"Охота",daily_wins:"Победы",weekly_hunts:"Недельная охота",weekly_wins:"Недельные победы",gold:"Золото",crystals:"Кристаллы",xp:"Опыт",claim:"Получить награду",done:"Получено",pending:"В процессе",busy:"Загрузка…",error:"Не удалось обновить задания"},
 uk:{title:"Завдання зграї",daily:"Щоденні",weekly:"Щотижневі",daily_hunts:"Полювання",daily_wins:"Перемоги",weekly_hunts:"Тижневе полювання",weekly_wins:"Тижневі перемоги",gold:"Золото",crystals:"Кристали",xp:"Досвід",claim:"Отримати нагороду",done:"Отримано",pending:"У процесі",busy:"Завантаження…",error:"Не вдалося оновити завдання"},
 en:{title:"Pack quests",daily:"Daily",weekly:"Weekly",daily_hunts:"Hunts",daily_wins:"Victories",weekly_hunts:"Weekly hunts",weekly_wins:"Weekly victories",gold:"Gold",crystals:"Crystals",xp:"XP",claim:"Claim reward",done:"Claimed",pending:"In progress",busy:"Loading…",error:"Could not refresh quests"},
 ar:{title:"مهام القطيع",daily:"يومية",weekly:"أسبوعية",daily_hunts:"صيد",daily_wins:"انتصارات",weekly_hunts:"صيد الأسبوع",weekly_wins:"انتصارات الأسبوع",gold:"ذهب",crystals:"بلورات",xp:"خبرة",claim:"خذ المكافأة",done:"أُخذت",pending:"جارية",busy:"جارٍ التحميل...",error:"لم تتحدث المهام"},
 zh:{title:"狼群任务",daily:"每日",weekly:"每周",daily_hunts:"狩猎",daily_wins:"胜利",weekly_hunts:"每周狩猎",weekly_wins:"每周胜利",gold:"金币",crystals:"水晶",xp:"经验",claim:"领取奖励",done:"已领取",pending:"进行中",busy:"加载中……",error:"任务刷新失败"},
 fr:{title:"Quêtes de la meute",daily:"Du jour",weekly:"De la semaine",daily_hunts:"Chasses",daily_wins:"Victoires",weekly_hunts:"Chasses de la semaine",weekly_wins:"Victoires de la semaine",gold:"Or",crystals:"Cristaux",xp:"Exp.",claim:"Prendre la récompense",done:"Reçu",pending:"En cours",busy:"Chargement…",error:"Impossible d’actualiser les quêtes"}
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
 const entries=quests.filter(q=>q.id.startsWith(period+"_"));if(Number.isFinite(now)&&Number.isFinite(entries[0]?.endMs)){const timer=el("span","quest-timer",questCountdown(entries[0].endMs,now));timer.dataset.questEnd=String(entries[0].endMs);const label=el("p","quest-reset",({ru:"До обновления: ",uk:"До оновлення: ",en:"Resets in: ",ar:"تتجدد بعد:",zh:"重置还需：",fr:"Fin dans : "})[lang]??"Resets in: ");label.append(timer);group.append(label);}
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
 en:{dust:{daily:"15 min",weekly:"1 h"},note:"Take the reward before the reset: then the count starts again.",off:"It counts by itself while you hunt. Quest rewards are not switched on yet.",daily:"New ones every day at {t}",weekly:"New week: {w}",full:"Done",paid:"Claimed",take:"Claim",gold:"gold",xp:"XP",fight:"Finish the fight first."},
 ar:{dust:{daily:"15 د",weekly:"1 س"},note:"خذ المكافأة قبل التجديد: بعده يبدأ العد من جديد.",off:"يُحسب التقدم تلقائيًا أثناء الصيد. مكافآت المهام لم تُفتح بعد.",daily:"تتجدد كل يوم عند {t}",weekly:"أسبوع جديد: {w}",full:"تم",paid:"أُخذت",take:"أخذ",gold:"ذهب",xp:"خبرة",fight:"أنهِ القتال أولًا."},
 zh:{dust:{daily:"15分钟",weekly:"1小时"},note:"请在重置前领取奖励：之后会重新计数。",off:"打猎时自动计数。任务奖励还没有开放。",daily:"每天{t}更新",weekly:"新的一周：{w}",full:"完成",paid:"已领取",take:"领取",gold:"金币",xp:"经验",fight:"请先结束战斗。"},
 fr:{dust:{daily:"15 min",weekly:"1 h"},note:"Prends la récompense avant la fin : ensuite le compte recommence.",off:"Le compte avance tout seul pendant tes chasses. Les récompenses de quêtes ne sont pas encore activées.",daily:"De nouvelles chaque jour à {t}",weekly:"Nouvelle semaine : {w}",full:"Terminé",paid:"Reçu",take:"Prendre",gold:"or",xp:"Exp.",fight:"Termine d’abord le combat."}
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
