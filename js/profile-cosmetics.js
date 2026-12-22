// Server-authorized shop and inventory. No client-side grants.
(()=>{
"use strict";
const items=Object.freeze({
 "frame-bronze":["frame","Бронзовая рамка","Бронзова рамка","Bronze frame","◇"],
 "frame-silver":["frame","Серебряная рамка","Срібна рамка","Silver frame","◇"],
 "frame-gold":["frame","Золотая рамка","Золота рамка","Gold frame","◇"],
 "crest-moon":["crest","Лунный волк","Місячний вовк","Moon wolf","☾"],
 "crest-forest":["crest","Лесной волк","Лісовий вовк","Forest wolf","♧"],
 "ornament-rune":["ornament","Древняя руна","Стародавня руна","Ancient rune","ᛟ"]
});
let model=null,tab="shop",filter="all";
const has=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
function valid(v){
 if(!object(v)||v.enabled!==true||!Array.isArray(v.catalog)||!Array.isArray(v.owned)||!object(v.equipped))return false;
 if(v.catalog.length>Object.keys(items).length||v.owned.length>v.catalog.length)return false;
 const seen=new Set();
 for(const x of v.catalog){
  if(!object(x)||typeof x.item_id!=="string"||!has(items,x.item_id)||seen.has(x.item_id)||x.category!==items[x.item_id][0]||!Number.isSafeInteger(x.cost)||x.cost<1||x.cost>2147483647||typeof x.available!=="boolean")return false;
  seen.add(x.item_id);
 }
 const owned=new Set(v.owned);
 if(owned.size!==v.owned.length||v.owned.some(x=>typeof x!=="string"||!seen.has(x)))return false;
 return Object.entries(v.equipped).every(([category,id])=>owned.has(id)&&items[id][0]===category);
}
window.lwCosmeticsAllows=input=>{
 if(!model||!object(input))return false;
 const x=model.catalog.find(c=>c.item_id===input.item);
 if(input.action==="buy")return !!x&&x.available&&!model.owned.includes(x.item_id)&&input.cost===x.cost;
 if(input.action==="equip")return input.item===null?has(model.equipped,input.category):!!x&&x.category===input.category&&model.owned.includes(x.item_id)&&model.equipped[x.category]!==x.item_id;
 return false;
};
function node(tag,text){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;}
function render(){
 const root=document.getElementById("lw-profile-cosmetics");if(!root)return;
 const name=document.getElementById("profile-name");
 const visible=root.dataset.enabled==="true"&&!!model;
 root.hidden=!visible;
 if(name){delete name.dataset.lwCosmeticFrame;if(visible&&model.equipped.frame)name.dataset.lwCosmeticFrame=model.equipped.frame;}
 const ornaments=document.getElementById("lw-profile-ornaments");
 if(ornaments){ornaments.hidden=!visible;ornaments.replaceChildren();}
 if(!visible){root.replaceChildren();return;}
 const lang=document.documentElement.lang.replace(/^ua$/,"uk").split("-")[0],i=lang==="en"?3:lang==="uk"?2:1;
 const l=i===3?["Wolf shop","Shop","Inventory","Owned","Equipped","Not available","No items yet","fangs","Preview only"]:i===2?["Вовча крамниця","Крамниця","Інвентар","Придбано","Одягнено","Недоступно","Поки немає предметів","іклів","Лише перегляд"]:["Волчья лавка","Лавка","Инвентарь","Куплено","Надето","Недоступно","Пока нет предметов","клыков","Только просмотр"];
 if(ornaments){
  for(const category of ["crest","ornament"]){const id=model.equipped[category];if(id){const mark=node("span",items[id][4]+" "+items[id][i]);mark.className="lw-cosmetic-mark";ornaments.append(mark);}}
  ornaments.hidden=ornaments.children.length===0;
 }
 const writes=root.dataset.writeEnabled==="true";
 const retry=writes?window.lwCosmeticsRetry?.():null;
 const actions=i===3?["Buy","Equip","Remove","Not enough fangs"]:i===2?["Купити","Одягнути","Зняти","Недостатньо іклів"]:["Купить","Надеть","Снять","Недостаточно клыков"];
 const heading=node("h3",l[0]),nav=node("div");nav.className="lw-cosmetic-tabs";
 for(const [key,label] of [["shop",l[1]],["inventory",l[2]]]){const b=node("button",label);b.type="button";b.setAttribute("aria-pressed",String(tab===key));b.onclick=()=>{tab=key;render();};nav.append(b);}
 const categories=node("div");categories.className="lw-cosmetic-tabs";
 const categoryLabels=i===3?["All","Frames","Titles","Ornaments"]:i===2?["Усі","Рамки","Титули","Прикраси"]:["Все","Рамки","Титулы","Украшения"];
 for(const [index,key] of ["all","frame","crest","ornament"].entries()){const b=node("button",categoryLabels[index]);b.type="button";b.setAttribute("aria-pressed",String(filter===key));b.onclick=()=>{filter=key;render();};categories.append(b);}
 const list=node("div");list.className="lw-cosmetic-grid";
 const visibleItems=model.catalog.filter(x=>(filter==="all"||x.category===filter)&&(tab==="inventory"?model.owned.includes(x.item_id):x.available));
 for(const x of visibleItems){
  const card=node("article");card.className="lw-cosmetic-item";card.dataset.item=x.item_id;
  const icon=node("span",items[x.item_id][4]);icon.className="lw-cosmetic-icon";icon.setAttribute("aria-hidden","true");
  const owned=model.owned.includes(x.item_id),equipped=model.equipped[x.category]===x.item_id;
  card.append(icon,node("strong",items[x.item_id][i]),node("small",equipped?l[4]:owned?l[3]:x.available?x.cost+" "+l[7]:l[5]));
  if(writes){
   const enough=Number.isSafeInteger(window.lwEstateBalance?.())&&window.lwEstateBalance()>=x.cost;
   const b=node("button",owned?(equipped?actions[2]:actions[1]):enough?actions[0]:actions[3]);b.type="button";
   b.disabled=!!retry||!window.lwCosmeticsAvailable?.()||(!owned&&(!x.available||!enough));
   b.onclick=()=>window.lwCosmeticsSubmit?.(owned?{action:"equip",category:x.category,item:equipped?null:x.item_id}:{action:"buy",item:x.item_id,cost:x.cost});
   card.append(b);
  }
  list.append(card);
 }
 if(!visibleItems.length)list.append(node("p",l[6]));
 root.replaceChildren(heading,nav,categories,list);
 if(retry&&has(items,retry.item)){
  const panel=node("div");panel.className="lw-cosmetic-recovery";
  const labels=i===3?["Unconfirmed purchase","Recover purchase"]:i===2?["Непідтверджена покупка","Відновити покупку"]:["Неподтверждённая покупка","Восстановить покупку"];
  panel.append(node("strong",labels[0]),node("p",items[retry.item][i]+" — "+retry.cost+" "+l[7]));
  const button=node("button",labels[1]);button.type="button";button.disabled=!window.lwCosmeticsAvailable?.();button.onclick=()=>window.lwCosmeticsSubmit?.(retry);panel.append(button);root.append(panel);
 }
 if(!writes)root.append(node("small",l[8]));
}
window.lwCosmeticsRender=render;
window.lwCosmeticsApply=value=>{
 model=valid(value)?{catalog:value.catalog.map(x=>({...x})),owned:[...value.owned],equipped:{...value.equipped}}:null;
 if(!model){tab="shop";filter="all";}render();return !!model;
};
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",render,{once:true});else render();
})();
