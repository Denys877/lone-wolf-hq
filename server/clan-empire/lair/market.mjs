import {createHash} from "node:crypto";
import {isMarketPage} from "../../../release/clan-empire-preview/market-world.mjs";
// The counter of the outer market. Lots change only inside the transaction of
// the lair, through one database function; here they are only read.
export const MARKET_SQL="select clan_empire.read_market_v1($1::text,$2::text) as market";
export function createMarketService({verifySession,query}){
 if(typeof verifySession!=="function"||typeof query!=="function")throw Error("invalid_configuration");
 return async({proof})=>{
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string")throw Error("invalid_credentials");
  const rows=(await query(MARKET_SQL,[createHash("sha256").update(proof).digest("hex"),identity.subject]))?.rows;
  if(rows?.length!==1)throw Error("invalid_database_response");
  if(rows[0].market===null)throw Error("invalid_credentials");
  if(!isMarketPage(rows[0].market))throw Error("invalid_database_response");
  return rows[0].market;
 };
}
