import {isOpen,remember,roomy} from "./fold.mjs";
import {itemName,setName} from "./item-names.mjs";
import {itemArtwork} from "./item-artwork.mjs";
import {ALL_ITEMS,ALL_RARITIES,SET_IDS,lookOf} from "./set-world.mjs";
import {glowOf,statAt} from "./forge-world.mjs";
import {combatStatsRows} from "./combat-stats-view.mjs";
const slots=["helmet","armor","weapon","gloves","shield","boots","amulet","ring","artifact"];
const words={
 ru:["Шлем","Броня","Оружие","Перчатки","Щит","Сапоги","Амулет","Кольцо","Артефакт","Инвентарь","Рюкзак","Надеть","Снять","Сила","Защита","Выносливость","Пусто","Обычный","Необычный","Редкий","Эпический","Легендарный","Мифический"],
 uk:["Шолом","Броня","Зброя","Рукавиці","Щит","Чоботи","Амулет","Перстень","Артефакт","Інвентар","Рюкзак","Одягнути","Зняти","Сила","Захист","Витривалість","Порожньо","Звичайний","Незвичайний","Рідкісний","Епічний","Легендарний","Міфічний"],
 en:["Helmet","Armor","Weapon","Gloves","Shield","Boots","Amulet","Ring","Artifact","Inventory","Backpack","Equip","Unequip","Strength","Defense","Endurance","Empty","Common","Uncommon","Rare","Epic","Legendary","Mythic"],
 ar:["خوذة","درع","سلاح","قفازات","ترس","حذاء","تميمة","خاتم","أثر","الأغراض","الحقيبة","ارتداء","خلع","القوة","الدفاع","التحمل","فارغ","عادي","جيد","نادر","ملحمي","أسطوري","خرافي"],
 zh:["头盔","护甲","武器","手套","盾牌","靴子","护符","戒指","神器","物品","背包","装备","卸下","力量","防御","耐力","空","普通","优秀","稀有","史诗","传说","神话"],
 fr:["Casque","Armure","Arme","Gants","Bouclier","Bottes","Amulette","Anneau","Artefact","Inventaire","Sac à dos","Équiper","Retirer","Force","Défense","Endurance","Vide","Commun","Peu commun","Rare","Épique","Légendaire","Mythique"]
};
// The level an item asks for, the same for every slot (item-catalog.mjs of the server).
export const ITEM_LEVELS=Object.freeze({common:1,uncommon:10,rare:25,epic:50,legendary:100,mythic:100});
const rarities=ALL_RARITIES;
export function itemDescription(item,language="ru"){
 const w=words[language]??words.ru;
 if(!item||!slots.includes(item.slot)||!rarities.includes(item.rarity))return null;
 const name=itemName(item.templateId??item.id,language)??w[slots.indexOf(item.slot)];
 const rank=Number.isSafeInteger(item.upgrade)&&item.upgrade>0&&item.upgrade<=15?" +"+item.upgrade:"";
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
 details.open=state.get(key)?.open??isOpen(doc,"part-"+key,open||roomy(doc)&&/^(inventory|shop)-panel$/.test(root.id));
 summary.onclick=()=>remember(doc,"part-"+key,!details.open);
 summary.className="section-disclosure-heading";summary.textContent=title;
 body.className="section-disclosure-content";
 details.append(summary,body);container.append(details);state.set(key,details);
 return body;
}
export function usesSectionDisclosures(root){return root.ownerDocument?.body?.classList?.contains("closed-alpha")===true;}
const fold=text=>text.toLocaleLowerCase().replaceAll("ё","е");
// The third choice is a rarity or a set.
export function filterBag(items,slot="all",rarity="all",text="",language="ru"){
 const asked=fold(text.trim());
 return items.filter(i=>!i.equipped&&(slot==="all"||i.slot===slot)&&(rarity==="all"||i.rarity===rarity||lookOf(i)===rarity)&&(!asked||fold([itemName(i.templateId,language)??"",(words[language]??words.ru)[slots.indexOf(i.slot)]].join(" ")).includes(asked)));
}
// What a thing gives now, with its upgrades: the same sum the forge of the server makes.
const catalog=new Map(ALL_ITEMS.map(i=>[i.id,i]));
export function itemBonuses(item){
 if(item?.bonuses)return item.bonuses;
 const base=catalog.get(item?.templateId)?.bonuses;
 return base?Object.fromEntries(Object.entries(base).map(([k,v])=>[k,statAt(v,item.upgrade??0)])):{};
}
export const itemPower=item=>Object.values(itemBonuses(item)).reduce((a,n)=>a+n,0);
export const SORTS=Object.freeze(["new","rarity","rank","power"]);
export function sortBag(items,by="new",fresh=new Set()){
 const rare=i=>rarities.indexOf(i.rarity),rank=i=>i.upgrade??0;
 const first={new:i=>fresh.has(i.id)?1:0,rarity:rare,rank,power:itemPower}[by]??rare;
 return [...items].sort((a,b)=>first(b)-first(a)||rare(b)-rare(a)||rank(b)-rank(a)||slots.indexOf(a.slot)-slots.indexOf(b.slot)||(a.id<b.id?-1:1));
}
// A lock is the first eight signs of the number of a thing, kept with the lair on the server.
export const lockKey=id=>String(id).slice(0,8).toLowerCase();
export const isLocked=(item,locks)=>Array.isArray(locks)&&locks.includes(lockKey(item.id));
// Things this phone has already shown. On the first visit everything counts as known.
const known=new Map();
const seenKey=owner=>"clan-empire:seen:"+owner;
function seenOf(doc,owner,items){
 if(!known.has(owner)){
  let list=null;try{list=JSON.parse(doc.defaultView.localStorage.getItem(seenKey(owner)));}catch{/* a private window */}
  known.set(owner,new Set(Array.isArray(list)?list:items.map(i=>lockKey(i.id))));
  if(!Array.isArray(list))keepSeen(doc,owner,items);
 }
 return known.get(owner);
}
function keepSeen(doc,owner,items){try{const set=known.get(owner);doc.defaultView.localStorage.setItem(seenKey(owner),JSON.stringify(items.map(i=>lockKey(i.id)).filter(k=>set.has(k))));}catch{/* a private window */}}
export function freshItems(doc,owner,items){
 if(!owner)return new Set();
 const set=seenOf(doc,owner,items);return new Set(items.filter(i=>!i.equipped&&!set.has(lockKey(i.id))).map(i=>i.id));
}
const bagWords={
 ru:["Все","Тип предмета","Редкость","Нет подходящих предметов","Найти по названию","Порядок","Новые","Редкость","Улучшение","Сила","Новое","Под замком"],
 uk:["Усі","Тип предмета","Рідкість","Немає відповідних предметів","Знайти за назвою","Порядок","Нові","Рідкість","Покращення","Сила","Нове","Під замком"],
 en:["All","Item type","Rarity","No matching items","Find by name","Order","New","Rarity","Upgrade","Power","New","Locked"],
 ar:["الكل","نوع الغرض","الندرة","لا توجد أغراض مناسبة","ابحث بالاسم","الترتيب","الجديد","الندرة","الترقية","القوة","جديد","مقفل"],
 zh:["全部","物品类型","稀有度","没有符合的物品","按名称查找","排序","新物品","稀有度","强化等级","战力","新","已锁定"],
 fr:["Tout","Type d’objet","Rareté","Aucun objet trouvé","Chercher par nom","Ordre","Nouveaux","Rareté","Amélioration","Puissance","Nouveau","Verrouillé"]
};
// The card of one thing comes with the first tap on it.
let card=null;
export function renderInventory(root,{inventory,language="ru",busy=false,onChange,onSell,salePrice,resources,level,owner,locks,making,onLock,onTry,onForge,canUpgrade,collapsible=usesSectionDisclosures(root)}){
 const w=words[language]??words.ru,t=bagWords[language]??bagWords.ru;
 const doc=root.ownerDocument;
 const el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 // A redraw in the middle of a word leaves the finger in the same place.
 const typing=doc.activeElement,caret=typing?.classList?.contains("bag-search")&&root.contains(typing)?typing.selectionStart:null;
 root.replaceChildren();
 if(!inventory){card?.close();if(!collapsible)root.append(el("h2","inventory-title",w[9]));return;}
 const gearRoot=collapsible?sectionDisclosure(root,"inventory",w[9]):root;
 if(!collapsible)root.append(el("h2","inventory-title",w[9]));
 const worn=slot=>inventory.items.find(i=>i.equipped&&i.slot===slot),fresh=freshItems(doc,owner,inventory.items);
 const context={inventory,language,busy,onChange,onSell,salePrice,level,locks,making,onLock,onTry,onForge,replace:slot=>find(slot)};
 async function open(item){
  if(fresh.delete(item.id)){known.get(owner).add(lockKey(item.id));keepSeen(doc,owner,inventory.items);drawBag();}
  if(!card)try{card=(await import("./item-card.mjs")).mountItemCard(doc);card.update(context);}catch{return;}
  card.open(item.id);
 }
 const cell=(item,slot)=>{
  const n=el(item?"button":"div","inventory-cell"+(item?" bag-tile":" cell-empty"));
  if(slot)n.append(el("span","inventory-slot",w[slots.indexOf(slot)]));
  if(!item)return n;
  n.type="button";n.dataset.rarity=item.rarity;n.dataset.item=item.id;if(glowOf(item.upgrade))n.dataset.glow=glowOf(item.upgrade);
  const now=worn(item.slot),better=!item.equipped&&itemPower(item)>(now?itemPower(now):0)&&!(ITEM_LEVELS[item.rarity]>level),locked=isLocked(item,locks),isNew=fresh.has(item.id);
  n.setAttribute("aria-label",[itemDescription(item,language),...(isNew?[t[10]]:[]),...(locked?[t[11]]:[])].join(" · "));
  n.append(itemArtwork(doc,item.templateId,""));
  for(const [cls,text] of [["slot-level",ITEM_LEVELS[item.rarity]],["slot-rank",item.upgrade>0?"+"+item.upgrade:""],["tile-making",making===item.id?"⏳":""],["tile-better",better&&making!==item.id?"▲":""],["tile-lock",locked?"🔒":""],["tile-new",isNew?t[10]:""]])if(text)n.append(el("b",cls,text));
  n.onclick=()=>void open(item);
  return n;
 };
 const gear=el("div","inventory-gear");
 for(const slot of slots)gear.append(cell(worn(slot),slot));
 gearRoot.append(gear);
 const bag=inventory.items.filter(i=>!i.equipped);
 const bagTitle=w[10]+" "+bag.length+"/20";
 const bagRoot=collapsible?sectionDisclosure(root,"backpack",bagTitle):root;
 if(!collapsible)root.append(el("h3","inventory-title",bagTitle));
 resources?.(bagRoot);
 const grid=el("div","inventory-bag");
 const filter=filters.get(root)??{slot:"all",rarity:"all",sort:"new",text:""};filters.set(root,filter);
 const controls=el("div","inventory-filters");
 const count=el("p","inventory-filter-count");
 function drawBag(){const visible=sortBag(filterBag(inventory.items,filter.slot,filter.rarity,filter.text,language),filter.sort,fresh);const all=filter.slot==="all"&&filter.rarity==="all"&&!filter.text.trim();grid.replaceChildren();for(let i=0;i<(all?20:visible.length);i++)grid.append(cell(visible[i]));if(!all&&!visible.length)grid.append(el("p","",t[3]));count.textContent=visible.length+" / "+bag.length;count.hidden=all;}
 const search=el("input","bag-search");search.type="search";search.placeholder=t[4];search.setAttribute("aria-label",t[4]);search.maxLength=40;search.value=filter.text;search.oninput=()=>{filter.text=search.value;drawBag();};
 search.onkeydown=e=>{if(e.key==="Enter")search.blur();};
 const picks={};
 for(const [key,options,names,label] of [["slot",["all",...slots],[t[0],...w.slice(0,9)],t[1]],["rarity",["all",...rarities,...SET_IDS],[t[0],...w.slice(17,23),...SET_IDS.map(s=>setName(s,language))],t[2]],["sort",SORTS,t.slice(6,10),t[5]]]){const wrapper=el("label","",label),select=picks[key]=el("select","");options.forEach((value,i)=>{const option=el("option","",names[i]);option.value=value;select.append(option);});select.value=filter[key];select.onchange=()=>{filter[key]=select.value;drawBag();};wrapper.append(select);controls.append(wrapper);}
 controls.prepend(search);
 if(typeof salePrice==="function"&&bag.some(item=>salePrice(item.templateId)===null)){
  bagRoot.append(el("p","sale-notice",saleLabels(language)[3]));
 }
 controls.hidden=!bag.length;bagRoot.append(controls,count,grid);drawBag();
 if(caret!==null&&!controls.hidden){search.focus({preventScroll:true});try{search.setSelectionRange(caret,caret);}catch{/* the end of the line */}}
 // Everything in the backpack for one place on the wolf.
 function find(slot){
  doc.querySelector?.(".hall-tabs button:nth-child(2)")?.click();
  if(collapsible)bagRoot.parentElement.open=true;
  Object.assign(filter,{slot,rarity:"all",text:""});picks.slot.value=slot;picks.rarity.value="all";search.value="";drawBag();
  const target=bag.length?controls:grid;
  target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:"center"});
 }
 const layout=collapsible&&doc.getElementById?.("equipment-layout");
 if(layout)renderWolfSlots(layout,inventory,language,canUpgrade,(slot,index,item)=>item?void open(item):find(slot));
 card?.update(context);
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
export const inventoryWords=language=>words[language]??words.ru;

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
function renderWolfSlots(layout,inventory,language,canUpgrade,activate){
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
   button.append(art);if(glowOf(item.upgrade))button.dataset.glow=glowOf(item.upgrade);
   const rank=Number.isSafeInteger(item.upgrade)&&item.upgrade>0?"+"+item.upgrade:"";
   for(const [cls,text] of [["slot-level",ITEM_LEVELS[item.rarity]],["slot-rank",rank],["slot-ready",canUpgrade?.(item)?"⬆":""]])if(text){const mark=doc.createElement("b");mark.className=cls;mark.textContent=text;button.append(mark);}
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
