import {combatStats} from "./combat-stats.mjs";
import {int,rules} from "./db-rules.mjs";
import {progression} from "./rules.mjs";
import {equipmentBonuses} from "./inventory.mjs";
import {changeEquipment} from "./equipment.mjs";
// Draft private store. resolveLevel must use authoritative character rules.
export const INVENTORY_SQL=Object.freeze({
 rules:"select * from clan_empire.rules where version=$1",
 account:"select c.* from clan_empire.identities i join clan_empire.characters c on c.account_id=i.account_id where i.provider=$1 and i.subject=$2 for update of c",
 items:"select id,template_id,slot,equipped from clan_empire.inventory_items where account_id=$1 order by id for update",
 catalog:"select id,slot,rarity,min_level,strength,defense,endurance from clan_empire.item_templates",
 update:"update clan_empire.inventory_items set equipped=$3 where account_id=$1 and id=$2 returning id"
});
export function createInventoryStore(driver,resolveLevel,{includeStats=false}={}){
 if(typeof driver?.transaction!=="function"||typeof resolveLevel!=="function")throw Error("invalid_dependencies");
 async function statsContext(character,query){
 if(!includeStats)return null;
 const rows=await query(INVENTORY_SQL.rules,[character.rules_version]);
 if(rows.length!==1)throw Error("unknown_rules");
 const r=rules(rows[0]),xp=int(character.total_xp);
 return {r,xp,level:progression(xp,r).level};
 }
 return {list(identity){return driver.transaction(async query=>{
 const rows=await query(INVENTORY_SQL.account,[identity.provider,identity.subject]);
 if(rows.length!==1)throw Error("unknown_character");
 const character=rows[0],ctx=await statsContext(character,query),level=ctx?.level??await resolveLevel(character,query);
 const items=(await query(INVENTORY_SQL.items,[character.account_id])).map(r=>({id:r.id,templateId:r.template_id,equipped:r.equipped}));
 const catalog=new Map((await query(INVENTORY_SQL.catalog,[])).map(r=>[r.id,{slot:r.slot,rarity:r.rarity,minLevel:r.min_level,bonuses:{strength:r.strength,defense:r.defense,endurance:r.endurance}}]));
 const bonuses=equipmentBonuses(items,catalog,level);
 return {items,bonuses,...(ctx?{stats:combatStats(ctx.xp,bonuses,ctx.r)}:{})};
 });},change(identity,itemId,action){
 return driver.transaction(async query=>{
 const rows=await query(INVENTORY_SQL.account,[identity.provider,identity.subject]);
 if(rows.length!==1)throw Error("unknown_character");
 const character=rows[0],account=character.account_id;
 const ctx=await statsContext(character,query),level=ctx?.level??await resolveLevel(character,query);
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
 return {...next,...(ctx?{stats:combatStats(ctx.xp,next.bonuses,ctx.r)}:{})};
 });
 }};
}
