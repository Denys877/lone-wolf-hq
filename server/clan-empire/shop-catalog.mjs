import {ITEM_CATALOG} from "./item-catalog.mjs";
// Gold only. The base value of a thing sets what the forge asks and what a sale
// from the bag pays; the shop asks half as much again.
const base=Object.freeze({common:100,uncommon:350,rare:1200,epic:4500,legendary:18000});
const rows=price=>Object.freeze(ITEM_CATALOG.map(item=>Object.freeze({templateId:item.id,minLevel:item.minLevel,gold:price(base[item.rarity])})));
export const SHOP_CATALOG=rows(n=>n*1.5);
// What the shop asks until the prices migration has run.
export const FORMER_CATALOG=rows(n=>n);
export function saleGold(templateId){const row=FORMER_CATALOG.find(i=>i.templateId===templateId);return row?Math.floor(row.gold/4):null;}
export function quoteShopItem(templateId,level){
 if(!Number.isSafeInteger(level)||level<1||level>100)throw Error("invalid_level");
 const item=SHOP_CATALOG.find(i=>i.templateId===templateId);
 if(!item||item.minLevel>level)throw Error("item_unavailable");
 return item;
}
