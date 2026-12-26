import {restoreHealth} from "../health.mjs";
import {progression,restoreEnergy} from "../rules.mjs";
import {combatStats} from "../combat-stats.mjs";
import {UNITS,UNIT,RAIDS,MIN_SQUAD,HEAL,MAX_ORDER,total,capacity,headcount,heroBonus,raidOffer,finishRaid} from "./army.mjs";
import {ALL_BUILDINGS,REST_COOLDOWN,REST_PERCENT,newLair,cleanLair,settleLair,nextCost,buildBlock} from "./rules.mjs";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const unavailable=()=>{throw Error("lair_unavailable");};
// "found" | "rest" | "build:BUILDING:LEVEL" | "train:UNIT:COUNT" | "raid:PLACE" | "return". The character row stays locked, so
// gold, materials, wood and the building commit together or not at all.
export function createLairService({verifySession,store,random,classicActive=async()=>false}){
 if(typeof verifySession!=="function"||typeof store?.transaction!=="function"||typeof random!=="function")throw Error("invalid_configuration");
 return async function lair({proof,requestId,command}){
  const [action,id,level]=String(command).split(":");
  const build=action==="build";
  const known=command==="found"||command==="rest"||command==="return"||
   build&&ALL_BUILDINGS.includes(id)&&(id==="barracks"?/^[1-5]$/:/^[2-5]$/).test(level??"")&&command===`build:${id}:${level}`||
   action==="train"&&UNITS.includes(id)&&/^[1-9]\d{0,2}$/.test(level??"")&&Number(level)<=MAX_ORDER&&command===`train:${id}:${level}`||
   action==="raid"&&Object.hasOwn(RAIDS,id??"")&&command==="raid:"+id;
  if(!uuid.test(requestId??"")||!known)throw Error("invalid_request");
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
   // Everything is checked before the first payment.
   const pay=async({gold,wood,materials})=>{
    const stock=await tx.readStock();
    if(s.wood<wood||Object.entries(materials).some(([k,n])=>(stock[k]??0)<n))throw Error("insufficient_materials");
    await tx.debitGold("lair:"+requestId,gold);
    for(const [k,n] of Object.entries(materials))await tx.spendMaterial(k,n);
    return s.wood-wood;
   };
   const {army}=s,barracks=s.levels.barracks;
   const lead=async()=>heroBonus(combatStats(character.state.totalXp,await tx.readEquipmentBonuses(),rules));
   if(action==="train"){
    const n=Number(level),unit=UNIT[id];
    if(army.train||barracks<unit.opens||headcount(army)+n>capacity(barracks,await lead()))unavailable();
    const wood=await pay({gold:unit.gold*n,wood:unit.wood*n,materials:Object.fromEntries(Object.entries(unit.materials).map(([k,v])=>[k,v*n]))});
    const end=now+unit.ms*n;
    return finish({...s,wood,army:{...army,train:{unit:id,n,start:now,end}}},{end});
   }
   if(action==="raid"){
    if(army.raid||total(army.units)<MIN_SQUAD)unavailable();
    // The offer is fixed at departure: later gear changes cannot move it.
    const end=now+RAIDS[id].ms,units=army.units;
    return finish({...s,army:{...army,units:Object.fromEntries(UNITS.map(k=>[k,0])),raid:{id,units,start:now,end,...raidOffer(id,units,await lead())}}},{end});
   }
   if(action==="return"){
    if(!army.raid||army.raid.end>now)unavailable();
    const {won,wounded,healthy,loot}=finishRaid(army.raid,random()),hurt=total(wounded);
    if(loot.gold)await tx.creditGold("lair:"+requestId,loot.gold);
    for(const [k,n] of Object.entries(loot.materials))await tx.gainMaterial(k,n);
    const units=Object.fromEntries(UNITS.map(k=>[k,army.units[k]+healthy[k]]));
    // Loot is never lost to a full storehouse; the saws just wait.
    return finish({...s,wood:s.wood+loot.wood,army:{...army,units,raid:null,hurt:hurt?[...army.hurt,{units:wounded,until:now+HEAL}]:army.hurt}},{won,wounded:hurt,loot});
   }
   if(build){
    // The level in the request makes a stale or doubled press harmless.
    const to=Number(level),cost=nextCost(s,id);
    if(to!==s.levels[id]+1||buildBlock(s,id,hero.level))unavailable();
    const wood=await pay(cost);
    const end=now+cost.ms;
    return finish({...s,wood,build:{id,to,start:now,end}},{end});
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
