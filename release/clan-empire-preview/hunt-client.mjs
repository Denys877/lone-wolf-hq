import {apiBase} from "./api-base.mjs";
import {isMoonGift} from "./moon.mjs";
import {createWildClient,isWildCommand} from "./wild-client.mjs";
const enemies=new Set(["forest_beast","wild_wolf","dark_hunter","pack_leader","ancient_predator",
 "forest_guardian","blood_fang","cursed_werewolf","ancient_alpha","dark_lord"]);
const materialIds=["hide","bone","fang","ore","essence"];
const moves=["strike","guard","power","escape","scout","snare","ridge","fog","cache"];
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const int=n=>Number.isSafeInteger(n)&&n>=0;
export function validateHunt(result,enemyId){
 if(result?.scouting===true&&result.enemyId===enemyId&&enemies.has(enemyId)&&["snare","ridge","fog","cache","quiet"].includes(result.scene)){
  return Object.freeze({scouting:true,scene:result.scene,enemyId,rounds:Object.freeze([])});
 }
 if(!result||result.enemyId!==enemyId||!enemies.has(enemyId)||typeof result.victory!=="boolean"||!int(result.xp)||!int(result.level)||result.level<1||result.level>100||!Array.isArray(result.rounds)||result.rounds.length<1||result.rounds.length>100)throw Error("invalid_response");
 const rounds=result.rounds.map((r,i)=>{
 if(!r||r.turn!==i+1||!["dealt","received","health","enemyHealth"].every(k=>int(r[k])))throw Error("invalid_response");
 return Object.freeze({turn:r.turn,...(moves.includes(r.move)?{move:r.move,intent:r.intent==="rush"?"rush":r.intent==="open"?"open":"strike"}:{}),dealt:r.dealt,received:r.received,health:r.health,enemyHealth:r.enemyHealth});
 });
 if(result.victory!==(rounds.at(-1).enemyHealth===0)||!result.victory&&result.xp!==0)throw Error("invalid_response");
 const extra={};
 if(result.fight!==undefined){
  if(typeof result.fight!=="string"||!uuid.test(result.fight)||rounds.length>12||
     (result.ongoing&&(!["rush","strike","open"].includes(result.intent)||result.victory||!rounds.at(-1).health||rounds.length>=12)))throw Error("invalid_response");
  Object.assign(extra,{fight:result.fight,ongoing:result.ongoing===true,escaped:result.escaped===true,intent:result.intent});
  if(result.enemyMax!==undefined){
   if(!int(result.enemyMax)||rounds.some(r=>r.enemyHealth>result.enemyMax))throw Error("invalid_response");
   Object.assign(extra,{enemyMax:result.enemyMax,enraged:result.enraged===true});
  }
 }
 if(Object.hasOwn(result,"reward")){
 if(!result.reward||!int(result.reward.gold)||!int(result.reward.crystals))throw Error("invalid_response");
 extra.reward=Object.freeze({gold:result.reward.gold,crystals:result.reward.crystals});
 }
 if(result.materials!==undefined){
  const m=result.materials;
  if(!m||typeof m!=="object"||Array.isArray(m)||Object.entries(m).some(([id,n])=>!materialIds.includes(id)||!int(n)))throw Error("invalid_response");
  extra.materials=Object.freeze({...m});
 }
 if(result.moon!==undefined){if(!isMoonGift(result.moon))throw Error("invalid_response");extra.moon=Object.freeze({...result.moon});}
 if(Object.hasOwn(result,"lootItemId")){
 if(result.lootItemId!==null&&(typeof result.lootItemId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(result.lootItemId)))throw Error("invalid_response");
 extra.lootItemId=result.lootItemId;
 }
 return Object.freeze({enemyId,victory:result.victory,xp:result.xp,level:result.level,rounds:Object.freeze(rounds),...extra});
}
export function createHuntClient({apiOrigin,getCredentials,fetchImpl=fetch}){
 const base=apiBase(apiOrigin);
 if(typeof getCredentials!=="function"||typeof fetchImpl!=="function")throw Error("invalid_configuration");
 const wild=createWildClient({apiOrigin,getCredentials,fetchImpl});
 return Object.freeze({async hunt(command,requestId){
 if(isWildCommand(command))return wild.act(command,requestId);
 // A single short string fits the existing durable, one-argument hunt journal.
 const [enemyId,index="0",count="1",fight,...tail]=String(command).split(":");
 const move=moves[Number(index)],turn=Number(count);
 if(!move||!Number.isInteger(turn)||turn<1||turn>12||tail.length||(turn===1?fight!==undefined:!uuid.test(fight)))throw Error("invalid_request");
 if(!enemies.has(enemyId)||typeof requestId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(requestId))throw Error("invalid_request");
 const c=await getCredentials();
 if(c?.provider!=="telegram_session"||typeof c.proof!=="string"||!c.proof||c.proof.length>16384)throw Error("authentication_required");
 let r;try{r=await fetchImpl(base+"/v1/hunt/resolve",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({proof:c.proof,enemyId,requestId,move,turn,fight}),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});}catch{throw Error("service_unavailable");}
 if(r.status===401)throw Error("authentication_required");
 if(r.status===429)throw Error("rate_limited");
 if(r.status===409){
 let error;try{error=(await r.json())?.error;}catch{throw Error("service_unavailable");}
 // Only explicit pre-commit rejections may discard a pending request.
 if(["enemy_unavailable","character_recovering","insufficient_energy","character_not_found"].includes(error))throw Error("hunt_unavailable");
 throw Error("service_unavailable");
 }
 if(!r.ok)throw Error("service_unavailable");
 let d;try{d=await r.json();}catch{throw Error("invalid_response");}
 return validateHunt(d?.hunt,d?.hunt?.fight?d.hunt.enemyId:enemyId);
 }});
}
