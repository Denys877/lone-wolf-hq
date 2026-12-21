// Read-only estate view. Does not grant levels or spend currency.
(()=>{"use strict";
const labels={ru:["Владения","Уровень","Данные недоступны"],uk:["Володіння","Рівень","Дані недоступні"],en:["Estates","Level","Data unavailable"]};
let snapshot=null, balance=null, costs=[], canUpgrade=false, treasury=null, canSpendTreasury=false;
window.lwEstateTreasury=()=>treasury?{...treasury}:null;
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
 const tLabels=lang==="en"?["Pack treasury","Your contributions"]:lang==="uk"?["Скарбниця зграї","Ваші внески"]:["Казна стаи","Ваши взносы"];
 const contribution=document.querySelector("[data-estate-contributed]");
 if(contribution){contribution.hidden=!treasury;contribution.textContent=treasury?tLabels[1]+": "+treasury.contributed.toLocaleString():"";}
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
  if(price&&treasury&&canSpendTreasury&&root.dataset.treasuryWriteEnabled==="true"){
   const button=document.createElement("button");button.type="button";button.textContent=lang==="en"?"Upgrade from treasury":lang==="uk"?"Покращити з казни":"Улучшить из казны";
   button.disabled=treasury.balance<price.cost||!window.lwEstateTreasuryAvailable?.()||!!window.lwEstateTreasuryRetry?.();
   button.onclick=()=>window.lwEstateTreasurySubmit?.({action:"upgrade",building:building.id,level,cost:price.cost});card.append(button);
  }
  // Only the authoritative level selects artwork; never guess or reuse an older level.
  if(valid){
   const artwork=building.levels[level-1].artwork;
   const frame=document.createElement("div");frame.className="lw-estate-art";frame.dataset.level=String(level);frame.dataset.state="loading";
   const placeholder=document.createElement("span");placeholder.className="lw-estate-art-placeholder";placeholder.textContent=lang==="en"?"Illustration pending":lang==="uk"?"Ілюстрація готується":"Иллюстрация готовится";
   const image=document.createElement("img");image.alt=name.textContent+" — "+status.textContent;image.loading="lazy";image.decoding="async";image.hidden=false;
   image.onload=()=>{frame.dataset.state="ready";image.hidden=false;placeholder.hidden=true;};
   image.onerror=()=>{frame.dataset.state="unavailable";image.hidden=true;placeholder.hidden=false;};
   frame.append(image,placeholder);image.src=artwork;card.append(frame);
  }
  list.append(card);
 }
 const wallet=document.createElement("p");wallet.textContent=currency+": "+(balance===null?"—":balance.toLocaleString());
 if(treasury){
  const panel=document.createElement("div");panel.className="lw-estate-treasury";
  const name=document.createElement("h4");name.textContent=tLabels[0];
  const total=document.createElement("p");total.textContent=currency+": "+treasury.balance.toLocaleString();
  const own=document.createElement("p");own.textContent=tLabels[1]+": "+treasury.contributed.toLocaleString();
  panel.append(name,total,own);
  if(root.dataset.treasuryWriteEnabled==="true"){
   const retry=window.lwEstateTreasuryRetry?.();
   if(retry){
    const button=document.createElement("button");button.type="button";button.textContent=(lang==="en"?"Retry operation":lang==="uk"?"Повторити операцію":"Повторить операцию")+" · "+(retry.amount??retry.cost);
    button.disabled=!window.lwEstateTreasuryAvailable?.();button.onclick=()=>window.lwEstateTreasurySubmit?.(retry);panel.append(button);
   }else{
    const input=document.createElement("input");input.type="number";input.inputMode="numeric";input.min="1";input.max=String(Math.min(balance,2147483647));input.step="1";
    input.setAttribute("aria-label",lang==="en"?"Contribution amount":lang==="uk"?"Сума внеску":"Сумма взноса");
    const button=document.createElement("button");button.type="button";button.textContent=lang==="en"?"Contribute fangs":lang==="uk"?"Внести ікла":"Внести клыки в казну";
    button.disabled=true;input.disabled=balance<1||!window.lwEstateTreasuryAvailable?.();
    input.oninput=()=>{const n=Number(input.value);button.disabled=!Number.isInteger(n)||n<1||n>balance||n>2147483647||!window.lwEstateTreasuryAvailable?.();};
    button.onclick=()=>window.lwEstateTreasurySubmit?.({action:"contribute",amount:Number(input.value)});panel.append(input,button);
    const all=document.createElement("button");all.type="button";all.textContent=lang==="en"?"Contribute all":lang==="uk"?"Віддати все":"Отдать всё";
    all.disabled=balance<1||balance>2147483647||!window.lwEstateTreasuryAvailable?.();
    const displayedBalance=balance;
    all.onclick=()=>window.lwEstateTreasurySubmit?.({action:"contribute",amount:displayedBalance});panel.append(all);
   }
  }
  root.replaceChildren(heading,wallet,panel,list);
 }else root.replaceChildren(heading,wallet,list);
 // The tree is a read-only projection of this same validated model.
 try{window.lwEstateTreeUpdate?.(snapshot,costs);}catch(error){console.warn("Estate tree render",error);}
}
// Accept only a complete, validated server read model. No local currency mutation.
window.lwEstateApplyReadModel=value=>{
 const catalog=window.LWEstateCatalog;
 const t=value?.treasury;
 const invalidTreasury=t!==undefined&&(!t||typeof t.enabled!=="boolean"||(t.enabled&&(!Number.isSafeInteger(t.balance)||t.balance<0||!Number.isSafeInteger(t.contributed)||t.contributed<0)));
 if(invalidTreasury||!catalog||!value||!Number.isSafeInteger(value.fang_balance)||value.fang_balance<0||!value.levels||!catalog.every(b=>Number.isInteger(value.levels[b.id])&&value.levels[b.id]>=1&&value.levels[b.id]<=5)){
  balance=null;costs=[];canUpgrade=false;treasury=null;canSpendTreasury=false;window.lwCosmeticsApply?.(null);window.lwEstateSetSnapshot(null);return false;
 }
 balance=value.fang_balance;treasury=t?.enabled===true?{balance:t.balance,contributed:t.contributed}:null;canUpgrade=value.can_upgrade===true&&!treasury;canSpendTreasury=value.can_spend_treasury===true&&!!treasury;
 costs=Array.isArray(value.costs)?value.costs.filter(c=>c&&catalog.some(b=>b.id===c.building_id)&&Number.isInteger(c.target_level)&&c.target_level>=2&&c.target_level<=5&&Number.isSafeInteger(c.cost)&&c.cost>0).map(c=>({...c})):[];
 window.lwCosmeticsApply?.(value.cosmetics);window.lwEstateSetSnapshot(value.levels);return true;
};
window.lwEstateSetSnapshot=value=>{snapshot=value&&typeof value==="object"?Object.fromEntries(window.LWEstateCatalog.map(b=>[b.id,value[b.id]])):null;render();};
window.lwEstateRender=render;
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",render,{once:true});else render();
})();
