// Experimental server-only transport. No live token acquisition or deployed route.
import {SNAPSHOT_V2_SQL} from "./snapshot-v2-service.mjs";
const PROJECT_ORIGIN="https://muuljcthjwwcmahyryry.supabase.co";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SUBJECT=/^[1-9][0-9]{0,15}$/;
const fail=()=>{throw Error("data_api_unavailable");};
function checkToken(token,actorId,now){
 // Unverified decoding is only a deny-list check; PostgREST MUST verify the signature.
 try{
  if(typeof token!=="string"||token.length>8192||!/^[-\w]+\.[-\w]+\.[-\w]+$/.test(token))fail();
  const claims=JSON.parse(Buffer.from(token.split(".")[1],"base64url").toString("utf8"));
  if(claims.sub!==actorId||claims.role!=="authenticated"||claims.iss!==PROJECT_ORIGIN+"/auth/v1"||
     !Number.isInteger(claims.exp)||claims.exp<=now||claims.exp>now+86400)fail();
 }catch{fail();}
}
const hash=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const subject=x=>typeof x==="string"&&SUBJECT.test(x)&&Number(x)<=4503599627370495;
const objectOrNull=x=>x===null||(typeof x==="object"&&!Array.isArray(x));
const tokenHash={p_token_hash:hash};
const requestId=x=>typeof x==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
const trainingResult=x=>{
 if(!x||typeof x!=="object"||Array.isArray(x))return false;
 if(Object.keys(x).length===1)return ["insufficient_energy","character_not_found"].includes(x.error);
 return Object.keys(x).length===3&&x.xp===5&&Number.isInteger(x.level)&&x.level>=1&&x.level<=100&&
  Number.isInteger(x.energy)&&x.energy>=0&&x.energy<=1000000;
};
const rpcParams=Object.freeze({
 snapshot_v2:{...tokenHash,p_subject:subject},
 issue_session:{...tokenHash,p_proof_hash:hash,p_subject:subject,p_auth_date:x=>Number.isSafeInteger(x)&&x>0},
 session_subject:tokenHash,revoke_session:tokenHash,character_read:tokenHash,
 character_register:{...tokenHash,p_nickname:x=>typeof x==="string"&&[...x].length>=2&&[...x].length<=32,p_form:x=>x==="black"||x==="silver"},
 training_resolve:{...tokenHash,p_request_id:requestId},
 consume_limit:{p_key:hash}
});
const rpcResult=Object.freeze({
 snapshot_v2:objectOrNull,issue_session:x=>x===null||(typeof x==="string"&&Number.isFinite(Date.parse(x))),
 session_subject:x=>x===null||subject(x),revoke_session:x=>x===true,
 training_resolve:trainingResult,character_read:objectOrNull,character_register:objectOrNull,consume_limit:x=>typeof x==="boolean"
});
export function createDataApiRpc({origin,enabled=false,publishableKey,actorId,getAccessToken,fetchImpl=globalThis.fetch,nowSeconds=()=>Math.floor(Date.now()/1000)}={}){
 if(enabled!==true||origin!==PROJECT_ORIGIN||typeof publishableKey!=="string"||!/^sb_publishable_[A-Za-z0-9_-]{16,200}$/.test(publishableKey)||
    typeof actorId!=="string"||!UUID.test(actorId)||typeof getAccessToken!=="function"||typeof fetchImpl!=="function")throw Error("data_api_disabled");
 return async (name,body)=>{
  const valid=Object.hasOwn(rpcParams,name)&&rpcParams[name];
  if(!valid||!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==Object.keys(valid).length||
     !Object.entries(valid).every(([key,check])=>Object.hasOwn(body,key)&&check(body[key])))throw Error("unexpected_data_api_query");
  try{
   const token=await getAccessToken();
   checkToken(token,actorId,nowSeconds());
   const response=await fetchImpl(PROJECT_ORIGIN+"/rest/v1/rpc/"+name,{
    method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(5000),
    headers:{"apikey":publishableKey,"Authorization":"Bearer "+token,"Content-Type":"application/json","Content-Profile":"clan_empire_data_api","Accept":"application/json"},
    body:JSON.stringify(body)
   });
   if(!response.ok||!response.body||!/^application\/json(?:;|$)/i.test(response.headers.get("content-type")??""))fail();
   const reader=response.body.getReader();
   const chunks=[];let total=0;
   try{
    while(true){
     const {done,value}=await reader.read();if(done)break;
     total+=value.byteLength;if(total>65536){await reader.cancel();fail();}
     chunks.push(value);
    }
   }finally{reader.releaseLock();}
   const raw=JSON.parse(Buffer.concat(chunks).toString("utf8"));
   if(!rpcResult[name](raw))fail();
   return raw;
  }catch{fail();}
 };
}

export function createDataApiSnapshotQuery(config){
 const rpc=createDataApiRpc(config);
 return async(statement,params)=>{
  if(statement!==SNAPSHOT_V2_SQL||!Array.isArray(params)||params.length!==2)throw Error("unexpected_data_api_query");
  return {rows:[{snapshot:await rpc("snapshot_v2",{p_token_hash:params[0],p_subject:params[1]})}]};
 };
}
