import {SLOTS,RARITIES} from "./inventory.mjs";
// Draft balance values; not available for purchase or loot yet.
const levels=[1,10,25,50,100],powers=[3,8,15,30,60];
const stats={helmet:"defense",armor:"defense",weapon:"strength",gloves:"strength",shield:"defense",boots:"endurance",amulet:"endurance",ring:"strength",artifact:"endurance"};
export const ITEM_CATALOG=Object.freeze(SLOTS.flatMap(slot=>RARITIES.map((rarity,i)=>Object.freeze({
 id:slot+"_"+rarity,slot,rarity,minLevel:levels[i],
 bonuses:Object.freeze({[stats[slot]]:powers[i]})
}))));
export function createItemCatalog(){return new Map(ITEM_CATALOG.map(item=>[item.id,item]));}
