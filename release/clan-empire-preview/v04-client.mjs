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
 if(!response.ok){
  if(response.status===409&&conflicts.has(data?.error))throw Error(data.error);
  throw Error("service_unavailable");
 }
 if(response.status!==200||!validReceipt(key,data?.[key],args))throw Error("invalid_response");
 return data[key];
 }
 return Object.freeze({
 boss:(bossId,requestId)=>call("boss/resolve","boss",{bossId,requestId}),
 potion:(id,action,requestId)=>call("potion/change","potion",{id,action,requestId}),
 forge:(itemId,requestId)=>call("forge/upgrade","forge",{itemId,requestId}),
 craft:(templateId,requestId)=>call("craft/create","craft",{templateId,requestId}),
 daily:requestId=>call("daily/claim","daily",{requestId}),
 chronicle:(limit=20,cursor=null)=>call("chronicle/list","chronicle",{limit,cursor})
 });
}

// Only server business conflicts may release a pending operation. Never forward
// arbitrary response strings as local controller signals.
const conflicts=new Set(["request_conflict","upgrade_unavailable","potion_limit","potion_unavailable",
 "already_full","craft_unavailable","bag_full","insufficient_gold","boss_unavailable",
 "character_recovering","insufficient_energy"]);
const count=n=>Number.isSafeInteger(n)&&n>=0;
const record=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
function validReceipt(key,r,args){
 if(!record(r))return false;
 switch(key){
  case "boss":return r.bossId===args.bossId&&typeof r.victory==="boolean"&&count(r.xp)&&count(r.gold)
   &&count(r.level)&&r.level>=1&&r.level<=100&&Array.isArray(r.rounds)&&r.rounds.length>0;
  case "potion":return r.id===args.id&&r.action===args.action&&count(r.stock)&&r.stock<=10
   &&count(r.wallet?.gold)&&count(r.wallet?.crystals)&&count(r.health)&&count(r.energy);
  case "forge":return r.itemId===args.itemId&&count(r.upgrade)&&r.upgrade>=1&&r.upgrade<=5
   &&count(r.goldPaid)&&r.goldPaid>0&&count(r.goldAfter);
  case "craft":return r.templateId===args.templateId&&r.item?.templateId===args.templateId
   &&typeof r.item.id==="string"&&!!r.item.id&&record(r.materials)&&Object.values(r.materials).every(count);
  case "daily":return typeof r.alreadyClaimed==="boolean"&&typeof r.day==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(r.day)
   &&count(r.step)&&r.step>=1&&r.step<=7&&count(r.gold);
  case "chronicle":return Array.isArray(r.items);
  default:return false;
 }
}
