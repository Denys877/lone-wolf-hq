import {recordChronicle} from "./chronicle-store.mjs";
export const DAILY_SQL=Object.freeze({
 account:"select c.account_id from clan_empire.identities i join clan_empire.characters c on c.account_id=i.account_id where i.provider=$1 and i.subject=$2 for update of c",
 claim:"select clan_empire.claim_daily_login($1::uuid) as result"
});
export function createDailyLoginStore(driver,{enableChronicle=false}={}){
 if(typeof driver?.transaction!=="function")throw Error("invalid_driver");
 return {claim(identity){return driver.transaction(async query=>{
 const rows=await query(DAILY_SQL.account,[identity.provider,identity.subject]);
 if(rows.length!==1)throw Error("unknown_character");
 const accountId=rows[0].account_id;
 const claims=await query(DAILY_SQL.claim,[accountId]);
 if(claims.length!==1||!claims[0].result)throw Error("unexpected_row_count");
 const result=claims[0].result;
 if(enableChronicle)await recordChronicle({query,accountId,eventKey:"daily:"+result.day,eventType:"daily_claim",details:{day:result.day,step:result.step,gold:result.gold}});
 return result;
 });}};
}
export function createDailyLoginService({verifySession,store}){
 if(typeof verifySession!=="function"||typeof store?.claim!=="function")throw Error("invalid_configuration");
 return async function claim(proof){
 if(typeof proof!=="string"||!proof||proof.length>16384)throw Error("invalid_credentials");
 const identity=await verifySession(proof);
 if(identity?.provider!=="telegram"||typeof identity.subject!=="string"||!identity.subject)throw Error("invalid_credentials");
 return store.claim({provider:identity.provider,subject:identity.subject});
 };
}
