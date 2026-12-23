import {apiBase} from "./api-base.mjs";
// Private alpha transport only; never falls back to local rewards.
export function createV04Client({apiOrigin,getCredentials,fetchImpl=fetch}){
 const base=apiBase(apiOrigin);
 if(typeof getCredentials!=="function"||typeof fetchImpl!=="function")throw Error("invalid_configuration");
 async function call(path,key,args={}){
 const credentials=await getCredentials();
 if(credentials?.provider!=="telegram_session"||typeof credentials.proof!=="string"||!credentials.proof)throw Error("authentication_required");
 let response;
 try{response=await fetchImpl(base+"/v1/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...args,proof:credentials.proof}),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});}catch{throw Error("service_unavailable");}
 if(response.status===401)throw Error("authentication_required");
 if(response.status===429)throw Error("rate_limited");
 let data;try{data=await response.json();}catch{throw Error("invalid_response");}
 if(response.status!==409&&["upgrade_unavailable","potion_limit","potion_unavailable","already_full","craft_unavailable","bag_full","insufficient_gold","boss_unavailable","character_recovering","insufficient_energy"].includes(data?.error))throw Error("service_unavailable");
 if(!response.ok)throw Error(typeof data?.error==="string"&&/^[a-z_]{1,64}$/.test(data.error)?data.error:"service_unavailable");
 if(!data||typeof data[key]!=="object"||data[key]===null)throw Error("invalid_response");
 return data[key];
 }
 return Object.freeze({
 boss:(bossId,requestId)=>call("boss/resolve","boss",{bossId,requestId}),
 potion:(id,action,requestId)=>call("potion/change","potion",{id,action,requestId}),
 forge:(itemId,requestId)=>call("forge/upgrade","forge",{itemId,requestId}),
 craft:(templateId,requestId)=>call("craft/create","craft",{templateId,requestId}),
 daily:()=>call("daily/claim","daily"),
 chronicle:(limit=20,cursor=null)=>call("chronicle/list","chronicle",{limit,cursor})
 });
}
