// Display only; mutations go through the authenticated journal/session.
import {SIPS} from "./flame.mjs";
import {sectionDisclosure,usesSectionDisclosures} from "./inventory-view.mjs";
// What was in stock when a potion was ordered: more of it now means it is bought.
const ordered=new WeakMap(),bought={ru:"Куплено",uk:"Куплено",en:"Bought"};
const items=[["health",100,"🧪"],["energy",200,"⚡"]];
const words={
 ru:["Зелья","Зелье здоровья","Зелье энергии","Восстановление 50% от максимума","В запасе","Купить","Использовать","Золото","Не больше {n} в день","Сегодня можно выпить"],
 uk:["Зілля","Зілля здоров’я","Зілля енергії","Відновлення 50% від максимуму","У запасі","Купити","Використати","Золото","Не більше {n} на день","Сьогодні можна випити"],
 en:["Potions","Health potion","Energy potion","Restores 50% of maximum","In stock","Buy","Use","Gold","No more than {n} a day","Left to drink today"]
};
export function potionOptions(snapshot,mode){
 if(!snapshot?.potions||!snapshot?.character||!snapshot?.wallet)return [];
 return items.map(([id,gold,icon])=>({id,gold,icon,stock:snapshot.potions[id]??0,
  disabled:mode==="buy"?(snapshot.wallet.gold<gold||snapshot.potions[id]>=10):
   (!(snapshot.potions[id]>0)||id==="energy"&&snapshot.wilds?.sips===0||snapshot.character[id]>=snapshot.character[id==="health"?"maxHealth":"maxEnergy"])}));
}
export function renderPotionView(root,{snapshot,mode,language="ru",busy=false,onAction,onError=()=>{}}){
 const options=potionOptions(snapshot,mode);if(!options.length)return;
 const t=words[language]??words.ru,d=root.ownerDocument;
 const section=usesSectionDisclosures(root)?sectionDisclosure(root,"potions-"+mode,t[0]):d.createElement("section");
 if(!usesSectionDisclosures(root)){const h=d.createElement("h2");h.textContent=t[0];section.append(h);root.append(section);}
 const grid=d.createElement("div");grid.className="shop-grid potion-grid";
 for(const [i,p] of options.entries()){
  const card=d.createElement("article");card.className="shop-item potion-card";
  const icon=d.createElement("span");icon.className="potion-icon potion-"+p.id;icon.textContent=p.icon;icon.setAttribute("aria-hidden","true");
  const name=d.createElement("h3");name.className="shop-name";name.textContent=t[i+1];
  const info=d.createElement("p");info.textContent=t[3]+(p.id!=="energy"?"":". "+(snapshot.wilds?.sips===undefined?t[8].replace("{n}",SIPS):t[9]+": "+snapshot.wilds.sips+" / "+SIPS));
  const stock=d.createElement("p");stock.textContent=t[4]+": "+p.stock+"/10";
  const order=ordered.get(root);if(mode==="buy"&&order?.id===p.id&&p.stock>order.stock){stock.textContent="✓ "+(bought[language]??bought.ru)+" · "+stock.textContent;stock.className="shop-owned";stock.setAttribute("role","status");}
  const action=d.createElement("button");action.type="button";action.className="shop-buy";action.textContent=mode==="buy"?t[5]+" · "+p.gold+" 🪙":t[6];
  action.disabled=busy||p.disabled;action.onclick=async()=>{if(action.disabled)return;action.disabled=true;if(mode==="buy")ordered.set(root,{id:p.id,stock:p.stock});try{await onAction(p.id,mode);}catch(e){onError(e);}};
  card.append(icon,name,info,stock,action);grid.append(card);
 }
 section.append(grid);
}
