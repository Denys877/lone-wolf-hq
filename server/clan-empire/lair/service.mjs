import {restoreHealth} from "../health.mjs";
import {progression,restoreEnergy} from "../rules.mjs";
import {combatStats} from "../combat-stats.mjs";
import {UNITS,UNIT,RAIDS,MIN_SQUAD,MAX_ORDER,total,capacity,headcount,heroBonus,squadPower,raidOffer,finishRaid,addHurt} from "./army.mjs";
import {LEADERS,LEADER,leadership,leaderLevel,leaderBlock,raidXp} from "./leaders.mjs";
import {newHome,reopens,spendDay,remember,worldRows,closedPoints} from "./map.mjs";
import {canLive,isCell,pickHome,pointOf,leftToday,marchOffer} from "../../../release/clan-empire-preview/map-world.mjs";
import {ALL_BUILDINGS,REST_COOLDOWN,REST_PERCENT,newLair,cleanLair,settleLair,nextCost,buildBlock,speedCost} from "./rules.mjs";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const unavailable=()=>{throw Error("lair_unavailable");};
// "found" | "rest" | "build:BUILDING:LEVEL" | "speed:BUILDING:LEVEL" | "train:UNIT:COUNT" |
// "raid:PLACE" | "raid:PLACE:COMMANDER" | "return" | "recruit:COMMANDER" |
// "settle" | "move:CELL" | "march:POINT:SCOUTS.GUARDS.FANGS" | "collect" (world map). The character row stays locked, so
// gold, materials, wood and the building commit together or not at all.
export function createLairService({verifySession,store,random,classicActive=async()=>false}){
 if(typeof verifySession!=="function"||typeof store?.transaction!=="function"||typeof random!=="function")throw Error("invalid_configuration");
 return async function lair({proof,requestId,command}){
  const [action,id,level]=String(command).split(":");
  const build=action==="build",speed=action==="speed";
  const known=command==="found"||command==="rest"||command==="return"||command==="settle"||command==="collect"||
   action==="move"&&isCell(Number(id))&&command==="move:"+Number(id)||
   action==="march"&&!!pointOf(id)&&/^(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){2}$/.test(level??"")&&command===`march:${id}:${level}`||
   (build||speed)&&ALL_BUILDINGS.includes(id)&&(id==="barracks"?/^[1-5]$/:id==="den"?/^([2-9]|10)$/:/^[2-5]$/).test(level??"")&&command===`${action}:${id}:${level}`||
   action==="train"&&UNITS.includes(id)&&/^[1-9]\d{0,2}$/.test(level??"")&&Number(level)<=MAX_ORDER&&command===`train:${id}:${level}`||
   action==="raid"&&Object.hasOwn(RAIDS,id??"")&&(level===undefined?command==="raid:"+id:LEADERS.includes(level)&&command===`raid:${id}:${level}`)||
   action==="recruit"&&LEADERS.includes(id)&&command==="recruit:"+id;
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
   if(["settle","move","march","collect"].includes(action)){
    if(typeof tx.lockWorld!=="function")unavailable();
    const {map}=s;
    if(action==="settle"){
     if(map)return finish(s,{home:map.home});
     const home=pickHome(worldRows(await tx.lockWorld()).map(r=>r.home),random);
     if(home===null)unavailable();
     return finish({...s,map:newHome(home)},{home});
    }
    if(!map)unavailable();
    if(action==="move"){
     const home=Number(id);
     if(map.moved||army.march||home===map.home||!canLive(home)||worldRows(await tx.lockWorld()).some(r=>r.home===home))unavailable();
     return finish({...s,map:{...map,home,moved:true}},{home});
    }
    if(action==="march"){
     const units=Object.fromEntries(level.split(".").map((n,i)=>[UNITS[i],Number(n)])),point=pointOf(id);
     if(army.march||total(units)<MIN_SQUAD||UNITS.some(k=>units[k]>army.units[k]))unavailable();
     // Own finished work counts too: the place rests for everybody.
     if(closedPoints([...worldRows(await tx.lockWorld()),{used:map.used,march:null}],now).has(id))unavailable();
     const {walk,work,energy,chance,loot}=marchOffer(point,map.home,squadPower(units,await lead()),leftToday(map.day,now));
     if(energy){
      const have=restoreEnergy(character.state,now,rules);
      if(have.energy<energy)throw Error("insufficient_energy");
      await tx.saveState({...character.state,...have,energy:have.energy-energy});
     }
     const there=now+walk,leave=there+work,end=leave+walk;
     return finish({...s,map:{...map,day:spendDay(map.day,loot,now)},
      army:{...army,units:Object.fromEntries(UNITS.map(k=>[k,army.units[k]-units[k]])),march:{p:id,units,start:now,there,leave,end,chance,loot}}},{end});
    }
    const m=army.march;
    if(!m||m.end>now)unavailable();
    const {won,wounded,healthy,loot}=finishRaid(m,random()),hurt=total(wounded);
    if(loot.gold)await tx.creditGold("lair:"+requestId,loot.gold);
    for(const [k,n] of Object.entries(loot.materials))await tx.gainMaterial(k,n);
    return finish({...s,wood:s.wood+loot.wood,map:{...map,used:remember(map.used,[m.p,reopens(m)],now)},
     army:{...army,march:null,units:Object.fromEntries(UNITS.map(k=>[k,army.units[k]+healthy[k]])),
      hurt:hurt?addHurt(army.hurt,{units:wounded,until:now+leadership().heal}):army.hurt}},{won,wounded:hurt,loot});
   }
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
    if(level!==undefined&&!Object.hasOwn(army.leaders,level))unavailable();
    const units=army.units,{ms,chance,loot}=raidOffer(id,units,await lead(),leadership(level,army.leaders[level])),end=now+ms;
    return finish({...s,army:{...army,units:Object.fromEntries(UNITS.map(k=>[k,0])),raid:{id,units,start:now,end,chance,loot,...(level?{lead:level}:{})}}},{end});
   }
   if(action==="recruit"){
    const c=LEADER[id],beaten=!c.boss||await tx.hasBeaten(c.boss);
    if(leaderBlock(id,{leaders:army.leaders,barracks,beaten}))unavailable();
    const wood=await pay(c);
    return finish({...s,wood,army:{...army,leaders:{...army.leaders,[id]:0}}},{hired:true});
   }
   if(action==="return"){
    if(!army.raid||army.raid.end>now)unavailable();
    const {id:place,lead:guide}=army.raid,xp=army.leaders[guide],led=leadership(guide,xp);
    const {won,wounded,healthy,loot}=finishRaid(army.raid,random(),led.fewerHurt),hurt=total(wounded);
    const grown=guide?xp+raidXp(RAIDS[place].ms,won):0;
    if(loot.gold)await tx.creditGold("lair:"+requestId,loot.gold);
    for(const [k,n] of Object.entries(loot.materials))await tx.gainMaterial(k,n);
    const units=Object.fromEntries(UNITS.map(k=>[k,army.units[k]+healthy[k]]));
    // Loot is never lost to a full storehouse; the saws just wait.
    return finish({...s,wood:s.wood+loot.wood,army:{...army,units,raid:null,leaders:guide?{...army.leaders,[guide]:grown}:army.leaders,
     hurt:hurt?addHurt(army.hurt,{units:wounded,until:now+led.heal}):army.hurt}},
     {won,wounded:hurt,loot,...(guide?{lead:guide,xp:grown-xp,level:leaderLevel(grown),promoted:leaderLevel(grown)>leaderLevel(xp)}:{})});
   }
   if(speed){
    // Names the construction, so a late press can never pay for the next one.
    if(s.build?.id!==id||s.build.to!==Number(level))unavailable();
    const crystals=speedCost(s.build,now);
    await tx.debitCrystals("lair:"+requestId,crystals);
    return finish(settleLair({...s,build:{...s.build,end:now}},now),{end:now,crystals});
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
