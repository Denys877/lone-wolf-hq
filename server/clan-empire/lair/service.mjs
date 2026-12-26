import {restoreHealth} from "../health.mjs";
import {progression,restoreEnergy} from "../rules.mjs";
import {BUILDINGS,REST_COOLDOWN,REST_PERCENT,newLair,cleanLair,settleLair,nextCost,buildBlock} from "./rules.mjs";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const unavailable=()=>{throw Error("lair_unavailable");};
// "found" | "rest" | "build:BUILDING:LEVEL". The character row stays locked, so
// gold, materials, wood and the building commit together or not at all.
export function createLairService({verifySession,store,classicActive=async()=>false}){
 if(typeof verifySession!=="function"||typeof store?.transaction!=="function")throw Error("invalid_configuration");
 return async function lair({proof,requestId,command}){
  const [action,id,level,...tail]=String(command).split(":");
  const build=action==="build";
  if(!uuid.test(requestId??"")||tail.length||(build?!BUILDINGS.includes(id)||!/^[2-5]$/.test(level??""):!["found","rest"].includes(command)))throw Error("invalid_request");
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string")throw Error("invalid_credentials");
  return store.transaction(identity,async tx=>{
   const character=await tx.lockCharacter();
   if(!character)throw Error("character_not_found");
   const saved=cleanLair(await tx.readLair()),now=await tx.serverTime();
   if(saved?.last?.id===requestId){
    if(saved.last.result.command!==command)throw Error("request_conflict");
    return saved.last.result;
   }
   const finish=async(state,extra)=>{
    const result={command,...extra};
    await tx.saveLair({...state,last:{id:requestId,result}});
    return result;
   };
   if(action==="found"){
    // Another device may have founded it: keep that lair untouched.
    if(saved)return {command,founded:true};
    return finish(newLair(now),{founded:true});
   }
   if(!saved)unavailable();
   const s=settleLair(saved,now),{rules}=character,hero=progression(character.state.totalXp,rules);
   if(build){
    // The level in the request makes a stale or doubled press harmless.
    const to=Number(level),cost=nextCost(s,id);
    if(to!==s.levels[id]+1||buildBlock(s,id,hero.level))unavailable();
    const stock=await tx.readStock();
    if(s.wood<cost.wood||Object.entries(cost.materials).some(([k,n])=>(stock[k]??0)<n))throw Error("insufficient_materials");
    await tx.debitGold("lair:"+requestId,cost.gold);
    for(const [k,n] of Object.entries(cost.materials))await tx.spendMaterial(k,n);
    const end=now+cost.ms;
    return finish({...s,wood:s.wood-cost.wood,build:{id,to,start:now,end}},{end});
   }
   if(s.restAt>now||(await tx.readWild())?.run||await classicActive(identity.subject,now,tx))unavailable();
   const max=hero.stats.health,restored=restoreHealth(character.state,now,rules);
   if(restored.health>=max)throw Error("already_full");
   const healed=Math.min(max-restored.health,Math.ceil(max*REST_PERCENT[s.levels.den-1]/100));
   await tx.saveState({...character.state,...restoreEnergy(character.state,now,rules),...restored,health:restored.health+healed});
   return finish({...s,restAt:now+REST_COOLDOWN},{healed});
  });
 };
}
