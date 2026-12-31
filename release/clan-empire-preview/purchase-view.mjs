import {itemName} from "./item-names.mjs";
import {itemArtwork} from "./item-artwork.mjs";
// A purchase in the shop: a question before it, a clear answer after it and a
// mark on what the player already has. Gold is taken by the server alone.
const words={
 ru:{ask:"Купить эту вещь?",cost:"Цена",have:"У тебя",no:"Отмена",yes:"Купить",again:"Такая вещь у тебя уже есть",more:"Купить ещё одну",done:"Куплено!",bag:"Вещь лежит в рюкзаке.",wear:"Надеть",close:"Хорошо",worn:"Надето",stored:"В рюкзаке"},
 uk:{ask:"Купити цю річ?",cost:"Ціна",have:"У тебе",no:"Скасувати",yes:"Купити",again:"Така річ у тебе вже є",more:"Купити ще одну",done:"Куплено!",bag:"Річ лежить у рюкзаку.",wear:"Одягнути",close:"Добре",worn:"Одягнено",stored:"У рюкзаку"},
 en:{ask:"Buy this item?",cost:"Price",have:"You have",no:"Cancel",yes:"Buy",again:"You already have this item",more:"Buy another one",done:"Bought!",bag:"The item is in your backpack.",wear:"Equip",close:"OK",worn:"Equipped",stored:"In the backpack"},
 ar:{ask:"شراء هذا الغرض؟",cost:"الثمن",have:"لديك",no:"إلغاء",yes:"شراء",again:"لديك هذا الغرض",more:"شراء واحد آخر",done:"تم الشراء!",bag:"الغرض في الحقيبة.",wear:"ارتداء",close:"حسنًا",worn:"ارتُدي الغرض",stored:"في الحقيبة"},
 zh:{ask:"购买这件物品？",cost:"价格",have:"你有",no:"取消",yes:"购买",again:"你已经有这件物品",more:"再买一件",done:"已购买！",bag:"物品已放进背包。",wear:"装备",close:"好",worn:"已装备",stored:"在背包里"},
 fr:{ask:"Acheter cet objet ?",cost:"Prix",have:"Tu as",no:"Annuler",yes:"Acheter",again:"Tu as déjà cet objet",more:"En acheter un autre",done:"Acheté !",bag:"L’objet est dans ton sac à dos.",wear:"Équiper",close:"OK",worn:"Équipé",stored:"Dans le sac à dos"}
};
const text=language=>words[language]??words.ru;
export function ownedLine(items,templateId,language="ru"){
 const mine=(items??[]).filter(i=>i.templateId===templateId),stored=mine.filter(i=>!i.equipped).length,t=text(language);
 return [...(mine.some(i=>i.equipped)?[t.worn]:[]),...(stored?[t.stored+(stored>1?": "+stored:"")]:[])].join(" · ");
}
function dialogOf(doc,templateId,language,title){
 const dialog=doc.createElement("dialog"),add=(tag,value,cls)=>{const n=doc.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;dialog.append(n);return n;};
 const name=itemName(templateId,language)??templateId;
 dialog.className="sale-confirm pay-confirm purchase";
 add("h3",title);dialog.append(itemArtwork(doc,templateId,name));add("p",name,"purchase-name");
 dialog.addEventListener("close",()=>dialog.remove(),{once:true});doc.body.append(dialog);
 return {dialog,add,button(label,run){const b=add("button",label);b.type="button";b.onclick=()=>{if(b.disabled)return;b.disabled=true;dialog.close();run?.();};return b;}};
}
export function confirmPurchase(doc,{item,items,gold,language="ru",run}){
 const t=text(language),owned=ownedLine(items,item.templateId,language),box=dialogOf(doc,item.templateId,language,t.ask);
 if(owned)box.add("p",t.again+": "+owned.toLowerCase()+".","purchase-owned").setAttribute("role","status");
 box.add("p",t.cost+": "+item.gold+" 🪙 · "+t.have+": "+gold+" 🪙","pay-sum");
 box.button(t.no);box.button((owned?t.more:t.yes)+" · "+item.gold+" 🪙",run);
 box.dialog.showModal();
}
// Each receipt is announced once, also when it came after a lost connection.
const told=new WeakMap();
export function announcePurchase(doc,{result,items,language="ru",wear}){
 if(typeof result?.itemId!=="string"||!Number.isSafeInteger(result.goldPaid)||!Number.isSafeInteger(result.goldAfter))return false;
 const seen=told.get(doc)??new Set();told.set(doc,seen);
 const item=items?.find(i=>i.id===result.itemId);
 if(!item||seen.has(result.itemId))return false;
 seen.add(result.itemId);
 const t=text(language),box=dialogOf(doc,item.templateId,language,"✓ "+t.done);
 box.add("p",t.bag).setAttribute("role","status");
 box.add("p","−"+result.goldPaid+" 🪙 · "+t.have+": "+result.goldAfter+" 🪙","pay-sum");
 if(typeof wear==="function"&&!item.equipped){box.button(t.close);box.button(t.wear,()=>wear(item.id));}
 else box.button(t.close);
 box.dialog.showModal();return true;
}
