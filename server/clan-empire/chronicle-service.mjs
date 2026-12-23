import {listChronicle} from "./chronicle-store.mjs";
export const CHRONICLE_ACCOUNT_SQL="select c.account_id from clan_empire.identities i join clan_empire.characters c on c.account_id=i.account_id where i.provider=$1 and i.subject=$2";
 // Private read service; no arbitrary account IDs or event writes.
export function createChronicleService({verifySession,driver}){
 if(typeof verifySession!=="function"||typeof driver?.transaction!=="function")throw Error("invalid_configuration");
 return async function chronicle({proof,limit=20,cursor=null}){
 if(typeof proof!=="string"||!proof||proof.length>16384)throw Error("invalid_credentials");
 const identity=await verifySession(proof);
 if(identity?.provider!=="telegram"||typeof identity.subject!=="string"||!identity.subject)throw Error("invalid_credentials");
 return driver.transaction(async query=>{
 const rows=await query(CHRONICLE_ACCOUNT_SQL,[identity.provider,identity.subject]);
 if(rows.length!==1)throw Error("unknown_character");
 return listChronicle({query,accountId:rows[0].account_id,limit,cursor});
 });
 };
}
