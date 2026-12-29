import {apiBase} from "./api-base.mjs";
import {isForm,isFreeForm,stage} from "./appearance.mjs";
// Browser transport: credentials are supplied just in time by a trusted auth adapter.
// Never persist proofs, use URL parameters, or accept an API origin from user input.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const int=(n,min=0)=>Number.isSafeInteger(n)&&n>=min;
export function validateCharacter(p){
 if(!p||typeof p!=="object"||!uuid.test(p.gameId??"")||typeof p.nickname!=="string"||!p.nickname||[...p.nickname].length>32||
 !int(p.level,1)||!isForm(p.form)||p.appearanceStage!==stage(p.level)||!int(p.totalXp)||!int(p.xpIntoLevel)||p.xpIntoLevel>p.totalXp||
 !(p.xpToNext===null||int(p.xpToNext,1)&&Number.isSafeInteger(p.xpIntoLevel+p.xpToNext))||
 !int(p.health)||!int(p.maxHealth,1)||p.health>p.maxHealth||!int(p.energy)||!int(p.maxEnergy,1)||p.energy>p.maxEnergy||
 !int(p.strength,1)||!int(p.defense,1)||!int(p.endurance,1)||!int(p.serverTime)||
 (p.fullEnergyInMs!==undefined&&!int(p.fullEnergyInMs))||
 !(p.energy===p.maxEnergy?p.nextEnergyInMs===null:int(p.nextEnergyInMs,1)))throw Error("invalid_response");
 return Object.freeze(Object.fromEntries(["gameId","nickname","form","appearanceStage","level","totalXp","xpIntoLevel","xpToNext","health","maxHealth","energy","maxEnergy","strength","defense","endurance","serverTime","nextEnergyInMs",...(p.fullEnergyInMs===undefined?[]:["fullEnergyInMs"])].map(k=>[k,p[k]])));
}
export function createCharacterClient({apiOrigin,getCredentials,fetchImpl=fetch}){
 const base=apiBase(apiOrigin);
 if(typeof getCredentials!=="function"||typeof fetchImpl!=="function")throw Error("invalid_configuration");
 async function request(action,nickname,form){
  const c=await getCredentials();
  if(!c||!["telegram","telegram_session","web"].includes(c.provider)||typeof c.proof!=="string"||!c.proof||c.proof.length>16384)throw Error("authentication_required");
  const body={provider:c.provider,proof:c.proof};
  if(action==="register"){
   if(typeof nickname!=="string"||[...nickname.trim()].length<2||[...nickname.trim()].length>32||/[\u0000-\u001f\u007f-\u009f]/.test(nickname))throw Error("invalid_nickname");
   if(!isFreeForm(form))throw Error("invalid_form");
   body.nickname=nickname.trim();body.form=form;
  }
  let r;
  try{r=await fetchImpl(base+"/v1/character/"+action,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});}
  catch{throw Error("service_unavailable");}
  if(r.status===401)throw Error("authentication_required");
  if(r.status===429)throw Error("rate_limited");
  if(r.status===400)throw Error("invalid_request");
  if(!r.ok)throw Error("service_unavailable");
  let data;try{data=await r.json();}catch{throw Error("invalid_response");}
  if(action==="read"&&data?.character===null)return null;
  return validateCharacter(data?.character);
 }
 return Object.freeze({read:()=>request("read"),register:(nickname,form)=>request("register",nickname,form)});
}
