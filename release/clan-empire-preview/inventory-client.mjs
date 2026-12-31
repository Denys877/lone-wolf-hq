import {apiBase} from "./api-base.mjs";
const slots=["helmet","armor","weapon","gloves","shield","boots","amulet","ring","artifact"];
const rarities=["common","uncommon","rare","epic","legendary"];
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function parseInventory(data){
 const v=data?.inventory;
 if(!Array.isArray(v?.items)||v.items.length>29||!["strength","defense","endurance"].every(k=>Number.isSafeInteger(v.bonuses?.[k])&&v.bonuses[k]>=0))throw Error("invalid_response");
 const ids=new Set(),equipped=new Set();let bag=0;
 const items=v.items.map(i=>{
 if(!i||typeof i.id!=="string"||!uuid.test(i.id)||ids.has(i.id)||typeof i.equipped!=="boolean"||typeof i.templateId!=="string")throw Error("invalid_response");
 const [slot,rarity,...rest]=i.templateId.split("_");
 if(rest.length||!slots.includes(slot)||!rarities.includes(rarity))throw Error("invalid_response");
 ids.add(i.id);
 if(i.equipped){if(equipped.has(slot))throw Error("invalid_response");equipped.add(slot);}else if(++bag>20)throw Error("invalid_response");
 const upgrade=i.upgrade;
 if(upgrade!==undefined&&(!Number.isSafeInteger(upgrade)||upgrade<0||upgrade>15))throw Error("invalid_response");
 return Object.freeze({id:i.id,templateId:i.templateId,equipped:i.equipped,slot,rarity,...(upgrade===undefined?{}:{upgrade})});
 });
 let stats;
 if(v.stats!==undefined){
 const keys=["health","strength","defense","endurance","mitigationPercent"];
 if(keys.some(k=>!Number.isSafeInteger(v.stats?.[k])||v.stats[k]<0)||v.stats.mitigationPercent>20)throw Error("invalid_response");
 stats=Object.freeze(Object.fromEntries(keys.map(k=>[k,v.stats[k]])));
 }
 return Object.freeze({...(stats?{stats}:{}),items:Object.freeze(items),bonuses:Object.freeze({strength:v.bonuses.strength,defense:v.bonuses.defense,endurance:v.bonuses.endurance})});
}
export function createInventoryClient({apiOrigin,getCredentials,fetchImpl=fetch}){
 const base=apiBase(apiOrigin);
 if(typeof getCredentials!=="function"||typeof fetchImpl!=="function")throw Error("invalid_configuration");
 async function request(path,body){
 const c=await getCredentials();
 if(c?.provider!=="telegram_session"||typeof c.proof!=="string"||!c.proof||c.proof.length>16384)throw Error("authentication_required");
 let r;try{r=await fetchImpl(base+"/v1/inventory/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({proof:c.proof,...body}),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});}catch{throw Error("service_unavailable");}
 if(r.status===401)throw Error("authentication_required");
 if(r.status===429)throw Error("rate_limited");
 if(r.status===409)throw Error("equipment_conflict");
 if(!r.ok)throw Error("service_unavailable");
 let d;try{d=await r.json();}catch{throw Error("invalid_response");}
 return parseInventory(d);
 }
 return Object.freeze({list:()=>request("list",{}),change(itemId,action){if(typeof itemId!=="string"||!uuid.test(itemId)||!["equip","unequip","sell"].includes(action))throw Error("invalid_request");return request("change",{itemId,action});}});
}
