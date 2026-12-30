import {itemName} from "./item-names.mjs";
import {itemArtwork} from "./item-artwork.mjs";
import {ITEM_CATALOG} from "./demo-rules/item-catalog.mjs";
// Basic recipes only: display hints verified against the server's actual recipe table.
// The snapshot supplies balances; no material subtraction or rewards in the client.
const costs={helmet:{hide:3,bone:2},armor:{hide:5,bone:2},weapon:{bone:4,hide:1},gloves:{hide:3,bone:1},shield:{hide:4,bone:3},boots:{hide:4,bone:1},amulet:{bone:3,fang:2},ring:{bone:2,fang:2},artifact:{bone:5,fang:3}};
const words={ru:["Создать","Шкура","Кость","Клык"],uk:["Створити","Шкура","Кістка","Ікло"],en:["Craft","Hide","Bone","Fang"],ar:["الصناعة","جلد","عظم","ناب"],zh:["制作","兽皮","骨头","兽牙"],fr:["Fabriquer","Peau","Os","Croc"]};
export function craftActions(snapshot,lang="ru"){
 if(snapshot?.version!==2||!snapshot.character||!snapshot.materials||!Array.isArray(snapshot.inventory?.items))return [];
 const w=words[lang]??words.ru,full=snapshot.inventory.items.filter(i=>!i.equipped).length>=20;
 const names={hide:w[1],bone:w[2],fang:w[3]};
 return Object.entries(costs).map(([slot,cost])=>{
  const id=slot+"_common";
  const parts=Object.entries(cost).map(([k,need])=>({id:k,name:names[k],need,have:snapshot.materials[k]??0}));
  return {kind:"craft",args:[id],craft:{id,parts,full},label:w[0]+": "+itemName(id,lang)+" · "+Object.entries(cost).map(([k,n])=>names[k]+" "+snapshot.materials[k]+"/"+n).join(", "),
   disabled:full||Object.entries(cost).some(([k,n])=>!Number.isSafeInteger(snapshot.materials[k])||snapshot.materials[k]<n)};
 });
}

const texts={
 ru:{make:"Создать",need:"Мало материалов",full:"Рюкзак полон",stock:"В запасе",where:"Материалы приносят охота и вылазки отряда.",made:"Готово",bag:"Предмет лежит в рюкзаке.",stats:["Сила","Защита","Выносливость"]},
 uk:{make:"Створити",need:"Мало матеріалів",full:"Рюкзак повний",stock:"У запасі",where:"Матеріали приносять полювання та вилазки загону.",made:"Готово",bag:"Предмет лежить у рюкзаку.",stats:["Сила","Захист","Витривалість"]},
 en:{make:"Craft",need:"Need materials",full:"Backpack full",stock:"In stock",where:"Hunts and squad raids bring materials.",made:"Done",bag:"The item is in your backpack.",stats:["Strength","Defense","Endurance"]},
 ar:{make:"اصنع",need:"المواد المطلوبة",full:"الحقيبة ممتلئة",stock:"المخزون",where:"تأتي المواد من الصيد وحملات الفرقة.",made:"تم",bag:"الغرض في الحقيبة.",stats:["القوة","الدفاع","التحمل"]},
 zh:{make:"制作",need:"需要材料",full:"背包已满",stock:"库存",where:"狩猎和小队远征会带回材料。",made:"完成",bag:"物品已放进背包。",stats:["力量","防御","耐力"]},
 fr:{make:"Fabriquer",need:"Il faut des matériaux",full:"Sac à dos plein",stock:"En réserve",where:"Les chasses et les expéditions rapportent des matériaux.",made:"Terminé",bag:"L’objet est dans ton sac à dos.",stats:["Force","Défense","Endurance"]}
};
// What the last craft brought, or an empty string.
export function craftMessage(r,lang="ru"){
 const t=texts[lang]??texts.ru,name=r?.item?.templateId&&r.templateId===r.item.templateId&&r.materials?itemName(r.templateId,lang):"";
 return name?"✅ "+t.made+": "+name+". "+t.bag:"";
}
// Stock on top, then one card per recipe. run(action) sends the command.
export function renderCraftCards(root,actions,{language="ru",locked=false,made,run}){
 const doc=root.ownerDocument,t=texts[language]??texts.ru;
 const add=(tag,text,cls,to)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;n.className=cls;to.append(n);return n;};
 const stock=add("p",undefined,"craft-stock",root),seen=new Map(actions.flatMap(a=>a.craft.parts).map(p=>[p.id,p]));
 add("span",t.stock+":","",stock);
 for(const id of ["hide","bone","fang"])if(seen.has(id))add("b",seen.get(id).name+" "+seen.get(id).have,"",stock);
 const grid=add("div",undefined,"craft-grid",root);
 for(const action of actions){
  const {id,parts,full}=action.craft,name=itemName(id,language),card=add("article",undefined,"craft-card"+(action.disabled?"":" craft-ready"),grid);
  card.append(itemArtwork(doc,id,""));
  add("h3",name,"",card);
  const bonuses=ITEM_CATALOG.find(i=>i.id===id)?.bonuses??{};
  const gives=add("p",undefined,"craft-bonus",card);
  for(const [i,k] of ["strength","defense","endurance"].entries())if(bonuses[k])add("span",t.stats[i]+" +"+bonuses[k],"sign-"+k,gives);
  const row=add("p",undefined,"craft-parts",card);
  for(const p of parts)add("span",p.name+" "+p.have+"/"+p.need,"sign-"+p.id+(p.have<p.need?" craft-short":""),row);
  if(made===id)add("p","✅ "+t.bag,"craft-done",card);
  const lacks=parts.filter(p=>p.have<p.need),b=add("button",full?t.full:lacks.length?t.need:t.make,"",card);
  b.type="button";b.disabled=!!(locked||action.disabled);b.setAttribute("aria-label",b.textContent+" · "+name);
  b.onclick=async()=>{b.disabled=true;try{await run(action);}finally{b.disabled=!!(locked||action.disabled);}};
 }
 add("p",t.where,"craft-hint",root);
}
