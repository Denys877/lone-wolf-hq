import {validateInventory,equipmentBonuses} from "./inventory.mjs";
// Pure transition. Caller must lock the account inventory and persist atomically.
export function changeEquipment(items,catalog,level,itemId,action){
 validateInventory(items,catalog,level);
 if(action!=="equip"&&action!=="unequip")throw Error("invalid_action");
 const selected=items.find(i=>i.id===itemId);
 if(!selected)throw Error("unknown_item");
 const slot=catalog.get(selected.templateId).slot;
 const next=items.map(i=>({...i,equipped:i.id===itemId?action==="equip":action==="equip"&&i.equipped&&catalog.get(i.templateId).slot===slot?false:i.equipped}));
 validateInventory(next,catalog,level);
 return {items:next,bonuses:equipmentBonuses(next,catalog,level)};
}
