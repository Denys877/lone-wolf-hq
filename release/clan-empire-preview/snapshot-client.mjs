import {apiBase} from "./api-base.mjs";
import {validateCharacter} from "./character-client.mjs";
import {parseInventory} from "./inventory-client.mjs";
const keys=(value,expected)=>value&&typeof value==="object"&&!Array.isArray(value)&&Object.keys(value).length===expected.length&&expected.every(k=>Object.hasOwn(value,k));
export function parseSnapshot(data){
 const s=data?.snapshot;
 if(!keys(data,["snapshot"])||!keys(s,["version","character","wallet","inventory"])||s.version!==1)throw Error("invalid_response");
 const character=validateCharacter(s.character);
 if(!keys(s.character,Object.keys(character))||!keys(s.wallet,["gold","crystals"])||
 !["gold","crystals"].every(k=>Number.isSafeInteger(s.wallet[k])&&s.wallet[k]>=0)||
 !keys(s.inventory,["items","bonuses","stats"])||!keys(s.inventory.bonuses,["strength","defense","endurance"])||
 !keys(s.inventory.stats,["health","strength","defense","endurance","mitigationPercent"]))throw Error("invalid_response");
 const inventory=parseInventory(s);
 if(!s.inventory.items.every(i=>keys(i,["id","templateId","equipped","upgrade"]))||
 inventory.items.some(i=>i.upgrade===undefined)||
 inventory.stats.health!==character.maxHealth||
 !["strength","defense","endurance"].every(k=>inventory.stats[k]===character[k]+inventory.bonuses[k])||
 inventory.stats.mitigationPercent!==Math.min(20,Math.floor(inventory.bonuses.endurance/5)))throw Error("invalid_response");
 return Object.freeze({version:1,character,wallet:Object.freeze({...s.wallet}),inventory});
}
export function createSnapshotClient({apiOrigin,getCredentials,fetchImpl=fetch}){
 const base=apiBase(apiOrigin);
 if(typeof getCredentials!=="function")throw Error("invalid_configuration");
 return Object.freeze({async read(){
  const c=await getCredentials();
  if(c?.provider!=="telegram_session"||typeof c.proof!=="string"||!c.proof||c.proof.length>16384)throw Error("authentication_required");
  let response;try{response=await fetchImpl(base+"/v1/snapshot/read",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({proof:c.proof}),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});}catch{throw Error("service_unavailable");}
  if(response.status===401)throw Error("authentication_required");
  if(response.status===429)throw Error("rate_limited");
  if(!response.ok)throw Error("service_unavailable");
  // No fallback to independent reads: a malformed or unavailable snapshot fails closed.
  let data;try{data=await response.json();}catch{throw Error("invalid_response");}
  return parseSnapshot(data);
 }});
}
