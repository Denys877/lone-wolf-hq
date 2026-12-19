// Read-only shop and inventory preview. No client-side purchases or grants.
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
let model=null,tab="shop";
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
function node(tag,text){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;}
function render(){
 const root=document.getElementById("lw-profile-cosmetics");if(!root)return;
 const name=document.getElementById("profile-name");
 const visible=root.dataset.enabled==="true"&&!!model;
 root.hidden=!visible;
 if(name){delete name.dataset.lwCosmeticFrame;if(visible&&model.equipped.frame)name.dataset.lwCosmeticFrame=model.equipped.frame;}
 if(!visible){root.replaceChildren();return;}
 const lang=document.documentElement.lang.replace(/^ua$/,"uk").split("-")[0],i=lang==="en"?3:lang==="uk"?2:1;
 const l=i===3?["Wolf shop","Shop","Inventory","Owned","Equipped","Not available","No items yet","fangs","Preview only"]:i===2?["Вовча крамниця","Крамниця","Інвентар","Придбано","Одягнено","Недоступно","Поки немає предметів","іклів","Лише перегляд"]:["Волчья лавка","Лавка","Инвентарь","Куплено","Надето","Недоступно","Пока нет предметов","клыков","Только просмотр"];
 const heading=node("h3",l[0]),nav=node("div");nav.className="lw-cosmetic-tabs";
 for(const [key,label] of [["shop",l[1]],["inventory",l[2]]]){const b=node("button",label);b.type="button";b.setAttribute("aria-pressed",String(tab===key));b.onclick=()=>{tab=key;render();};nav.append(b);}
 const list=node("div");list.className="lw-cosmetic-grid";
 const visibleItems=model.catalog.filter(x=>tab==="inventory"?model.owned.includes(x.item_id):x.available);
 for(const x of visibleItems){
  const card=node("article");card.className="lw-cosmetic-item";card.dataset.item=x.item_id;
  const icon=node("span",items[x.item_id][4]);icon.className="lw-cosmetic-icon";icon.setAttribute("aria-hidden","true");
  const owned=model.owned.includes(x.item_id),equipped=model.equipped[x.category]===x.item_id;
  card.append(icon,node("strong",items[x.item_id][i]),node("small",equipped?l[4]:owned?l[3]:x.available?x.cost+" "+l[7]:l[5]));list.append(card);
 }
 if(!visibleItems.length)list.append(node("p",l[6]));
 root.replaceChildren(heading,nav,list,node("small",l[8]));
}
window.lwCosmeticsApply=value=>{
 model=valid(value)?{catalog:value.catalog.map(x=>({...x})),owned:[...value.owned],equipped:{...value.equipped}}:null;
 if(!model)tab="shop";render();return !!model;
};
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",render,{once:true});else render();
})();
