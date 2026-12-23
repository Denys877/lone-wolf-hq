import {recordChronicle} from "./chronicle-store.mjs";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const requestUuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export function createForgeService({verifySession,store}){
 if(typeof verifySession!=="function"||typeof store?.upgrade!=="function")throw Error("invalid_configuration");
 return async function upgrade({proof,itemId,requestId}){
 if(typeof itemId!=="string"||!uuid.test(itemId)||typeof requestId!=="string"||!requestUuid.test(requestId))throw Error("invalid_request");
 const identity=await verifySession(proof);
 if(identity?.provider!=="telegram"||typeof identity.subject!=="string"||!identity.subject)throw Error("invalid_credentials");
 return store.upgrade({provider:identity.provider,subject:identity.subject},itemId,requestId);
 };
}
export const FORGE_SQL=Object.freeze({
 account:"select c.account_id from clan_empire.identities i join clan_empire.characters c on c.account_id=i.account_id where i.provider=$1 and i.subject=$2 for update of c",
 upgrade:"select clan_empire.upgrade_forge_item($1::uuid,$2::uuid,$3::uuid) as result"
});
export function createForgeStore(driver,{enableChronicle=false}={}){
 if(typeof driver?.transaction!=="function")throw Error("invalid_driver");
 return {upgrade(identity,itemId,requestId){return driver.transaction(async query=>{
 const rows=await query(FORGE_SQL.account,[identity.provider,identity.subject]);
 if(rows.length!==1)throw Error("unknown_character");
 const result=await query(FORGE_SQL.upgrade,[rows[0].account_id,itemId,requestId]);
 if(result.length!==1||!result[0].result)throw Error("unexpected_row_count");
 const receipt=result[0].result;
 if(enableChronicle)await recordChronicle({query,accountId:rows[0].account_id,eventKey:"forge:"+requestId,eventType:"forge",details:{itemId:receipt.itemId,upgrade:receipt.upgrade,goldPaid:receipt.goldPaid}});
 return receipt;
 });}};
}
