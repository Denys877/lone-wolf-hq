import {rollHuntLoot} from "./loot.mjs";
// Private transaction helper: caller must already hold the character row lock.
// Call after inserting the hunt receipt, before committing the hunt transaction.
export const LOOT_SQL=Object.freeze({
 receipt:"select item_id from clan_empire.hunt_loot_receipts where account_id=$1 and request_id=$2",
 hunt:"select result from clan_empire.hunt_receipts where account_id=$1 and request_id=$2",
 count:"select count(*)::integer as count from clan_empire.inventory_items where account_id=$1 and not equipped",
 item:"insert into clan_empire.inventory_items(account_id,template_id,slot) select $1,id,slot from clan_empire.item_templates where id=$2 and min_level<=$3 returning id",
 record:"insert into clan_empire.hunt_loot_receipts(account_id,request_id,item_id) values($1,$2,$3) returning item_id"
});
export async function awardLockedHuntLoot({query,accountId,requestId,level,random}){
 if(typeof query!=="function"||!accountId||!requestId)throw Error("invalid_loot_context");
 const existing=await query(LOOT_SQL.receipt,[accountId,requestId]);
 if(existing.length>1)throw Error("unexpected_row_count");
 if(existing.length===1)return existing[0].item_id;
 const hunt=await query(LOOT_SQL.hunt,[accountId,requestId]);
 if(hunt.length!==1||typeof hunt[0].result?.victory!=="boolean")throw Error("invalid_hunt_receipt");
 const count=await query(LOOT_SQL.count,[accountId]);
 if(count.length!==1)throw Error("unexpected_row_count");
 const template=rollHuntLoot({victory:hunt[0].result.victory,level,bagCount:count[0].count},random);
 let itemId=null;
 if(template){
 const rows=await query(LOOT_SQL.item,[accountId,template,level]);
 if(rows.length!==1||!rows[0].id)throw Error("loot_catalog_mismatch");
 itemId=rows[0].id;
 }
 const saved=await query(LOOT_SQL.record,[accountId,requestId,itemId]);
 if(saved.length!==1||saved[0].item_id!==itemId)throw Error("unexpected_row_count");
 return itemId;
}
