import {ITEM_CATALOG} from "./item-catalog.mjs";
import {changeBalance} from "./economy.mjs";
export const MAX_UPGRADE=5;
const prices=Object.freeze({1:100,10:350,25:1200,50:4500,100:18000});
export function forgeCost(templateId,rank){
 const item=ITEM_CATALOG.find(i=>i.id===templateId);
 if(!item||!Number.isInteger(rank)||rank<0||rank>=MAX_UPGRADE)throw Error("upgrade_unavailable");
 return Math.ceil(prices[item.minLevel]*(rank+1)/2);
}
export function forgeBonuses(templateId,rank){
 const item=ITEM_CATALOG.find(i=>i.id===templateId);
 if(!item||!Number.isInteger(rank)||rank<0||rank>MAX_UPGRADE)throw Error("invalid_upgrade");
 return Object.fromEntries(Object.entries(item.bonuses).map(([k,v])=>[k,v+rank*Math.max(1,Math.floor(v/5))]));
}
// Pure rule: item and wallet must be loaded from locked owner-scoped storage.
export function forgeUpgrade(wallet,item){
 const cost=forgeCost(item.templateId,item.upgrade);
 return {wallet:changeBalance(wallet,{gold:-cost,crystals:0}),item:{...item,upgrade:item.upgrade+1},cost};
}
