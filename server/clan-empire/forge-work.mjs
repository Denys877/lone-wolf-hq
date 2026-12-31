import {createHash} from "node:crypto";
import {recordChronicle} from "./chronicle-store.mjs";
import {int} from "./db-rules.mjs";
import {locksOf} from "./lair/rules.mjs";
import {breakOf,isAnvil,stepOf} from "../../release/clan-empire-preview/forge-world.mjs";
// The working forge: one more step for a thing, a finished one off the anvil, a spare
// one broken. The server counts the price from its own data; the page names only the
// thing and the rank it saw, so a second tap of an old picture changes nothing.
export const FORGE_WORK_SQL=Object.freeze({
 lock:"select c.account_id,c.lair_state,floor(extract(epoch from clock_timestamp())*1000)::bigint as now_ms from clan_empire.identities i join clan_empire.characters c on c.account_id=i.account_id where i.provider=$1 and i.subject=$2 for update of c",
 receipt:"select item_id,result from clan_empire.forge_receipts where account_id=$1 and request_id=$2::uuid",
 items:"select id,template_id,equipped,upgrade_rank,forge_until from clan_empire.inventory_items where account_id=$1 for update",
 save:"select clan_empire.forge_save_v1($1::uuid,$2::uuid,$3::uuid,$4::jsonb,$5::jsonb) as gold"
});
export const FORGE_STATE_SQL="select clan_empire.read_forge_v1($1::text,$2::text) as anvil";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,requestUuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const minus=list=>Object.fromEntries(Object.entries(list).map(([k,n])=>[k,-n]));
// Pure: what the order changes. items are the unsold things of one locked player.
export function forgeOrder(items,itemId,action,{now,locks=[]}){
 const refuse=()=>{throw Error("upgrade_unavailable");},item=items.find(i=>i.id===itemId);
 if(!item)refuse();
 const [what,seen]=action.split(":"),was=item.upgrade;
 if(what==="collect"){
  if(!item.until||item.until>now)refuse();
  return {was,rank:was+1,until:0,gone:false,gold:0,materials:{}};
 }
 if(Number(seen)!==was||item.until)refuse();
 if(what==="break"){
  if(item.equipped||locks.includes(itemId.slice(0,8)))refuse();
  return {was,rank:was,until:0,gone:true,gold:0,materials:breakOf(item.templateId,was)};
 }
 const step=stepOf(item.templateId,was);
 if(step.ms&&items.some(i=>i.until))refuse();
 return {was,rank:step.ms?was:step.to,until:step.ms?now+step.ms:0,gone:false,gold:step.gold,materials:minus(step.materials)};
}
export function createForgeWork({verifySession,driver,enableChronicle=false}){
 if(typeof verifySession!=="function"||typeof driver?.transaction!=="function")throw Error("invalid_configuration");
 return async function act({proof,action,itemId,requestId}){
  if(typeof action!=="string"||!/^(?:collect|(?:upgrade|break):(?:\d|1[0-5]))$/.test(action)||typeof itemId!=="string"||!uuid.test(itemId)||typeof requestId!=="string"||!requestUuid.test(requestId))throw Error("invalid_request");
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string"||!identity.subject)throw Error("invalid_credentials");
  return driver.transaction(async query=>{
   const [me,...more]=await query(FORGE_WORK_SQL.lock,[identity.provider,identity.subject]);
   if(!me||more.length)throw Error("unknown_character");
   const account=me.account_id,[old]=await query(FORGE_WORK_SQL.receipt,[account,requestId]);
   if(old){if(old.item_id!==itemId||old.result?.action!==action)throw Error("request_conflict");return old.result;}
   const items=(await query(FORGE_WORK_SQL.items,[account])).map(r=>({id:r.id,templateId:r.template_id,equipped:r.equipped,upgrade:int(r.upgrade_rank),until:r.forge_until===null?0:int(r.forge_until)}));
   const change=forgeOrder(items,itemId,action,{now:int(me.now_ms),locks:locksOf(me.lair_state)});
   const result={itemId,action,upgrade:change.rank,until:change.until,goldPaid:change.gold,materials:change.materials};
   await query(FORGE_WORK_SQL.save,[account,requestId,itemId,change,result]);
   if(enableChronicle&&change.rank>change.was)await recordChronicle({query,accountId:account,eventKey:"forge:"+requestId,eventType:"forge",details:{itemId,upgrade:change.rank,goldPaid:change.gold}});
   return result;
  });
 };
}
// The anvil for the snapshot, or null when it cannot be read: the rest of the game goes on.
export async function readAnvil(query,proof,subject){
 const rows=(await query(FORGE_STATE_SQL,[createHash("sha256").update(proof).digest("hex"),subject]))?.rows;
 if(rows?.length!==1)throw Error("invalid_database_response");
 if(rows[0].anvil===null)throw Error("invalid_credentials");
 if(!isAnvil(rows[0].anvil))throw Error("invalid_database_response");
 return rows[0].anvil;
}
