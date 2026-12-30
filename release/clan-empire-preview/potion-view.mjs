// Display only; mutations go through the authenticated journal/session.
import {DISHES,SIPS} from "./flame.mjs";
import {flameText} from "./flame-text.mjs";
import {resourceArt} from "./resource-art.mjs";
import {sectionDisclosure,usesSectionDisclosures} from "./inventory-view.mjs";
// What was in stock when a potion was ordered: more of it now means it is bought.
const ordered=new WeakMap(),bought={ru:"Куплено",uk:"Куплено",en:"Bought",ar:"تم الشراء",zh:"已购买",fr:"Acheté"};
const items=[["health",100,"🧪"],["energy",200,"⚡"]];
const words={
 ru:["Зелья","Зелье здоровья","Зелье энергии","Восстановление 50% от максимума","В запасе","Купить","Использовать","Золото","Не больше {n} в день","Сегодня можно выпить"],
 uk:["Зілля","Зілля здоров’я","Зілля енергії","Відновлення 50% від максимуму","У запасі","Купити","Використати","Золото","Не більше {n} на день","Сьогодні можна випити"],
 en:["Potions","Health potion","Energy potion","Restores 50% of maximum","In stock","Buy","Use","Gold","No more than {n} a day","Left to drink today"],
 ar:["الجرعات","جرعة صحة","جرعة طاقة","تعيد 50% من الحد الأعلى","المخزون","شراء","استعمال","ذهب","الحد الأعلى في اليوم: {n}","باقٍ للشرب اليوم"],
 zh:["药水","生命药水","体力药水","恢复最大值的50%","库存","购买","使用","金币","每天最多{n}瓶","今天还能喝"],
 fr:["Potions","Potion de santé","Potion d’énergie","Rend 50% du maximum","En réserve","Acheter","Utiliser","Or","Pas plus de {n} par jour","Encore à boire aujourd’hui"]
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
// The dishes from the camp fire, eaten right from the backpack. The order is the same
// as at the fire, so the server keeps its rules: nothing above full energy.
const meals={ru:["В запасе","Сейчас готовой еды нет. Её готовят на костре."],uk:["У запасі","Зараз готової їжі немає. Її готують на багатті."],en:["In stock","No ready food now. It is cooked on the camp fire."],ar:["المخزون","لا يوجد طعام جاهز الآن. يُطبخ على نار المخيم."],zh:["库存","现在没有做好的食物。可以在营火上做。"],fr:["En réserve","Aucun plat prêt. On cuisine sur le feu de camp."]};
export function mealOptions(snapshot){
 const stock=snapshot?.wilds?.flame?.food?.stock,wolf=snapshot?.character;if(!stock||!wolf)return null;
 const room=Math.max(0,wolf.maxEnergy-wolf.energy);
 return Object.keys(DISHES).filter(id=>stock[id]>0).map(id=>({id,stock:stock[id],gain:Math.min(room,DISHES[id].energy),full:room<1}));
}
export function renderMealView(root,{snapshot,language="ru",busy=false,result=null,onEat,onError=()=>{}}){
 const list=mealOptions(snapshot);if(!list)return;
 const t=flameText(language).ui,[have,none]=meals[language]??meals.ru,d=root.ownerDocument,el=(tag,cls,text,to)=>{const n=d.createElement(tag);n.className=cls;if(text)n.textContent=text;to?.append(n);return n;};
 const section=usesSectionDisclosures(root)?sectionDisclosure(root,"meals",t.foodStock):el("section","",undefined,root);
 if(!usesSectionDisclosures(root))el("h2","",t.foodStock,section);
 if(result?.flame==="eat")el("p","shop-owned","✓ "+t.dishes[result.dish]+" · +"+result.energy+" "+t.energy,section).setAttribute("role","status");
 if(!list.length){el("p","",none,section);return;}
 const grid=el("div","shop-grid potion-grid",undefined,section);
 for(const m of list){
  const card=el("article","shop-item potion-card",undefined,grid),icon=el("span","potion-icon meal-icon",undefined,card);icon.setAttribute("aria-hidden","true");icon.append(resourceArt(d,"food"));
  el("h3","shop-name",t.dishes[m.id],card);el("p","","⚡ +"+DISHES[m.id].energy+" "+t.energy,card);el("p","",have+": "+m.stock,card);
  const b=el("button","shop-buy",m.full?t.sated:t.eat+" · +"+m.gain,card);b.type="button";b.disabled=busy||m.full;
  b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await onEat(m.id);}catch(e){onError(e);}};
 }
}
