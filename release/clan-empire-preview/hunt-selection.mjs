// Preview display catalog only; server independently enforces eligibility.
const enemies=Object.freeze([
 ["forest_beast",1,"Лесной зверь","Лісовий звір","Forest beast"],
 ["wild_wolf",5,"Дикий волк","Дикий вовк","Wild wolf"],
 ["dark_hunter",10,"Тёмный охотник","Темний мисливець","Dark hunter"],
 ["pack_leader",25,"Вожак стаи","Ватажок зграї","Pack leader"],
 ["ancient_predator",50,"Древний хищник","Стародавній хижак","Ancient predator"]
].map(Object.freeze));
const labels={ru:["Противники","Уровень","Атаковать","Закрыто"],uk:["Противники","Рівень","Атакувати","Закрито"],en:["Enemies","Level","Attack","Locked"]};
export function huntChoices(level,language="ru",state={}){
 const lang=Object.hasOwn(labels,language)?language:"ru";
 const index={ru:2,uk:3,en:4}[lang];
 return enemies.map(([id,minLevel,...names])=>({id,minLevel,name:names[index-2],unlocked:Number.isSafeInteger(level)&&level>=minLevel&&level<=100,disabled:!!state.busy||!!state.pending||!Number.isSafeInteger(level)||level<minLevel||level>100}));
}
export function renderHuntSelection(root,{level,language="ru",state,onAttack}){
 const t=Object.hasOwn(labels,language)?labels[language]:labels.ru;
 const doc=root.ownerDocument;
 const node=(tag,value)=>{const n=doc.createElement(tag);n.textContent=value;return n;};
 root.replaceChildren(node("h3",t[0]));root.classList.add("hunt-report","hunt-selection");
 for(const enemy of huntChoices(level,language,state)){
 const row=doc.createElement("section");row.className="hunt-enemy";
 row.append(node("strong",enemy.name),node("p",t[1]+" "+enemy.minLevel));
 const button=node("button",enemy.unlocked?t[2]:t[3]);button.type="button";button.disabled=enemy.disabled||typeof onAttack!=="function";
 button.addEventListener("click",()=>{if(!button.disabled)onAttack(enemy.id);});row.append(button);root.append(row);
 }
}
