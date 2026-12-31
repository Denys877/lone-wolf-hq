import {ITEM_CATALOG} from "./item-catalog.mjs";
import {changeBalance} from "./economy.mjs";
import {statAt,stepOf,topOf} from "../../release/clan-empire-preview/forge-world.mjs";
export const maxUpgrade=topOf;
export function forgeCost(templateId,rank){
 const item=ITEM_CATALOG.find(i=>i.id===templateId);
 if(!item)throw Error("upgrade_unavailable");
 return stepOf(item.id,rank).gold;
}
export function forgeBonuses(templateId,rank){
 const item=ITEM_CATALOG.find(i=>i.id===templateId);
 if(!item||!Number.isInteger(rank)||rank<0||rank>topOf(item.id))throw Error("invalid_upgrade");
 return Object.fromEntries(Object.entries(item.bonuses).map(([k,v])=>[k,statAt(v,rank)]));
}
// Pure rule: item and wallet must be loaded from locked owner-scoped storage.
export function forgeUpgrade(wallet,item){
 const cost=forgeCost(item.templateId,item.upgrade);
 return {wallet:changeBalance(wallet,{gold:-cost,crystals:0}),item:{...item,upgrade:item.upgrade+1},cost};
}
