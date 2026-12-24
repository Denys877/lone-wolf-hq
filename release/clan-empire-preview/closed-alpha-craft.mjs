import {itemName} from "./item-names.mjs";
// Basic recipes only: display hints verified against the server's actual recipe table.
// The snapshot supplies balances; no material subtraction or rewards in the client.
const costs={helmet:{hide:3,bone:2},armor:{hide:5,bone:2},weapon:{bone:4,hide:1},gloves:{hide:3,bone:1},shield:{hide:4,bone:3},boots:{hide:4,bone:1},amulet:{bone:3,fang:2},ring:{bone:2,fang:2},artifact:{bone:5,fang:3}};
const words={ru:["Создать","Шкура","Кость","Клык"],uk:["Створити","Шкура","Кістка","Ікло"],en:["Craft","Hide","Bone","Fang"]};
export function craftActions(snapshot,lang="ru"){
 if(snapshot?.version!==2||!snapshot.character||!snapshot.materials||!Array.isArray(snapshot.inventory?.items))return [];
 const w=words[lang]??words.ru,full=snapshot.inventory.items.filter(i=>!i.equipped).length>=20;
 const names={hide:w[1],bone:w[2],fang:w[3]};
 return Object.entries(costs).map(([slot,cost])=>{
  const id=slot+"_common";
  return {kind:"craft",args:[id],label:w[0]+": "+itemName(id,lang)+" · "+Object.entries(cost).map(([k,n])=>names[k]+" "+snapshot.materials[k]+"/"+n).join(", "),
   disabled:full||Object.entries(cost).some(([k,n])=>!Number.isSafeInteger(snapshot.materials[k])||snapshot.materials[k]<n)};
 });
}
