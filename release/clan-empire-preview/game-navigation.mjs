const labels={ru:["Главная","Персонаж","Битвы","Клан","Мир"],uk:["Головна","Персонаж","Битви","Клан","Світ"],en:["Home","Character","Battles","Clan","World"]};
const ids=["home","character","battles","clan","world"];
export function navigationItems(language="ru",active="home"){
 const names=Object.hasOwn(labels,language)?labels[language]:labels.ru;
 return ids.map((id,i)=>Object.freeze({id,label:names[i],active:id===active,enabled:i<3}));
}
export function renderNavigation(root,{language="ru",active="home",onSelect}){
 const doc=root.ownerDocument;
 root.replaceChildren();
 for(const item of navigationItems(language,active)){
 const button=doc.createElement("button");button.type="button";button.textContent=item.label;button.disabled=!item.enabled;
 if(item.active)button.setAttribute("aria-current","page");
 button.addEventListener("click",()=>{if(item.enabled)onSelect(item.id);});
 root.append(button);
 }
}
