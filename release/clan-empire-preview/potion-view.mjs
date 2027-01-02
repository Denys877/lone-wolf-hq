// Display only; mutations go through the authenticated journal/session.
import {REMEDIES,REMEDY_IDS,healthNow} from "./remedies.mjs";
import {DISHES,SIPS} from "./flame.mjs";
import {flameText} from "./flame-text.mjs";
import {resourceArt} from "./resource-art.mjs";
import {sectionDisclosure,usesSectionDisclosures} from "./inventory-view.mjs";
// What was in stock when a potion was ordered: more of it now means it is bought.
const ordered=new WeakMap(),bought={ru:"Куплено",uk:"Куплено",en:"Bought",ar:"تم الشراء",zh:"已购买",fr:"Acheté"};
const items=[["health",100,"🧪"],["energy",200,"⚡"]];
// Names from the smallest to the largest, then: what it restores, the level it opens at, what came back.
const kinds={
 ru:[["Малое зелье здоровья","Среднее зелье здоровья","Большое зелье здоровья","Великое зелье здоровья","Имперское зелье здоровья"],"Восстанавливает {n} здоровья","С уровня {n}","Прежнее зелье здоровья"],
 uk:[["Мале зілля здоров’я","Середнє зілля здоров’я","Велике зілля здоров’я","Величне зілля здоров’я","Імперське зілля здоров’я"],"Відновлює {n} здоров’я","З рівня {n}","Колишнє зілля здоров’я"],
 en:[["Small health potion","Medium health potion","Large health potion","Great health potion","Imperial health potion"],"Restores {n} health","From level {n}","Former health potion"],
 ar:[["جرعة صحة صغيرة","جرعة صحة متوسطة","جرعة صحة كبيرة","جرعة صحة عظيمة","جرعة صحة إمبراطورية"],"تعيد {n} من الصحة","من المستوى {n}","جرعة الصحة السابقة"],
 zh:[["小型生命药水","中型生命药水","大型生命药水","强效生命药水","帝国生命药水"],"恢复{n}点生命","{n}级开放","旧版生命药水"],
 fr:[["Petite potion de santé","Potion de santé moyenne","Grande potion de santé","Potion de santé supérieure","Potion de santé impériale"],"Rend {n} points de santé","Dès le niveau {n}","Ancienne potion de santé"]
};
const words={
 ru:["Зелья","Зелье здоровья","Зелье энергии","Восстановление 50% от максимума","В запасе","Купить","Использовать","Золото","Не больше {n} в день","Сегодня можно выпить"],
 uk:["Зілля","Зілля здоров’я","Зілля енергії","Відновлення 50% від максимуму","У запасі","Купити","Використати","Золото","Не більше {n} на день","Сьогодні можна випити"],
 en:["Potions","Health potion","Energy potion","Restores 50% of maximum","In stock","Buy","Use","Gold","No more than {n} a day","Left to drink today"],
 ar:["الجرعات","جرعة صحة","جرعة طاقة","تعيد 50% من الحد الأعلى","المخزون","شراء","استعمال","ذهب","الحد الأعلى في اليوم: {n}","باقٍ للشرب اليوم"],
 zh:["药水","生命药水","体力药水","恢复最大值的50%","库存","购买","使用","金币","每天最多{n}瓶","今天还能喝"],
 fr:["Potions","Potion de santé","Potion d’énergie","Rend 50% du maximum","En réserve","Acheter","Utiliser","Or","Pas plus de {n} par jour","Encore à boire aujourd’hui"]
};
export function potionOptions(snapshot,mode,now){
 if(!snapshot?.potions||!snapshot?.character||!snapshot?.wallet)return [];
 const c=snapshot.character,own=snapshot.wilds?.remedies;
 // The five of the new shop; a former potion is shown only to those who still hold one.
 const healing=own?REMEDY_IDS.map(id=>{const {heal,gold,level}=REMEDIES[id],stock=own[id],locked=c.level<level;
  return {id,gold,heal,level,locked,picture:id.slice(7),stock,disabled:mode==="buy"?locked||snapshot.wallet.gold<gold||stock>=10:!stock||healthNow(snapshot,now).health>=c.maxHealth};}):[];
 return [...healing,...items.filter(([id])=>!own||id==="energy"||mode==="use"&&snapshot.potions.health>0).map(([id,gold,icon])=>({id,gold,icon,stock:snapshot.potions[id]??0,
  disabled:mode==="buy"?(snapshot.wallet.gold<gold||snapshot.potions[id]>=10):
   (!(snapshot.potions[id]>0)||id==="energy"&&snapshot.wilds?.sips===0||snapshot.character[id]>=snapshot.character[id==="health"?"maxHealth":"maxEnergy"]),...(own?id==="energy"?{picture:"energy"}:{former:true}:{})}))];
}
export function renderPotionView(root,{snapshot,mode,language="ru",busy=false,result=null,now,onAction,onError=()=>{}}){
 const options=potionOptions(snapshot,mode,now);if(!options.length)return;
 const t=words[language]??words.ru,k=kinds[language]??kinds.ru,d=root.ownerDocument;
 const section=usesSectionDisclosures(root)?sectionDisclosure(root,"potions-"+mode,t[0]):d.createElement("section");
 if(!usesSectionDisclosures(root)){const h=d.createElement("h2");h.textContent=t[0];section.append(h);root.append(section);}
 const grid=d.createElement("div");grid.className="shop-grid potion-grid";
 for(const p of options){
  const card=d.createElement("article");card.className="shop-item potion-card";
  const icon=d.createElement("span");icon.className="potion-icon potion-"+p.id;if(p.picture){const img=d.createElement("img");img.src="./assets/potions/"+p.picture+".webp";img.alt="";img.width=img.height=96;img.loading="lazy";img.decoding="async";icon.append(img);}else icon.textContent=p.icon;icon.setAttribute("aria-hidden","true");
  const name=d.createElement("h3");name.className="shop-name";name.textContent=p.heal?k[0][REMEDY_IDS.indexOf(p.id)]:p.former?k[3]:t[p.id==="energy"?2:1];
  const info=d.createElement("p");info.textContent=p.heal?k[1].replace("{n}",p.heal):t[3]+(p.id!=="energy"?"":". "+(snapshot.wilds?.sips===undefined?t[8].replace("{n}",SIPS):t[9]+": "+snapshot.wilds.sips+" / "+SIPS));
  const stock=d.createElement("p");stock.textContent=t[4]+": "+p.stock+"/10";
  const order=ordered.get(root);if(mode==="buy"&&order?.id===p.id&&p.stock>order.stock){stock.textContent="✓ "+(bought[language]??bought.ru)+" · "+stock.textContent;stock.className="shop-owned";stock.setAttribute("role","status");}
  const healed=mode==="use"&&result?.action==="use"&&result.id===p.id&&result.healed>0;
  if(healed){stock.textContent="✓ +"+result.healed+" ❤️ · "+stock.textContent;stock.className="shop-owned";stock.setAttribute("role","status");}
  const action=d.createElement("button");action.type="button";action.className="shop-buy";action.textContent=mode==="buy"?p.locked?"🔒 "+k[2].replace("{n}",p.level):t[5]+" · "+p.gold+" 🪙":t[6];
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
