import {apiBase} from "./api-base.mjs";
const ids=new Set(["daily_hunts","daily_wins","weekly_hunts","weekly_wins"]);
const int=n=>Number.isSafeInteger(n)&&n>=0;
function reward(r){if(!r||!["gold","crystals","xp"].every(k=>int(r[k])))throw Error("invalid_response");return {gold:r.gold,crystals:r.crystals,xp:r.xp};}
export function validateQuests(rows){
 if(!Array.isArray(rows)||rows.length!==4||new Set(rows.map(q=>q?.id)).size!==4)throw Error("invalid_response");
 return rows.map(q=>{
 if(!ids.has(q.id)||!int(q.progress)||!int(q.target)||q.target===0||q.progress>q.target||!int(q.startMs)||!int(q.endMs)||q.endMs<=q.startMs||typeof q.claimed!=="boolean"||q.complete!==(q.progress===q.target))throw Error("invalid_response");
 return {id:q.id,progress:q.progress,target:q.target,startMs:q.startMs,endMs:q.endMs,complete:q.complete,claimed:q.claimed,reward:reward(q.reward)};
 });
}
export function createQuestClient({apiOrigin,getCredentials,fetchImpl=fetch}){
 const base=apiBase(apiOrigin);
 if(typeof getCredentials!=="function"||typeof fetchImpl!=="function")throw Error("invalid_configuration");
 async function request(action,id){
 const c=await getCredentials();
 if(c?.provider!=="telegram_session"||typeof c.proof!=="string"||!c.proof||c.proof.length>16384)throw Error("authentication_required");
 const body={proof:c.proof};
 if(action==="claim"){if(!ids.has(id))throw Error("unknown_quest");body.questId=id;}
 let r;try{r=await fetchImpl(base+"/v1/quests/"+action,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});}catch{throw Error("service_unavailable");}
 if(r.status===401)throw Error("authentication_required");
 if(r.status===429)throw Error("rate_limited");
 if(r.status===409)throw Error("quest_unavailable");
 if(!r.ok)throw Error("service_unavailable");
 let d;try{d=await r.json();}catch{throw Error("invalid_response");}
 if(action==="list")return validateQuests(d?.quests);
 if(typeof d?.claim?.alreadyClaimed!=="boolean")throw Error("invalid_response");
 return {alreadyClaimed:d.claim.alreadyClaimed,reward:reward(d.claim.reward)};
 }
 return Object.freeze({list:()=>request("list"),claim:id=>request("claim",id)});
}
