// Provisional inventory rules; no database mutations or combat integration.
export const SLOTS=Object.freeze(["helmet","armor","weapon","gloves","shield","boots","amulet","ring","artifact"]);
export const RARITIES=Object.freeze(["common","uncommon","rare","epic","legendary"]);
export const BAG_CAPACITY=20;
export function validateInventory(items,catalog,level){
 if(!Array.isArray(items)||!Number.isSafeInteger(level)||level<1||!(catalog instanceof Map))throw Error("invalid_inventory");
 const ids=new Set(),slots=new Set();let bag=0;
 for(const item of items){
 if(!item||typeof item.id!=="string"||!item.id||ids.has(item.id)||typeof item.equipped!=="boolean")throw Error("invalid_item");
 ids.add(item.id);const def=catalog.get(item.templateId);
 if(!def||!SLOTS.includes(def.slot)||![...RARITIES,"mythic"].includes(def.rarity)||!Number.isSafeInteger(def.minLevel)||def.minLevel<1)throw Error("invalid_template");
 if(item.equipped){if(level<def.minLevel||slots.has(def.slot))throw Error("invalid_equipment");slots.add(def.slot);}else bag++;
 }
 if(bag>BAG_CAPACITY)throw Error("bag_full");
 return true;
}
export function equipmentBonuses(items,catalog,level){
 validateInventory(items,catalog,level);
 const total={strength:0,defense:0,endurance:0};
 for(const item of items.filter(i=>i.equipped)){
 const b=catalog.get(item.templateId).bonuses;
 for(const k of Object.keys(total)){const n=b?.[k]??0;if(!Number.isSafeInteger(n)||n<0||!Number.isSafeInteger(total[k]+n))throw Error("invalid_bonus");total[k]+=n;}
 }
 return total;
}
