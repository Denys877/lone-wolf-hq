// Read-only estate view. Does not grant levels or spend currency.
(()=>{"use strict";
const labels={ru:["Владения","Уровень","Данные недоступны"],uk:["Володіння","Рівень","Дані недоступні"],en:["Estates","Level","Data unavailable"]};
let snapshot=null;
function render(){
 const root=document.getElementById("lw-estates");
 if(!root||!window.LWEstateCatalog)return;
 const lang=document.documentElement.lang.replace(/^ua$/,"uk").split("-")[0];
 const l=labels[lang]||labels.ru;
 const heading=document.createElement("h3");heading.textContent=l[0];
 const list=document.createElement("div");list.className="lw-estate-grid";
 for(const building of window.LWEstateCatalog){
  const card=document.createElement("article");card.className="lw-estate-card";
  const name=document.createElement("h4");name.textContent=building.names[lang]||building.names.ru;
  const level=snapshot?.[building.id];const valid=Number.isInteger(level)&&level>=1&&level<=5;
  const status=document.createElement("p");status.textContent=valid?l[1]+" "+["I","II","III","IV","V"][level-1]:l[2];
  const progress=document.createElement("progress");progress.max=5;progress.value=valid?level:0;progress.hidden=!valid;progress.setAttribute("aria-label",name.textContent+" — "+l[1]);
  card.append(name,status,progress);list.append(card);
 }
 root.replaceChildren(heading,list);
}
// Accept only a complete, validated server read model. No local currency mutation.
window.lwEstateApplyReadModel=value=>{
 const catalog=window.LWEstateCatalog;
 if(!catalog||!value||!Number.isSafeInteger(value.fang_balance)||value.fang_balance<0||!value.levels||!catalog.every(b=>Number.isInteger(value.levels[b.id])&&value.levels[b.id]>=1&&value.levels[b.id]<=5)){
  window.lwEstateSetSnapshot(null);return false;
 }
 window.lwEstateSetSnapshot(value.levels);return true;
};
window.lwEstateSetSnapshot=value=>{snapshot=value&&typeof value==="object"?Object.fromEntries(window.LWEstateCatalog.map(b=>[b.id,value[b.id]])):null;render();};
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",render,{once:true});else render();
})();
