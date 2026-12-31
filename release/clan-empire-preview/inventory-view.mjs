import {isOpen,remember} from "./fold.mjs";
import {itemName} from "./item-names.mjs";
import {itemArtwork} from "./item-artwork.mjs";
import {combatStatsRows} from "./combat-stats-view.mjs";
const slots=["helmet","armor","weapon","gloves","shield","boots","amulet","ring","artifact"];
const words={
 ru:["Шлем","Броня","Оружие","Перчатки","Щит","Сапоги","Амулет","Кольцо","Артефакт","Инвентарь","Рюкзак","Надеть","Снять","Сила","Защита","Выносливость","Пусто","Обычный","Необычный","Редкий","Эпический","Легендарный"],
 uk:["Шолом","Броня","Зброя","Рукавиці","Щит","Чоботи","Амулет","Перстень","Артефакт","Інвентар","Рюкзак","Одягнути","Зняти","Сила","Захист","Витривалість","Порожньо","Звичайний","Незвичайний","Рідкісний","Епічний","Легендарний"],
 en:["Helmet","Armor","Weapon","Gloves","Shield","Boots","Amulet","Ring","Artifact","Inventory","Backpack","Equip","Unequip","Strength","Defense","Endurance","Empty","Common","Uncommon","Rare","Epic","Legendary"],
 ar:["خوذة","درع","سلاح","قفازات","ترس","حذاء","تميمة","خاتم","أثر","الأغراض","الحقيبة","ارتداء","خلع","القوة","الدفاع","التحمل","فارغ","عادي","جيد","نادر","ملحمي","أسطوري"],
 zh:["头盔","护甲","武器","手套","盾牌","靴子","护符","戒指","神器","物品","背包","装备","卸下","力量","防御","耐力","空","普通","优秀","稀有","史诗","传说"],
 fr:["Casque","Armure","Arme","Gants","Bouclier","Bottes","Amulette","Anneau","Artefact","Inventaire","Sac à dos","Équiper","Retirer","Force","Défense","Endurance","Vide","Commun","Peu commun","Rare","Épique","Légendaire"]
};
// The level an item asks for, the same for every slot (item-catalog.mjs of the server).
export const ITEM_LEVELS=Object.freeze({common:1,uncommon:10,rare:25,epic:50,legendary:100});
const rarities=["common","uncommon","rare","epic","legendary"];
export function itemDescription(item,language="ru"){
 const w=words[language]??words.ru;
 if(!item||!slots.includes(item.slot)||!rarities.includes(item.rarity))return null;
 const name=itemName(item.templateId??item.id,language)??w[slots.indexOf(item.slot)];
 const rank=Number.isSafeInteger(item.upgrade)&&item.upgrade>0&&item.upgrade<=5?" +"+item.upgrade:"";
 const bonuses=["strength","defense","endurance"].flatMap((key,i)=>{
  const value=item.bonuses?.[key];
  return Number.isSafeInteger(value)&&value>0?[w[13+i]+": +"+value]:[];
 });
 return [name+rank,w[17+rarities.indexOf(item.rarity)],...bonuses].join(" · ");
}
export function equipmentDelta(item,equipped){if(!item||equipped&&item.slot!==equipped.slot)return null;return Object.fromEntries(["strength","defense","endurance"].map(k=>[k,(item.bonuses?.[k]??0)-(equipped?.bonuses?.[k]??0)]));}
const filters=new WeakMap();
// Keep disclosure state on the existing panel, across snapshot/price refreshes.
const disclosures=new WeakMap();
export function sectionDisclosure(root,key,title,container=root,open=false){
 const state=disclosures.get(root)??new Map();disclosures.set(root,state);
 const doc=root.ownerDocument,details=doc.createElement("details"),summary=doc.createElement("summary"),body=doc.createElement("div");
 details.className="section-disclosure";details.dataset.section=key;
 details.open=state.get(key)?.open??isOpen(doc,"part-"+key,open);
 summary.onclick=()=>remember(doc,"part-"+key,!details.open);
 summary.className="section-disclosure-heading";summary.textContent=title;
 body.className="section-disclosure-content";
 details.append(summary,body);container.append(details);state.set(key,details);
 return body;
}
export function usesSectionDisclosures(root){return root.ownerDocument?.body?.classList?.contains("closed-alpha")===true;}
export function filterBag(items,slot="all",rarity="all"){return items.filter(i=>!i.equipped&&(slot==="all"||i.slot===slot)&&(rarity==="all"||i.rarity===rarity));}
export function renderInventory(root,{inventory,language="ru",busy=false,onChange,onSell,salePrice,resources,collapsible=usesSectionDisclosures(root)}){
 const w=words[language]??words.ru;
 const doc=root.ownerDocument;
 const el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 root.replaceChildren();
 if(!inventory){if(!collapsible)root.append(el("h2","inventory-title",w[9]));return;}
 const gearRoot=collapsible?sectionDisclosure(root,"inventory",w[9]):root;
 if(!collapsible)root.append(el("h2","inventory-title",w[9]));
 const cell=(item,slot)=>{
 const n=el("div","inventory-cell");
 n.append(el("span","inventory-slot",slot?w[slots.indexOf(slot)]:""));if(!item)n.classList?.add("cell-empty");
 if(item){
 n.dataset.rarity=item.rarity;
 n.append(el("span","inventory-rarity",w[17+rarities.indexOf(item.rarity)]));
 const description=itemDescription(item,language);if(description)n.append(itemArtwork(doc,item.templateId,description),el("span","inventory-item-description",description));
 if(!item.equipped&&item.bonuses&&inventory.items.filter(i=>i.equipped&&i.slot===item.slot).every(i=>i.bonuses)){const delta=equipmentDelta(item,inventory.items.find(i=>i.equipped&&i.slot===item.slot));if(delta){const comparison=el("div","inventory-comparison");comparison.append(el("span","",({ru:"При замене",uk:"При заміні",en:"On equip",ar:"بعد الارتداء",zh:"装备后",fr:"Une fois équipé"})[language]??"On equip"));Object.entries(delta).forEach(([k,v],i)=>{if(v!==0)comparison.append(el("span",v>0?"delta-positive":"delta-negative",w[13+i]+": "+(v>0?"+":"")+v));});if(Object.values(delta).every(v=>v===0))comparison.append(el("span","",({ru:"Без изменений",uk:"Без змін",en:"No change",ar:"بلا تغيير",zh:"没有变化",fr:"Aucun changement"})[language]??"No change"));n.append(comparison);}}
 const button=el("button","inventory-action",item.equipped?w[12]:w[11]);button.type="button";button.disabled=busy||typeof onChange!=="function";
 button.addEventListener("click",()=>onChange?.(item.id,item.equipped?"unequip":"equip"));n.append(button);
 if(!item.equipped&&typeof onSell==="function"&&typeof salePrice==="function"){
  n.append(saleButton(doc,item,language,salePrice(item.templateId),busy,onSell,"inventory-action"));
 }
 }
 return n;
 };
 const gear=el("div","inventory-gear");
 for(const slot of slots)gear.append(cell(inventory.items.find(i=>i.equipped&&i.slot===slot),slot));
 gearRoot.append(gear);
 const bag=inventory.items.filter(i=>!i.equipped);
 const bagTitle=w[10]+" "+bag.length+"/20";
 const bagRoot=collapsible?sectionDisclosure(root,"backpack",bagTitle):root;
 if(!collapsible)root.append(el("h3","inventory-title",bagTitle));
 resources?.(bagRoot);
 const grid=el("div","inventory-bag");
 const filter=filters.get(root)??{slot:"all",rarity:"all"};filters.set(root,filter);
 const t=({ru:["Все","Тип предмета","Редкость","Нет подходящих предметов"],uk:["Усі","Тип предмета","Рідкість","Немає відповідних предметів"],en:["All","Item type","Rarity","No matching items"],ar:["الكل","نوع الغرض","الندرة","لا توجد أغراض مناسبة"],zh:["全部","物品类型","稀有度","没有符合的物品"],fr:["Tout","Type d’objet","Rareté","Aucun objet trouvé"]})[language]??["All","Item type","Rarity","No matching items"];
 const controls=el("div","inventory-filters");
 const count=el("p","inventory-filter-count");
 function drawBag(){const visible=filterBag(inventory.items,filter.slot,filter.rarity);const all=filter.slot==="all"&&filter.rarity==="all";grid.replaceChildren();for(let i=0;i<(all?20:visible.length);i++)grid.append(cell(visible[i],visible[i]?.slot));if(!all&&!visible.length)grid.append(el("p","",t[3]));count.textContent=visible.length+" / "+bag.length;count.hidden=all;}
 for(const [key,options,offset,label] of [["slot",slots,0,t[1]],["rarity",rarities,17,t[2]]]){const wrapper=el("label","",label),select=el("select","");for(const [i,value] of ["all",...options].entries()){const option=el("option","",i===0?t[0]:w[offset+i-1]);option.value=value;select.append(option);}select.value=filter[key];select.onchange=()=>{filter[key]=select.value;drawBag();};wrapper.append(select);controls.append(wrapper);}
 if(typeof salePrice==="function"&&bag.some(item=>salePrice(item.templateId)===null)){
  bagRoot.append(el("p","sale-notice",saleLabels(language)[3]));
 }
 controls.hidden=!bag.length;bagRoot.append(controls,count,grid);drawBag();
 const layout=collapsible&&doc.getElementById?.("equipment-layout");
 if(layout)renderWolfSlots(layout,inventory,language,(slot,index,item)=>{
  doc.querySelector?.(".hall-tabs button:nth-child(2)")?.click();
  const section=(item?gearRoot:bagRoot).parentElement;
  section.open=true;
  if(!item){
   filter.slot=slot;
   filter.rarity="all";
   const [type,rarity]=controls.querySelectorAll("select");
   type.value=slot;
   rarity.value="all";
   drawBag();
  }
  const target=item?gear.children[index]:bag.length?controls:grid;
  target.tabIndex=-1;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:"center"});
 });
 const stats=el("div","inventory-bonuses");
 ["strength","defense","endurance"].forEach((key,i)=>stats.append(el("p","inventory-stat",w[13+i]+": +"+inventory.bonuses[key])));
 gearRoot.append(stats);
 const effective=combatStatsRows(inventory,language);
 if(effective.length){
 const panel=el("dl","inventory-effective-stats");
 for(const row of effective){
 const line=el("div","inventory-effective-row");
 line.append(el("dt","inventory-effective-label",row.label),el("dd","inventory-effective-value",row.value));
 panel.append(line);
 }
 gearRoot.append(panel);
 }
}

