// Disabled server-only account adapter; no route, hosted credentials or live deployment.
import {createHash,createHmac} from "node:crypto";
import {createDataApiRpc} from "./data-api-snapshot.mjs";
import {createTelegramSessionService} from "./telegram-session.mjs";
import {characterSnapshot} from "./character-service.mjs";
import {createCharacterApi} from "./character-api.mjs";
import {createSnapshotV2Service,SNAPSHOT_V2_SQL} from "./snapshot-v2-service.mjs";
import {isFreeForm} from "../../release/clan-empire-preview/appearance.mjs";
const hash=proof=>createHash("sha256").update(proof).digest("hex");
export function createDataApiRuntime({botToken,allowSubject,rateSecret,allowedOrigins,enableTraining=false,...config}={}){
 if(config.enabled!==true||typeof botToken!=="string"||!botToken||typeof allowSubject!=="function"||
    typeof rateSecret!=="string"||rateSecret.length<32)throw Error("data_api_disabled");
 const rpc=createDataApiRpc(config);
 const sessions=createTelegramSessionService({botToken,allowSubject,nowSeconds:config.nowSeconds,store:{
  async issue(p){
   const expiry=await rpc("issue_session",{p_token_hash:p.tokenHash,p_proof_hash:p.proofHash,p_subject:p.subject,p_auth_date:p.authDate});
   return expiry===null?null:new Date(expiry).toISOString();
  },
  read:p_token_hash=>rpc("session_subject",{p_token_hash}),
  revoke:p_token_hash=>rpc("revoke_session",{p_token_hash})
 }});
 async function credential(c){
  if(c?.provider!=="telegram_session")throw Error("invalid_credentials");
  await sessions.verify(c.proof);
  return hash(c.proof);
 }
 const service={
  async get(c){
   const row=await rpc("character_read",{p_token_hash:await credential(c)});
   return row===null?null:characterSnapshot(row);
  },
  async register(c,nickname,form){
   const p_token_hash=await credential(c);
   if(typeof nickname!=="string"||[...nickname.trim()].length<2||[...nickname.trim()].length>32||/[\u0000-\u001f\u007f-\u009f]/.test(nickname))throw Error("invalid_nickname");
   if(!isFreeForm(form))throw Error("invalid_form");
   const row=await rpc("character_register",{p_token_hash,p_nickname:nickname.trim(),p_form:form});
   if(!row)throw Error("missing_character");
   return characterSnapshot(row);
  }
 };
 const snapshotV2Service=createSnapshotV2Service({verifySession:sessions.verify,query:async(sql,params)=>{
  if(sql!==SNAPSHOT_V2_SQL||params.length!==2)throw Error("unexpected_data_api_query");
  return {rows:[{snapshot:await rpc("snapshot_v2",{p_token_hash:params[0],p_subject:params[1]})}]};
 }});
 const trainingService=enableTraining===true?async({proof,requestId})=>{
  const p_token_hash=await credential({provider:"telegram_session",proof});
  const result=await rpc("training_resolve",{p_token_hash,p_request_id:requestId});
  if(Object.hasOwn(result,"error"))throw Error(result.error);
  return result;
 }:undefined;
 return createCharacterApi({service,sessionService:sessions,allowedOrigins,snapshotV2Service,trainingService,
  rateLimit:({key})=>rpc("consume_limit",{p_key:createHmac("sha256",rateSecret).update(key).digest("hex")})});
}
