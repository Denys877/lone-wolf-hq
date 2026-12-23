import {materialDescription} from "./materials.mjs";
import {itemDescription} from "./inventory-view.mjs";
const labels={
 ru:{title:"Охота",win:"Победа",loss:"Поражение",round:"Раунд",dealt:"Нанесено",received:"Получено",health:"Здоровье",enemy:"Здоровье врага",xp:"Опыт",retry:"Повторить запрос",busy:"Сражение…",error:"Не удалось получить результат"},
 uk:{title:"Полювання",win:"Перемога",loss:"Поразка",round:"Раунд",dealt:"Завдано",received:"Отримано",health:"Здоров’я",enemy:"Здоров’я ворога",xp:"Досвід",retry:"Повторити запит",busy:"Бій…",error:"Не вдалося отримати результат"},
 en:{title:"Hunt",win:"Victory",loss:"Defeat",round:"Round",dealt:"Damage dealt",received:"Damage taken",health:"Health",enemy:"Enemy health",xp:"Experience",retry:"Retry request",busy:"Fighting…",error:"Could not retrieve result"}
};
export function renderHuntReport(root,{state,language="ru",onRetry}){
 const t=Object.hasOwn(labels,language)?labels[language]:labels.ru;
 const doc=root.ownerDocument;
 const node=(tag,value)=>{const n=doc.createElement(tag);n.textContent=value;return n;};
 const bossTitle=({ru:"Битва с боссом",uk:"Битва з босом",en:"Boss battle"})[language]??"Boss battle";
 root.replaceChildren(node("h3",state.result?.bossId?bossTitle:t.title));
 root.classList.add("hunt-report");
 const status=node("p",state.busy?t.busy:state.error?t.error:"");status.setAttribute("role","status");root.append(status);
 if(state.pending&&!state.busy&&typeof onRetry==="function"){
 const retry=node("button",t.retry);retry.type="button";retry.addEventListener("click",onRetry);root.append(retry);
 }
 if(!state.result)return;
 const r=state.result;
 root.append(node("h4",r.victory?t.win:t.loss),node("p",t.xp+": +"+r.xp));
 const last=r.rounds.at(-1);if(last)root.append(node("p",t.health+": "+last.health+" · "+t.round+": "+r.rounds.length));
 const rewardLabels={ru:["Награды","Золото","Кристаллы","Предмет получен — смотри инвентарь"],uk:["Нагороди","Золото","Кристали","Предмет отримано — дивись інвентар"],en:["Rewards","Gold","Crystals","Item received — see inventory"]};
 const a=Object.hasOwn(rewardLabels,language)?rewardLabels[language]:rewardLabels.ru;
 if(r.reward||r.lootItemId){
 const rewards=doc.createElement("section");rewards.className="hunt-rewards";rewards.append(node("h4",a[0]));
 if(r.reward){const dl=doc.createElement("dl");dl.append(node("dt",a[1]),node("dd","+"+r.reward.gold),node("dt",a[2]),node("dd","+"+r.reward.crystals));rewards.append(dl);}
 if(r.lootItemId){rewards.append(node("p",a[3]));const description=itemDescription(r.loot,language);if(description)rewards.append(node("p",description));}
 root.append(rewards);
 }
 const materials=materialDescription(r.materials,language);if(materials)root.append(node("p",materials));
 const list=doc.createElement("ol");list.className="hunt-rounds";
 for(const round of r.rounds){
 const item=doc.createElement("li");item.append(node("strong",t.round+" "+round.turn));
 const dl=doc.createElement("dl");
 for(const [key,value] of [["dealt",round.dealt],["received",round.received],["health",round.health],["enemy",round.enemyHealth]])dl.append(node("dt",t[key]),node("dd",String(value)));
 item.append(dl);list.append(item);
 }
 const details=doc.createElement("details");details.append(node("summary",({ru:"Подробности боя",uk:"Подробиці бою",en:"Battle details"})[language]??"Battle details"),list);root.append(details);
}
