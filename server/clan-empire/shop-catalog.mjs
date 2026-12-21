import {ITEM_CATALOG} from "./item-catalog.mjs";
// Draft gold-only shop. No purchases or real-money payments enabled.
const prices=Object.freeze({common:100,uncommon:350,rare:1200,epic:4500,legendary:18000});
export const SHOP_CATALOG=Object.freeze(ITEM_CATALOG.map(item=>Object.freeze({templateId:item.id,minLevel:item.minLevel,gold:prices[item.rarity]})));
export function quoteShopItem(templateId,level){
 if(!Number.isSafeInteger(level)||level<1||level>100)throw Error("invalid_level");
 const item=SHOP_CATALOG.find(i=>i.templateId===templateId);
 if(!item||item.minLevel>level)throw Error("item_unavailable");
 return item;
}
