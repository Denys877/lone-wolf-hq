import {equipmentBonuses} from "./inventory.mjs";
import {changeEquipment} from "./equipment.mjs";
// Draft private store. resolveLevel must use authoritative character rules.
export const INVENTORY_SQL=Object.freeze({
 account:"select c.* from clan_empire.identities i join clan_empire.characters c on c.account_id=i.account_id where i.provider=$1 and i.subject=$2 for update of c",
 items:"select id,template_id,slot,equipped from clan_empire.inventory_items where account_id=$1 order by id for update",
 catalog:"select id,slot,rarity,min_level,strength,defense,endurance from clan_empire.item_templates",
 update:"update clan_empire.inventory_items set equipped=$3 where account_id=$1 and id=$2 returning id"
});
export function createInventoryStore(driver,resolveLevel){
 if(typeof driver?.transaction!=="function"||typeof resolveLevel!=="function")throw Error("invalid_dependencies");
 return {list(identity){return driver.transaction(async query=>{
 const rows=await query(INVENTORY_SQL.account,[identity.provider,identity.subject]);
 if(rows.length!==1)throw Error("unknown_character");
 const character=rows[0],level=await resolveLevel(character,query);
 const items=(await query(INVENTORY_SQL.items,[character.account_id])).map(r=>({id:r.id,templateId:r.template_id,equipped:r.equipped}));
 const catalog=new Map((await query(INVENTORY_SQL.catalog,[])).map(r=>[r.id,{slot:r.slot,rarity:r.rarity,minLevel:r.min_level,bonuses:{strength:r.strength,defense:r.defense,endurance:r.endurance}}]));
 return {items,bonuses:equipmentBonuses(items,catalog,level)};
 });},change(identity,itemId,action){
 return driver.transaction(async query=>{
 const rows=await query(INVENTORY_SQL.account,[identity.provider,identity.subject]);
 if(rows.length!==1)throw Error("unknown_character");
 const character=rows[0],account=character.account_id;
 const level=await resolveLevel(character,query);
 const items=(await query(INVENTORY_SQL.items,[account])).map(r=>({id:r.id,templateId:r.template_id,equipped:r.equipped}));
 const catalog=new Map((await query(INVENTORY_SQL.catalog,[])).map(r=>[r.id,{slot:r.slot,rarity:r.rarity,minLevel:r.min_level,bonuses:{strength:r.strength,defense:r.defense,endurance:r.endurance}}]));
 const next=changeEquipment(items,catalog,level,itemId,action);
 const changes=next.items.filter((item,i)=>item.equipped!==items[i].equipped);
 // Unequip before equip to satisfy the partial unique slot index.
 changes.sort((a,b)=>Number(a.equipped)-Number(b.equipped));
 for(const item of changes){
 const updated=await query(INVENTORY_SQL.update,[account,item.id,item.equipped]);
 if(updated.length!==1)throw Error("unexpected_row_count");
 }
 return next;
 });
 }};
}
