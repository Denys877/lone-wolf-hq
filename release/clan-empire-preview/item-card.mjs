import {showCard} from "./fold.mjs";
import {itemArtwork} from "./item-artwork.mjs";
import {itemName} from "./item-names.mjs";
import {ITEM_LEVELS,inventoryWords,isLocked,itemBonuses,lockKey,saleButton} from "./inventory-view.mjs";
import {ALL_RARITIES} from "./set-world.mjs";
import {topOf} from "./forge-world.mjs";
import {GEAR} from "./wolf-gear.mjs";
// The card of one thing: what it gives, how it compares with the worn one, and every
// button that may be pressed with it. It redraws itself with each answer of the server.
const words={
 ru:["Нужен уровень","Сейчас надето","Место свободно","Примерить","Заблокировать","Разблокировать","Под замком: продать нельзя","Заменить","Закрыть"],
 uk:["Потрібен рівень","Зараз одягнено","Місце вільне","Приміряти","Заблокувати","Розблокувати","Під замком: продати не можна","Замінити","Закрити"],
 en:["Level needed","Worn now","The place is free","Try on","Lock","Unlock","Locked: it cannot be sold","Replace","Close"],
 ar:["المستوى المطلوب","المرتدى الآن","المكان فارغ","تجربة","قفل","فتح القفل","مقفل: لا يمكن بيعه","استبدال","إغلاق"],
 zh:["需要等级","当前装备","该部位为空","试穿","锁定","解锁","已锁定，无法出售","更换","关闭"],
 fr:["Niveau requis","Porté actuellement","Emplacement libre","Essayer","Verrouiller","Déverrouiller","Verrouillé : vente impossible","Remplacer","Fermer"]
};
const forgeNames=language=>({ru:["Улучшить","Разобрать"],uk:["Покращити","Розібрати"],en:["Upgrade","Break down"],ar:["ترقية","تفكيك"],zh:["强化","分解"],fr:["Améliorer","Démonter"]})[language]??["Upgrade","Break down"];
export const cardWords=language=>words[language]??words.ru;
// One row for each number either thing has: now, and the change against the worn one.
export function compareRows(item,worn){
 const mine=itemBonuses(item),other=worn&&worn.id!==item.id?itemBonuses(worn):{};
 return ["strength","defense","endurance"].filter(k=>mine[k]||other[k]).map(key=>({key,value:mine[key]??0,delta:item.equipped?null:(mine[key]??0)-(other[key]??0)}));
}
export function mountItemCard(doc){
 let context=null,dialog=null,id=null;
 const el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 function close(){dialog?.close();}
 function draw(){
  if(!dialog)return;
  const {inventory,language,busy,onChange,onSell,salePrice,level,locks,onLock,onTry,onForge,replace}=context,item=inventory.items.find(i=>i.id===id);
  if(!item){close();return;}
  const w=inventoryWords(language),t=cardWords(language),worn=inventory.items.find(i=>i.equipped&&i.slot===item.slot),need=ITEM_LEVELS[item.rarity],early=level<need,locked=isLocked(item,locks),making=context.making===item.id;
  const at=dialog.contains(doc.activeElement)?doc.activeElement.dataset.act:null;
  dialog.dataset.rarity=item.rarity;dialog.setAttribute("aria-label",itemName(item.templateId,language));
  const title=el("h3","card-name",itemName(item.templateId,language)+(item.upgrade>0?" +"+item.upgrade:""));
  const kind=el("p","card-kind",w[["helmet","armor","weapon","gloves","shield","boots","amulet","ring","artifact"].indexOf(item.slot)]+" · "+w[17+ALL_RARITIES.indexOf(item.rarity)]);
  const levelLine=el("p","card-level"+(early?" delta-negative":""),t[0]+": "+need);
  const table=el("dl","card-numbers");
  for(const {key,value,delta} of compareRows(item,worn)){
   const row=el("div",""),sum=el("dd","",String(value));
   if(delta)sum.append(" ",el("b",delta>0?"delta-positive":"delta-negative",(delta>0?"▲ +":"▼ −")+Math.abs(delta)));
   row.append(el("dt","",w[13+["strength","defense","endurance"].indexOf(key)]),sum);table.append(row);
  }
  const actions=el("div","card-actions");
  const button=(act,text,run,on=true)=>{const b=el("button","",text);b.type="button";b.dataset.act=act;b.disabled=busy||!on;b.onclick=run;actions.append(b);};
  if(typeof onChange==="function"&&!making){
   button("wear",item.equipped?w[12]:w[11],()=>{close();onChange(item.id,item.equipped?"unequip":"equip");},item.equipped||!early);
   if(item.equipped&&inventory.items.some(i=>!i.equipped&&i.slot===item.slot))button("replace",t[7],()=>{close();replace(item.slot);});
  }
  if(!item.equipped&&typeof onTry==="function"&&GEAR.includes(item.slot))button("try",t[3],()=>{close();onTry(item);});
  if(typeof onLock==="function"&&!making)button("lock",locked?t[5]:t[4],()=>void onLock("lock:"+lockKey(item.id)+(locked?":off":":on")));
  if(typeof onForge==="function"&&making)button("to-upgrade",forgeNames(language)[0],()=>{close();onForge("upgrade",item.id);});
  else if(typeof onForge==="function"){
   button("to-upgrade",forgeNames(language)[0],()=>{close();onForge("upgrade",item.id);},topOf(item.templateId)>(item.upgrade??0));
   if(!item.equipped&&!locked)button("to-break",forgeNames(language)[1],()=>{close();onForge("break",item.id);});
  }
  if(!item.equipped&&!locked&&!making&&typeof onSell==="function"&&typeof salePrice==="function"&&salePrice(item.templateId)){const b=saleButton(doc,item,language,salePrice(item.templateId),busy,async one=>{close();await onSell(one);},"card-sell");b.dataset.act="sell";actions.append(b);}
  const shut=el("button","card-close","✕");shut.type="button";shut.dataset.act="close";shut.setAttribute("aria-label",t[8]);shut.onclick=close;
  dialog.replaceChildren(shut,itemArtwork(doc,item.templateId,""),title,kind,levelLine,table,
   ...(item.equipped?[]:[el("p","card-worn",worn?t[1]+": "+itemName(worn.templateId,language)+(worn.upgrade>0?" +"+worn.upgrade:""):t[2])]),
   ...(locked?[el("p","card-locked","🔒 "+t[6])]:[]),actions);
  if(at)dialog.querySelector(`[data-act="${at}"]`)?.focus({preventScroll:true});
 }
 return Object.freeze({
  update(next){context=next;draw();},
  open(one){
   if(!context)return;
   id=one;
   if(!dialog){
    dialog=el("dialog","sale-confirm item-card");doc.body.append(dialog);
    const mine=dialog;mine.addEventListener("close",()=>{mine.remove();if(dialog===mine)dialog=null;},{once:true});
    // A tap beside the card closes it.
    mine.onclick=e=>{if(e.target!==mine)return;const r=mine.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();};
    draw();if(dialog)showCard(dialog,"bag");
   }else draw();
  },
  close
 });
}
