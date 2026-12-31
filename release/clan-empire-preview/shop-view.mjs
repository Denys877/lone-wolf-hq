import {itemName} from "./item-names.mjs";
import {itemArtwork} from "./item-artwork.mjs";
import {isLocked,saleLabels,saleButton,itemDescription,equipmentDelta,sectionDisclosure,usesSectionDisclosures} from "./inventory-view.mjs";
const slots=["helmet","armor","weapon","gloves","shield","boots","amulet","ring","artifact"];
const rarities=["common","uncommon","rare","epic","legendary"];
const words={
ru:["Магазин","Золото","Уровень","Купить","Все","Недостаточно золота","Требуется уровень","Рюкзак заполнен","Повторить покупку","Шлем","Броня","Оружие","Перчатки","Щит","Сапоги","Амулет","Кольцо","Артефакт","Обычный","Необычный","Редкий","Эпический","Легендарный"],
uk:["Магазин","Золото","Рівень","Купити","Усі","Недостатньо золота","Потрібен рівень","Рюкзак заповнений","Повторити покупку","Шолом","Броня","Зброя","Рукавиці","Щит","Чоботи","Амулет","Перстень","Артефакт","Звичайний","Незвичайний","Рідкісний","Епічний","Легендарний"],
en:["Shop","Gold","Level","Buy","All","Not enough gold","Level required","Backpack full","Retry purchase","Helmet","Armor","Weapon","Gloves","Shield","Boots","Amulet","Ring","Artifact","Common","Uncommon","Rare","Epic","Legendary"],
ar:["المتجر","ذهب","المستوى","شراء","الكل","الذهب لا يكفي","المستوى المطلوب","الحقيبة ممتلئة","إعادة الشراء","خوذة","درع","سلاح","قفازات","ترس","حذاء","تميمة","خاتم","أثر","عادي","جيد","نادر","ملحمي","أسطوري"],
zh:["商店","金币","等级","购买","全部","金币不足","需要等级","背包已满","重试购买","头盔","护甲","武器","手套","盾牌","靴子","护符","戒指","神器","普通","优秀","稀有","史诗","传说"],
fr:["Boutique","Or","Niveau","Acheter","Tout","Pas assez d’or","Niveau requis","Sac à dos plein","Réessayer l’achat","Casque","Armure","Arme","Gants","Bouclier","Bottes","Amulette","Anneau","Artefact","Commun","Peu commun","Rare","Épique","Légendaire"]
};
export function shopAvailability(item,{level,gold,bagCount}){
 if(![level,gold,bagCount].every(Number.isSafeInteger)||level<1||gold<0||bagCount<0)return "unknown";
 if(level<item.minLevel)return "level";
 if(bagCount>=20)return "bag";
 if(gold<item.gold)return "gold";
 return "available";
}
// Isolated preview renderer; server remains authoritative.
export function renderShop(root,{catalog=[],equippedItems=[],locks,level,gold,bagCount,language="ru",category="all",busy=false,pending=null,onCategory,onPurchase,onSell,owned,collapsible=usesSectionDisclosures(root)}){
 const w=words[language]??words.ru,doc=root.ownerDocument;
 const el=(tag,cls,value)=>{const n=doc.createElement(tag);n.className=cls;if(value!==undefined)n.textContent=value;return n;};
 root.replaceChildren();
 const content=collapsible?sectionDisclosure(root,"shop",w[0]):root;
 if(!collapsible)content.append(el("h2","shop-title",w[0]));
 content.append(el("p","shop-balance",w[1]+": "+(Number.isSafeInteger(gold)?gold:"—")));
 if(typeof onSell==="function"){
  const selling=category==="sell",labels=saleLabels(language);
  const tabs=el("div","shop-modes");
  for(const [key,title] of [["all",w[3]],["sell",labels[0]]]){
   const tab=el("button","shop-buy",title);tab.type="button";
   tab.setAttribute("aria-pressed",String((key==="sell")===selling));
   tab.onclick=()=>onCategory?.(key);tabs.append(tab);
  }
  content.append(tabs);
  if(selling){
   const bag=equippedItems.filter(i=>!i.equipped&&!isLocked(i,locks));
   if(!bag.length){content.append(el("p","sale-notice",labels[4]));return;}
   const price=item=>catalog.find(row=>row.templateId===item.templateId)?.saleGold;
   if(bag.some(i=>!price(i)))content.append(el("p","sale-notice",labels[3]));
   const grid=el("div","shop-grid");
   for(const item of bag){
    const card=el("article","shop-item");card.dataset.rarity=item.rarity;
    const name=itemDescription(item,language)??item.templateId;
    card.append(itemArtwork(doc,item.templateId,name),el("h3","shop-name",name),
      saleButton(doc,item,language,price(item),busy,onSell,"shop-buy"));
    grid.append(card);
   }
   content.append(grid);return;
  }
 }
 const filter=el("select","shop-filter");filter.setAttribute("aria-label",w[4]);
 for(const key of ["all",...slots]){const opt=el("option","",key==="all"?w[4]:w[9+slots.indexOf(key)]);opt.value=key;filter.append(opt);}
 filter.value=category;filter.addEventListener("change",()=>onCategory?.(filter.value));content.append(filter);
 const grid=el("div","shop-grid");
 for(const item of catalog){
 const [slot,rarity]=item.templateId.split("_");if(category!=="all"&&category!==slot)continue;
 const card=el("article","shop-item");card.dataset.rarity=rarity;card.append(itemArtwork(doc,item.templateId,w[9+slots.indexOf(slot)]));
 card.append(el("h3","shop-name",itemName(item.templateId,language)??w[9+slots.indexOf(slot)]),el("p","shop-rarity",w[18+rarities.indexOf(rarity)]),el("p","shop-price",w[1]+": "+item.gold),el("p","shop-level",w[2]+": "+item.minLevel));
 const description=itemDescription(item,language);if(description){card.append(el("p","shop-description",description));const delta=equipmentDelta(item,equippedItems.find(i=>i.equipped&&i.slot===slot));const names=({ru:["Сила","Защита","Выносливость"],uk:["Сила","Захист","Витривалість"],en:["Strength","Defense","Endurance"],ar:["القوة","الدفاع","التحمل"],zh:["力量","防御","耐力"],fr:["Force","Défense","Endurance"]})[language]??["Strength","Defense","Endurance"];if(delta)Object.values(delta).forEach((v,i)=>{if(v)card.append(el("p",v>0?"shop-delta-positive":"shop-delta-negative",names[i]+": "+(v>0?"+":"")+v));});}
 const mine=owned?.(item.templateId);if(mine){card.dataset.owned="true";card.append(el("p","shop-owned","✓ "+mine));}
 const state=shopAvailability(item,{level,gold,bagCount}),retry=pending?.templateId===item.templateId;
 const label=retry?w[8]:state==="level"?w[6]:state==="bag"?w[7]:state==="gold"?w[5]:w[3];
 const button=el("button","shop-buy",label);button.type="button";button.disabled=busy||(!retry&&(!!pending||state!=="available"));
 button.addEventListener("click",()=>onPurchase?.(item.templateId));card.append(button);grid.append(card);
 }
 content.append(grid);
}