// Outline glyphs for the nine equipment positions, in slots order.
const gearPaths=[
 "M3 19V10a9 9 0 0 1 18 0v9l-6 3v-8l4-3-7 1-7-1 4 3v8z M12 2v7",
 "M8 3l-6 3 2 6 3-2-1 11h12l-1-11 3 2 2-6-6-3q-4 7-8 0z M7 14l5 2 5-2",
 "M7 14L18 3l4-1-1 5-11 10M5 12l7 7M8 16l-5 5M2 19l3 3",
 "M7 21l-5-9q0-3 3-1l2 2V5a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v8l-3 6zM7 18h10",
 "M12 2l9 4q0 12-9 16Q3 18 3 6zM12 6v11M7 10h10",
 "M4 3h10l-1 10 7 3q2 1 1 5H3zM4 7h10M4 18h16M9 10h4",
 "M3 3l9 9 9-9M12 10l5 6-5 6-5-6zM12 15v2",
 "M9 8a7 7 0 1 0 6 0M6 5l3-3h6l3 3-6 6zM7 5h10",
 "M12 1l4 7 6 4-6 4-4 7-4-7-6-4 6-4zM12 7l3 5-3 5-3-5z"
];
function renderWolfSlots(layout,inventory,language,activate){
 const doc=layout.ownerDocument,w=words[language]??words.ru;
 const ns="http://www.w3.org/2000/svg";
 layout.querySelectorAll(".wolf-slot").forEach(node=>node.remove());
 slots.forEach((slot,i)=>{
  const item=inventory.items.find(x=>x.equipped&&x.slot===slot);
  const button=doc.createElement("button"),label=doc.createElement("span");
  button.type="button";
  button.className="wolf-slot slot-"+i;
  button.dataset.slot=slot;
  if(item)button.dataset.rarity=item.rarity;
  button.title=w[i]+" · "+(itemDescription(item,language)??w[16]);
  button.setAttribute("aria-label",button.title);
  const icon=doc.createElementNS(ns,"svg"),path=doc.createElementNS(ns,"path");
  icon.setAttribute("viewBox","0 0 24 24");
  icon.setAttribute("aria-hidden","true");
  path.setAttribute("d",gearPaths[i]);
  icon.append(path);
  label.textContent=w[i];
  button.append(icon);
  if(item){
   const art=itemArtwork(doc,item.templateId,"");
   const image=art.querySelector("img");
   if(image)image.loading="eager";
   button.append(art);
   const rank=Number.isSafeInteger(item.upgrade)&&item.upgrade>0?"+"+item.upgrade:"";
   for(const [cls,text] of [["slot-level",ITEM_LEVELS[item.rarity]],["slot-rank",rank]])if(text){const mark=doc.createElement("b");mark.className=cls;mark.textContent=text;button.append(mark);}
  }
  button.append(label);
  button.onclick=()=>activate(slot,i,item);
  layout.append(button);
 });
}

