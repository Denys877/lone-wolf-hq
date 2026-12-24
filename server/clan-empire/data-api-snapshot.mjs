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
export function createDataApiSnapshotQuery({origin,enabled=false,publishableKey,actorId,getAccessToken,fetchImpl=globalThis.fetch,nowSeconds=()=>Math.floor(Date.now()/1000)}={}){
 if(enabled!==true||origin!==PROJECT_ORIGIN||typeof publishableKey!=="string"||!/^sb_publishable_[A-Za-z0-9_-]{16,200}$/.test(publishableKey)||
    typeof actorId!=="string"||!UUID.test(actorId)||typeof getAccessToken!=="function"||typeof fetchImpl!=="function")throw Error("data_api_disabled");
 return async (statement,params)=>{
  if(statement!==SNAPSHOT_V2_SQL||!Array.isArray(params)||params.length!==2||
    typeof params[0]!=="string"||!/^[a-f0-9]{64}$/.test(params[0])||typeof params[1]!=="string"||!SUBJECT.test(params[1])||
    Number(params[1])>4503599627370495)throw Error("unexpected_data_api_query");
  try{
   const token=await getAccessToken();
   checkToken(token,actorId,nowSeconds());
   const response=await fetchImpl(PROJECT_ORIGIN+"/rest/v1/rpc/snapshot_v2",{
    method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(5000),
    headers:{"apikey":publishableKey,"Authorization":"Bearer "+token,"Content-Type":"application/json","Content-Profile":"clan_empire_data_api","Accept":"application/json"},
    body:JSON.stringify({p_token_hash:params[0],p_subject:params[1]})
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
   if(raw!==null&&(typeof raw!=="object"||Array.isArray(raw)))fail();
   return {rows:[{snapshot:raw}]};
  }catch{fail();}
 };
}
