const labels={ru:["Золото","Кристаллы","Энергия"],uk:["Золото","Кристали","Енергія"],en:["Gold","Crystals","Energy"]};
export function renderWallet(root,{lang="ru",wallet=null,character=null}={}){
 const doc=root.ownerDocument,t=labels[lang]??labels.ru;
 const values=[wallet?.gold,wallet?.crystals,character?character.energy+"/"+character.maxEnergy:null];
 const frag=doc.createDocumentFragment();
 for(let i=0;i<3;i++){
 const cell=doc.createElement("div");cell.className="resource-cell";
 const name=doc.createElement("span");name.textContent=t[i];
 const value=doc.createElement("strong");value.textContent=values[i]===null||values[i]===undefined?"—":typeof values[i]==="number"?values[i].toLocaleString(lang==="uk"?"uk-UA":lang==="en"?"en-US":"ru-RU"):values[i];
 cell.append(name,value);frag.append(cell);
 }
 root.replaceChildren(frag);
}
