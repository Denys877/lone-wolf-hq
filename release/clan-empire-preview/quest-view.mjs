// DOM-only view; never calculates or credits rewards.
const labels={
 ru:{title:"Задания стаи",daily:"Ежедневные",weekly:"Еженедельные",daily_hunts:"Охота",daily_wins:"Победы",weekly_hunts:"Недельная охота",weekly_wins:"Недельные победы",gold:"Золото",crystals:"Кристаллы",xp:"Опыт",claim:"Получить награду",done:"Получено",pending:"В процессе",busy:"Загрузка…",error:"Не удалось обновить задания"},
 uk:{title:"Завдання зграї",daily:"Щоденні",weekly:"Щотижневі",daily_hunts:"Полювання",daily_wins:"Перемоги",weekly_hunts:"Тижневе полювання",weekly_wins:"Тижневі перемоги",gold:"Золото",crystals:"Кристали",xp:"Досвід",claim:"Отримати нагороду",done:"Отримано",pending:"У процесі",busy:"Завантаження…",error:"Не вдалося оновити завдання"},
 en:{title:"Pack quests",daily:"Daily",weekly:"Weekly",daily_hunts:"Hunts",daily_wins:"Victories",weekly_hunts:"Weekly hunts",weekly_wins:"Weekly victories",gold:"Gold",crystals:"Crystals",xp:"XP",claim:"Claim reward",done:"Claimed",pending:"In progress",busy:"Loading…",error:"Could not refresh quests"}
};
export function renderQuests(root,{lang="ru",quests=[],busy=false,error=false,onClaim}={}){
 const t=labels[lang]??labels.ru;
 const doc=root.ownerDocument;
 const el=(tag,cls,value)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
 const frag=doc.createDocumentFragment();
 frag.append(el("h1","quest-title",t.title));
 const status=el("p","quest-status",error?t.error:busy?t.busy:"");status.setAttribute("role","status");frag.append(status);
 for(const period of ["daily","weekly"]){
 const group=el("section","quest-group");group.append(el("h2","quest-heading",t[period]));
 for(const q of quests.filter(q=>q.id.startsWith(period+"_"))){
 const card=el("article","quest-card");card.append(el("h3","quest-name",t[q.id]));
 const progress=el("progress","quest-progress");progress.max=q.target;progress.value=q.progress;progress.setAttribute("aria-label",t[q.id]);card.append(progress,el("p","quest-count",q.progress+"/"+q.target));
 card.append(el("p","quest-reward",["gold","xp","crystals"].filter(k=>q.reward[k]>0).map(k=>t[k]+": "+q.reward[k]).join(" · ")));
 const button=el("button","quest-claim",q.claimed?t.done:q.complete?t.claim:t.pending);button.type="button";button.disabled=busy||error||q.claimed||!q.complete||typeof onClaim!=="function";button.addEventListener("click",()=>onClaim(q.id));card.append(button);group.append(card);
 }
 frag.append(group);
 }
 root.replaceChildren(frag);
}
