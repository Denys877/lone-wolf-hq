import {quoteShopItem} from "./shop-catalog.mjs";
import {BAG_CAPACITY} from "./inventory.mjs";
import {INVENTORY_SQL} from "./inventory-store.mjs";
export const SHOP_SQL=Object.freeze({
 receipt:"select template_id,item_id,gold_paid,gold_after from clan_empire.shop_receipts where account_id=$1 and request_id=$2",
 count:"select count(*)::integer as count from clan_empire.inventory_items where account_id=$1 and not equipped",
 debit:"select clan_empire.apply_wallet_event($1,$2,$3,0) as wallet",
 item:"insert into clan_empire.inventory_items(account_id,template_id,slot) select $1,id,slot from clan_empire.item_templates where id=$2 and min_level<=$3 returning id",
 record:"insert into clan_empire.shop_receipts(account_id,request_id,template_id,item_id,gold_paid,gold_after) values($1,$2,$3,$4,$5,$6) returning item_id"
});
// Private draft: driver must roll back on every thrown error; no public endpoint.
export function createShopStore(driver,resolveLevel){
 if(typeof driver?.transaction!=="function"||typeof resolveLevel!=="function")throw Error("invalid_dependencies");
 return {purchase(identity,templateId,requestId){
 if(typeof requestId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId))throw Error("invalid_request_id");
 requestId=requestId.toLowerCase();
 return driver.transaction(async query=>{
 const rows=await query(INVENTORY_SQL.account,[identity.provider,identity.subject]);
 if(rows.length!==1)throw Error("unknown_character");
 const c=rows[0],a=c.account_id;
 const prior=await query(SHOP_SQL.receipt,[a,requestId]);
 if(prior.length>1)throw Error("unexpected_row_count");
 if(prior.length===1){
 const p=prior[0];if(p.template_id!==templateId)throw Error("request_conflict");
 return {itemId:p.item_id,goldPaid:Number(p.gold_paid),goldAfter:Number(p.gold_after)};
 }
 const level=await resolveLevel(c,query),price=quoteShopItem(templateId,level).gold;
 const count=await query(SHOP_SQL.count,[a]);
 if(count.length!==1||!Number.isSafeInteger(count[0].count)||count[0].count<0)throw Error("invalid_inventory_count");
 if(count[0].count>=BAG_CAPACITY)throw Error("bag_full");
 const debit=await query(SHOP_SQL.debit,[a,"shop:"+requestId,-price]);
 const gold=debit[0]?.wallet?.gold;
 if(debit.length!==1||!Number.isSafeInteger(gold)||gold<0)throw Error("invalid_wallet");
 const item=await query(SHOP_SQL.item,[a,templateId,level]);
 if(item.length!==1||!item[0].id)throw Error("shop_catalog_mismatch");
 const saved=await query(SHOP_SQL.record,[a,requestId,templateId,item[0].id,price,gold]);
 if(saved.length!==1||saved[0].item_id!==item[0].id)throw Error("unexpected_row_count");
 return {itemId:item[0].id,goldPaid:price,goldAfter:gold};
 });
 }};
}
