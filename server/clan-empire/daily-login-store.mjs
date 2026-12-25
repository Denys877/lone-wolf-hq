import {recordChronicle} from "./chronicle-store.mjs";
export const DAILY_SQL=Object.freeze({
 account:"select c.account_id from clan_empire.identities i join clan_empire.characters c on c.account_id=i.account_id where i.provider=$1 and i.subject=$2 for update of c",
 receipt:"select jsonb_build_object('day',c.login_day,'step',c.step,'gold',c.gold,'alreadyClaimed',r.already_claimed) as result from clan_empire.daily_login_receipts r join clan_empire.daily_login_claims c using(account_id,login_day) where r.account_id=$1 and r.request_id=$2::uuid",
 insert:"insert into clan_empire.daily_login_receipts(account_id,request_id,login_day,already_claimed) values($1,$2::uuid,$3::date,$4::boolean) returning request_id",
 bonus:"select clan_empire.apply_wallet_event($1::uuid,'daily-crystals:' || $2::text,0::bigint,10::bigint) as balance",
 claim:"select clan_empire.claim_daily_login($1::uuid) as result"
});
export function createDailyLoginStore(driver,{enableChronicle=false,enableCrystals=false}={}){
 if(typeof driver?.transaction!=="function")throw Error("invalid_driver");
 return {claim(identity,requestId){return driver.transaction(async query=>{
 const rows=await query(DAILY_SQL.account,[identity.provider,identity.subject]);
 if(rows.length!==1)throw Error("unknown_character");
 const accountId=rows[0].account_id;
 if(requestId!==undefined){
  const prior=await query(DAILY_SQL.receipt,[accountId,requestId]);
  if(prior.length>1)throw Error("unexpected_row_count");
  if(prior.length===1)return prior[0].result;
 }
 const claims=await query(DAILY_SQL.claim,[accountId]);
 if(claims.length!==1||!claims[0].result)throw Error("unexpected_row_count");
 const result=claims[0].result;
 // The locked server claim determines eligibility. Keep both wallet events
 // in the same transaction, keyed by account and UTC day, never by client time.
 if(enableCrystals&&result.step===7&&result.alreadyClaimed===false){
  const credit=await query(DAILY_SQL.bonus,[accountId,result.day]);
  if(credit.length!==1||!credit[0].balance)throw Error("daily_bonus_failed");
 }
 if(requestId!==undefined){
  const saved=await query(DAILY_SQL.insert,[accountId,requestId,result.day,result.alreadyClaimed]);
  if(saved.length!==1)throw Error("unexpected_row_count");
 }
 if(enableChronicle)await recordChronicle({query,accountId,eventKey:"daily:"+result.day,eventType:"daily_claim",details:{day:result.day,step:result.step,gold:result.gold}});
 return result;
 });}};
}
export function createDailyLoginService({verifySession,store}){
 if(typeof verifySession!=="function"||typeof store?.claim!=="function")throw Error("invalid_configuration");
 return async function claim(proof,requestId){
 if(requestId!==undefined&&(typeof requestId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(requestId)))throw Error("invalid_request");
 if(typeof proof!=="string"||!proof||proof.length>16384)throw Error("invalid_credentials");
 const identity=await verifySession(proof);
 if(identity?.provider!=="telegram"||typeof identity.subject!=="string"||!identity.subject)throw Error("invalid_credentials");
 return store.claim({provider:identity.provider,subject:identity.subject},requestId);
 };
}
