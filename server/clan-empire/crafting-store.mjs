import {recordChronicle} from "./chronicle-store.mjs";
import {int,rules} from "./db-rules.mjs";
import {ITEM_CATALOG} from "./item-catalog.mjs";
export const CRAFT_SQL=Object.freeze({
 lock:"select c.account_id,c.total_xp,to_jsonb(r) as rules from clan_empire.identities i join clan_empire.characters c on c.account_id=i.account_id join clan_empire.rules r on r.version=c.rules_version where i.provider=$1 and i.subject=$2 for update of c",
 stock:"select material_id,quantity from clan_empire.material_stock where account_id=$1 for update",
 items:"select id,template_id,equipped,upgrade_rank from clan_empire.inventory_items where account_id=$1 for update",
 receipt:"select result from clan_empire.craft_receipts where account_id=$1 and request_id=$2::uuid",
 debit:"update clan_empire.material_stock set quantity=$3 where account_id=$1 and material_id=$2 and quantity=$4 returning quantity",
 item:"insert into clan_empire.inventory_items(id,account_id,template_id,slot,equipped,upgrade_rank) values($1::uuid,$2,$3,$4,false,0) returning id",
 insert:"insert into clan_empire.craft_receipts(account_id,request_id,template_id,item_id,result) values($1,$2::uuid,$3,$4::uuid,$5::jsonb) returning request_id"
});
export function createCraftingStore(driver,{enableChronicle=false}={}){
 if(typeof driver?.transaction!=="function")throw Error("invalid_driver");
 return {transaction(identity,fn){return driver.transaction(async query=>{
 let account=null,stock=null;
 const owner=()=>{if(!account)throw Error("character_not_locked");return account;};
 async function one(sql,args){const rows=await query(sql,args);if(rows.length!==1)throw Error("unexpected_row_count");return rows[0];}
 return fn({
 async lockState(){if(account)throw Error("already_locked");const rows=await query(CRAFT_SQL.lock,[identity.provider,identity.subject]);if(!rows.length)return null;if(rows.length!==1)throw Error("unexpected_row_count");const c=rows[0];account=c.account_id;stock=Object.fromEntries((await query(CRAFT_SQL.stock,[account])).map(r=>[r.material_id,int(r.quantity)]));const items=(await query(CRAFT_SQL.items,[account])).map(r=>({id:r.id,templateId:r.template_id,equipped:r.equipped,upgrade:int(r.upgrade_rank)}));return {state:{totalXp:int(c.total_xp),materials:{...stock},items},rules:rules(c.rules)};},
 async readReceipt(id){const rows=await query(CRAFT_SQL.receipt,[owner(),id]);if(rows.length>1)throw Error("unexpected_row_count");return rows[0]?.result??null;},
 async saveCraft(materials,item){const a=owner(),template=ITEM_CATALOG.find(t=>t.id===item.templateId);if(!template)throw Error("invalid_template");for(const [k,n] of Object.entries(materials).sort(([a],[b])=>a.localeCompare(b))){const old=stock[k]??0;if(!Number.isSafeInteger(n)||n<0||n>old)throw Error("invalid_material");if(n!==old)await one(CRAFT_SQL.debit,[a,k,n,old]);}await one(CRAFT_SQL.item,[item.id,a,item.templateId,template.slot]);},
 async insertReceipt(id,result){await one(CRAFT_SQL.insert,[owner(),id,result.templateId,result.item.id,result]);if(enableChronicle)await recordChronicle({query,accountId:owner(),eventKey:"craft:"+id,eventType:"craft",details:{templateId:result.templateId,itemId:result.item.id}});}
 });
 });}};
}