const saleText={
 ru:["Продать","Подтвердить продажу","Отмена","Продажа пока отключена на сервере.","В рюкзаке нет вещей для продажи. Сними предмет в инвентаре."],
 uk:["Продати","Підтвердити продаж","Скасувати","Продаж поки вимкнено на сервері.","Немає речей для продажу. Зніми предмет в інвентарі."],
 en:["Sell","Confirm sale","Cancel","Sales are currently disabled on the server.","No items to sell. Unequip an item first."],
 ar:["بيع","تأكيد البيع","إلغاء","أوقف الخادم البيع مؤقتًا.","لا توجد أغراض للبيع. اخلع غرضًا أولًا."],
 zh:["出售","确认出售","取消","服务器暂时关闭了出售。","没有可出售的物品。请先卸下一件。"],
 fr:["Vendre","Confirmer la vente","Annuler","La vente est désactivée sur le serveur pour l’instant.","Rien à vendre. Retire d’abord un objet."]
};
export function saleLabels(language){return saleText[language]??saleText.ru;}
export function saleButton(doc,item,language,price,busy,onSell,cls){
 const [sell,confirm,cancel,unavailable]=saleLabels(language);
 const button=doc.createElement("button");
 button.type="button";button.className=cls+" sale-action";
 const available=Number.isSafeInteger(price)&&price>0&&!item.equipped&&typeof onSell==="function";
 button.textContent=sell+(available?" · "+price+" 🪙":"");
 button.disabled=busy||!available;
 if(!available){button.title=unavailable;return button;}
 button.onclick=()=>{
  if(button.disabled||!button.isConnected)return;
  const dialog=doc.createElement("dialog");
  dialog.className="sale-confirm";
  const name=doc.createElement("p");
  name.textContent=itemDescription(item,language)??item.templateId;
  const yes=doc.createElement("button"),no=doc.createElement("button");
  no.type=yes.type="button";
  no.textContent=cancel;
  yes.textContent=confirm+" · "+price+" 🪙";
  dialog.append(name,no,yes);
  dialog.addEventListener("close",()=>dialog.remove(),{once:true});
  no.onclick=()=>dialog.close();
  yes.onclick=async()=>{
   if(yes.disabled)return;
   yes.disabled=true;dialog.close();
   if(!button.isConnected||button.disabled)return;
   button.disabled=true;
   try{await onSell(item.id);}finally{if(button.isConnected)button.disabled=false;}
  };
  doc.body.append(dialog);
  dialog.showModal();
 };
 return button;
}
