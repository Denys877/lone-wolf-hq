import {createSnapshotService,SNAPSHOT_SQL} from "./snapshot-service.mjs";
import {createHmac} from "node:crypto";
import {createCharacterApi} from "./character-api.mjs";
import {createCharacterService} from "./character-service.mjs";
import {createCharacterStore,READ_SQL,REGISTER_SQL} from "./character-store.mjs";
import {createTelegramSessionService,createTelegramSessionStore,SESSION_SQL} from "./telegram-session.mjs";
import {createSessionShop,PURCHASE_SQL} from "./shop-purchase-adapter.mjs";
export const ROLE_SQL="select current_user as role";
export const RATE_SQL="select clan_empire.consume_rate_limit($1::text) as allowed";
const allowed=new Set([ROLE_SQL,RATE_SQL,READ_SQL,REGISTER_SQL,...Object.values(SESSION_SQL)]);
export async function createGameRuntime({query,botToken,rateSecret,allowedOrigins,allowSubject,shopQuery,snapshotQuery}){
 if(typeof query!=="function"||typeof rateSecret!=="string"||rateSecret.length<32)throw Error("invalid_server_configuration");
 // The driver must use the dedicated role on every connection, not just startup.
 const checked=async(sql,params)=>{if(!allowed.has(sql))throw Error("unexpected_sql");return query(sql,params);};
 const role=await checked(ROLE_SQL,[]);
 if(role?.rows?.length!==1||role.rows[0].role!=="clan_empire_runtime")throw Error("invalid_database_role");
 const sessions=createTelegramSessionService({botToken,allowSubject,store:createTelegramSessionStore(checked)});
 const service=createCharacterService({store:createCharacterStore(checked),verifyTelegram:()=>{throw Error("invalid_credentials");},verifyTelegramSession:sessions.verify,verifyWeb:()=>{throw Error("invalid_web_credentials");}});
 const rateLimit=createRateLimiter(checked,rateSecret);
 let shopService;
 if(shopQuery!==undefined){
  if(typeof shopQuery!=="function")throw Error("invalid_shop_configuration");
  const shopRole=await shopQuery(ROLE_SQL,[]);
  if(shopRole?.rows?.length!==1||shopRole.rows[0].role!=="clan_empire_shop_runtime")throw Error("invalid_shop_database_role");
  shopService=createSessionShop({sessions,query:async(sql,params)=>{
   if(sql!==PURCHASE_SQL)throw Error("unexpected_shop_sql");
   return shopQuery(sql,params);
  }});
 }
 let snapshotService;
 if(snapshotQuery!==undefined){
  if(typeof snapshotQuery!=="function")throw Error("invalid_snapshot_configuration");
  const snapshotRole=await snapshotQuery(ROLE_SQL,[]);
  if(snapshotRole?.rows?.length!==1||snapshotRole.rows[0].role!=="clan_empire_snapshot_runtime")throw Error("invalid_snapshot_database_role");
  snapshotService=createSnapshotService({verifySession:sessions.verify,query:(sql,params)=>{
   if(sql!==SNAPSHOT_SQL)throw Error("unexpected_snapshot_sql");
   return snapshotQuery(sql,params);
  }});
 }
 return createCharacterApi({service,sessionService:sessions,allowedOrigins,rateLimit,shopService,snapshotService});
}

export function createRateLimiter(query,rateSecret){
 if(typeof query!=="function"||typeof rateSecret!=="string"||rateSecret.length<32)throw Error("invalid_server_configuration");
 return async({key})=>{
  const hash=createHmac("sha256",rateSecret).update(key,"utf8").digest("hex");
  const result=await query(RATE_SQL,[hash]);
  if(result?.rows?.length!==1||typeof result.rows[0].allowed!=="boolean")throw Error("invalid_database_response");
  return result.rows[0].allowed;
 };
}
