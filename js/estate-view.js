// Read-only estate view. Does not grant levels or spend currency.
(()=>{"use strict";
const labels={ru:["Владения","Уровень","Данные недоступны"],uk:["Володіння","Рівень","Дані недоступні"],en:["Estates","Level","Data unavailable"]};
let snapshot=null, balance=null, costs=[], canUpgrade=false;
window.lwEstateBalance=()=>balance;
function render(){
 const root=document.getElementById("lw-estates");
 if(!root||!window.LWEstateCatalog)return;
 const lang=document.documentElement.lang.replace(/^ua$/,"uk").split("-")[0];
 const l=labels[lang]||labels.ru;
 const currency=lang==="en"?"Wolf fangs":lang==="uk"?"Вовчі ікла":"Волчьи клыки";
 const next=lang==="en"?"Next upgrade":lang==="uk"?"Наступне покращення":"Следующее улучшение";
 const profile=document.querySelector("[data-estate-fang-balance]");
 if(profile)profile.textContent=currency+": "+(balance===null?"—":balance.toLocaleString());
 const heading=document.createElement("h3");heading.textContent=l[0];
 const list=document.createElement("div");list.className="lw-estate-grid";
 for(const building of window.LWEstateCatalog){
  const card=document.createElement("article");card.className="lw-estate-card";
  const name=document.createElement("h4");name.textContent=building.names[lang]||building.names.ru;
  const level=snapshot?.[building.id];const valid=Number.isInteger(level)&&level>=1&&level<=5;
  const status=document.createElement("p");status.textContent=valid?l[1]+" "+["I","II","III","IV","V"][level-1]:l[2];
  const progress=document.createElement("progress");progress.max=5;progress.value=valid?level:0;progress.hidden=!valid;progress.setAttribute("aria-label",name.textContent+" — "+l[1]);
  card.append(name,status,progress);
  const price=valid&&level<5?costs.find(c=>c.building_id===building.id&&c.target_level===level+1):null;
  if(price){
   const p=document.createElement("small");p.textContent=next+": "+price.cost.toLocaleString();card.append(p);
   if(canUpgrade&&root.dataset.upgradeEnabled==="true"){
    const button=document.createElement("button");button.type="button";
    const enough=balance!==null&&balance>=price.cost;
    button.textContent=enough?(lang==="en"?"Upgrade":lang==="uk"?"Покращити":"Улучшить"):(lang==="en"?"Not enough fangs":lang==="uk"?"Недостатньо іклів":"Недостаточно клыков");
    button.disabled=!enough||!window.lwEstatePurchaseAvailable?.();
    button.onclick=()=>window.lwEstatePurchase?.(building.id,level,price.cost);card.append(button);
   }
  }
  list.append(card);
 }
 const wallet=document.createElement("p");wallet.textContent=currency+": "+(balance===null?"—":balance.toLocaleString());
 root.replaceChildren(heading,wallet,list);
}
// Accept only a complete, validated server read model. No local currency mutation.
window.lwEstateApplyReadModel=value=>{
 const catalog=window.LWEstateCatalog;
 if(!catalog||!value||!Number.isSafeInteger(value.fang_balance)||value.fang_balance<0||!value.levels||!catalog.every(b=>Number.isInteger(value.levels[b.id])&&value.levels[b.id]>=1&&value.levels[b.id]<=5)){
  balance=null;costs=[];canUpgrade=false;window.lwEstateSetSnapshot(null);return false;
 }
 balance=value.fang_balance;canUpgrade=value.can_upgrade===true;
 costs=Array.isArray(value.costs)?value.costs.filter(c=>c&&catalog.some(b=>b.id===c.building_id)&&Number.isInteger(c.target_level)&&c.target_level>=2&&c.target_level<=5&&Number.isSafeInteger(c.cost)&&c.cost>0).map(c=>({...c})):[];
 window.lwEstateSetSnapshot(value.levels);return true;
};
window.lwEstateSetSnapshot=value=>{snapshot=value&&typeof value==="object"?Object.fromEntries(window.LWEstateCatalog.map(b=>[b.id,value[b.id]])):null;render();};
window.lwEstateRender=render;
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",render,{once:true});else render();
})();
