import {saleGold} from "./shop-catalog.mjs";
import {recordAchievementEvent} from "./achievement-store.mjs";
import {locksOf} from "./lair/rules.mjs";
import {forgeBonuses} from "./forge.mjs";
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
 itemsForge:"select id,template_id,slot,equipped,upgrade_rank,to_jsonb(inventory_items)->'forge_make' as making from clan_empire.inventory_items where account_id=$1 order by id for update",
 catalog:"select id,slot,rarity,min_level,strength,defense,endurance from clan_empire.item_templates",
 sell:"select clan_empire.sell_bag_item_v1($1::uuid,$2::uuid) as credit",
 update:"update clan_empire.inventory_items set equipped=$3 where account_id=$1 and id=$2 returning id"
});
export function createInventoryStore(driver,resolveLevel,{includeStats=false,enableForge=false,enableAchievements=false,enableChronicle=false}={}){
 if(typeof driver?.transaction!=="function"||typeof resolveLevel!=="function")throw Error("invalid_dependencies");
 function calculate(items,catalog,level){if(!enableForge)return equipmentBonuses(items,catalog,level);const perItem=new Map(items.map(i=>[i.id,{...catalog.get(i.templateId),bonuses:forgeBonuses(i.templateId,i.upgrade)}]));return equipmentBonuses(items.map(i=>({...i,templateId:i.id})),perItem,level);}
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
 const items=(await query(enableForge?INVENTORY_SQL.itemsForge:INVENTORY_SQL.items,[character.account_id])).map(r=>({id:r.id,templateId:r.template_id,equipped:r.equipped,...(enableForge?{upgrade:int(r.upgrade_rank)}:{})}));
 const catalog=new Map((await query(INVENTORY_SQL.catalog,[])).map(r=>[r.id,{slot:r.slot,rarity:r.rarity,minLevel:r.min_level,bonuses:{strength:r.strength,defense:r.defense,endurance:r.endurance}}]));
 const bonuses=calculate(items,catalog,level);
 return {items,bonuses,...(ctx?{stats:combatStats(ctx.xp,bonuses,ctx.r)}:{})};
 });},change(identity,itemId,action){
 return driver.transaction(async query=>{
 const rows=await query(INVENTORY_SQL.account,[identity.provider,identity.subject]);
 if(rows.length!==1)throw Error("unknown_character");
 const character=rows[0],account=character.account_id;
 const ctx=await statsContext(character,query),level=ctx?.level??await resolveLevel(character,query);
 const raw=await query(enableForge?INVENTORY_SQL.itemsForge:INVENTORY_SQL.items,[account]),items=raw.map(r=>({id:r.id,templateId:r.template_id,equipped:r.equipped,...(enableForge?{upgrade:int(r.upgrade_rank)}:{})}));
 const catalog=new Map((await query(INVENTORY_SQL.catalog,[])).map(r=>[r.id,{slot:r.slot,rarity:r.rarity,minLevel:r.min_level,bonuses:{strength:r.strength,defense:r.defense,endurance:r.endurance}}]));
 if(action==="sell"){
  const item=items.find(i=>i.id===itemId);
  const price=saleGold(item?.templateId);
  if(!price||item.equipped||locksOf(character.lair_state).includes(itemId.slice(0,8).toLowerCase()))throw Error("unknown_item");
  const sold=await query(INVENTORY_SQL.sell,[account,itemId]);
  if(sold.length!==1||Number(sold[0].credit)!==price)throw Error("sale_conflict");
  const remaining=items.filter(i=>i!==item),bonuses=calculate(remaining,catalog,level);
  return {items:remaining,bonuses,...(ctx?{stats:combatStats(ctx.xp,bonuses,ctx.r)}:{})};
 }
 // A piece still on the anvil of its making cannot be put on.
 if(raw.some(r=>r.id===itemId&&r.making===true))throw Error("unknown_item");
 const next=changeEquipment(items,catalog,level,itemId,action);
 const changes=next.items.filter((item,i)=>item.equipped!==items[i].equipped);
 // Unequip before equip to satisfy the partial unique slot index.
 changes.sort((a,b)=>Number(a.equipped)-Number(b.equipped));
 for(const item of changes){
 const updated=await query(INVENTORY_SQL.update,[account,item.id,item.equipped]);
 if(updated.length!==1)throw Error("unexpected_row_count");
 }
 if(enableAchievements&&changes.some(i=>i.equipped)){
 const ruleRows=ctx?null:await query(INVENTORY_SQL.rules,[character.rules_version]);
 if(!ctx&&ruleRows.length!==1)throw Error("unknown_rules");
 await recordAchievementEvent({query,accountId:account,eventKey:"equipment:first",eventType:"equipment_equipped",totalXp:int(character.total_xp),rules:ctx?.r??rules(ruleRows[0]),enableChronicle});
 }
 const bonuses=calculate(next.items,catalog,level);
 return {...next,bonuses,...(ctx?{stats:combatStats(ctx.xp,bonuses,ctx.r)}:{})};
 });
 }};
}
