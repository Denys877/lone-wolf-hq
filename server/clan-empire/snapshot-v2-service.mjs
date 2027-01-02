import {restoreCandidate,shaky} from "./lair/service.mjs";
import {energyRules,energyClock} from "./rules.mjs";
// Unwired v2 draft adapter; no runtime/edge route or hosted database access.
import {createHash} from "node:crypto";
import {buildAtomicSnapshot} from "./snapshot-service.mjs";
import {BOSSES} from "./boss.mjs";
import {hunterView} from "./wilds/view.mjs";
import {cleanLair,lairView} from "./lair/rules.mjs";
import {LAIR_STRIKES_SQL,applyStrikes,defenseView,guardRows,guardsView,strikeRows,threatsOf} from "./lair/strikes.mjs";
import {PRICES} from "./prices.mjs";
import {POTION_IDS,REMEDY_IDS} from "../../release/clan-empire-preview/remedies.mjs";
import {healthClock} from "./health.mjs";
import {SIPS} from "../../release/clan-empire-preview/flame.mjs";
import {combatStats} from "./combat-stats.mjs";
import {armyGear} from "../../release/clan-empire-preview/forge-world.mjs";
import {QUESTS,questStatus} from "./quests.mjs";
import {ACHIEVEMENT_IDS} from "./achievements.mjs";
export const SNAPSHOT_V2_SQL="select clan_empire.read_atomic_snapshot_v2($1::text,$2::text) as snapshot";
export const HUNT_WINS_SQL="select clan_empire.read_hunt_wins_v1($1::text,$2::text) as wins";
export const WILD_STATE_SQL="select clan_empire.read_wild_state_v1($1::text,$2::text) as state";
export const LAIR_STATE_SQL="select clan_empire.read_lair_state_v1($1::text,$2::text) as state";
const materialKeys=["hide","bone","fang","ore","essence"],wildKeys=["meat","claw","trophy"],potionKeys=["health","energy"];
const rewards=[10,15,20,25,30,40,60];
const plain=x=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const date=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
function stock(raw,keys,max){
 if(!plain(raw)||Object.keys(raw).some(k=>!keys.includes(k)))throw Error("invalid_snapshot");
 return Object.fromEntries(keys.map(k=>{
  const n=Object.hasOwn(raw,k)?raw[k]:0;
  if(!Number.isSafeInteger(n)||n<0||n>max)throw Error("invalid_snapshot");
  return [k,n];
 }));
}
function ids(list,allowed){
 if(!Array.isArray(list)||list.length>allowed.length||new Set(list).size!==list.length||list.some(id=>!allowed.includes(id)))throw Error("invalid_snapshot");
 return [...list];
}
function questProjection(raw,now){
 if(!plain(raw)||Object.keys(raw).length!==3)throw Error("invalid_snapshot");
 for(const period of ["daily","weekly"]){
  const c=raw[period];
  if(!plain(c)||Object.keys(c).length!==2||![c.hunts,c.wins].every(n=>Number.isSafeInteger(n)&&n>=0)||c.wins>c.hunts)throw Error("invalid_snapshot");
 }
 if(raw.daily.hunts>raw.weekly.hunts||raw.daily.wins>raw.weekly.wins)throw Error("invalid_snapshot");
 const claimed=ids(raw.claimed,QUESTS.map(q=>q.id));
 return QUESTS.map(q=>{
  const status=questStatus(q.id,raw[q.period],now);
  const isClaimed=claimed.includes(q.id);
  if(isClaimed&&!status.complete)throw Error("invalid_snapshot");
  return {...status,claimed:isClaimed};
 });
}
export function buildAtomicSnapshotV2(raw,{wilds=false,forge=false}={}){
 const base=buildAtomicSnapshot(raw);
 const daily=raw.daily;
 if(!plain(daily)||Object.keys(daily).length!==2||!Object.hasOwn(daily,"lastClaim")||
    !date(daily.utcDay)||daily.utcDay!==new Date(base.character.serverTime).toISOString().slice(0,10))throw Error("invalid_snapshot");
 const claim=daily.lastClaim;
 if(claim!==null&&(!plain(claim)||Object.keys(claim).length!==3||
    !date(claim.day)||claim.day>daily.utcDay||!Number.isInteger(claim.step)||claim.step<1||claim.step>7||
    claim.gold!==rewards[claim.step-1]))throw Error("invalid_snapshot");
 return {...base,version:2,materials:stock(raw.materials,[...materialKeys,...(wilds?wildKeys:[]),...(forge?["shard"]:[])],Number.MAX_SAFE_INTEGER),
  potions:Object.fromEntries(Object.entries(stock(raw.potions,POTION_IDS,10)).filter(([id])=>potionKeys.includes(id))),
  daily:{utcDay:daily.utcDay,lastClaim:claim===null?null:{day:claim.day,step:claim.step,gold:claim.gold}},
  quests:questProjection(raw.questProgress,base.character.serverTime),achievements:ids(raw.achievements,ACHIEVEMENT_IDS)};
}
// Present only when the server can actually settle boss fights.
export function bossTrophies(raw){
 if(!plain(raw))throw Error("invalid_snapshot");
 return Object.fromEntries(Object.keys(BOSSES).map(id=>{
  const n=Object.hasOwn(raw,id)?raw[id]:0;
  if(!Number.isSafeInteger(n)||n<0)throw Error("invalid_snapshot");
  return [id,n];
 }));
}
export function createSnapshotV2Service({isAdmin=()=>false,quiet=new Set(),forgeAvailable=async()=>false,setsAvailable=async()=>false,readAnvil,readSips,reconcileLair,verifySession,query,bossesAvailable=async()=>false,wildsAvailable=async()=>false,lairsAvailable=async()=>false,mapAvailable=async()=>false,strikesAvailable=async()=>false,guardsAvailable=async()=>false,worldBossAvailable=async()=>false,clansAvailable=async()=>false,heroAvailable=async()=>false,fireAvailable=async()=>false,questsAvailable=async()=>false,remediesAvailable=async()=>false}){
 if(typeof verifySession!=="function"||typeof query!=="function")throw Error("invalid_configuration");
 return async function read(proof,reconciled=false){
  if(typeof proof!=="string"||!/^[A-Za-z0-9_-]{43}$/.test(proof))throw Error("invalid_credentials");
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string"||! /^[1-9][0-9]{0,15}$/.test(identity.subject))throw Error("invalid_credentials");
  const hash=createHash("sha256").update(proof).digest("hex");
  const result=await query(SNAPSHOT_V2_SQL,[hash,identity.subject]);
  if(result?.rows?.length!==1||!Object.hasOwn(result.rows[0],"snapshot"))throw Error("invalid_database_response");
  if(result.rows[0].snapshot===null)throw Error("invalid_credentials");
  const wilds=await wildsAvailable(),forge=!!readAnvil&&await forgeAvailable();
  let wildState,lairState;
  let snapshot=buildAtomicSnapshotV2(result.rows[0].snapshot,{wilds,forge});
  if(forge)snapshot={...snapshot,forge:await readAnvil(query,proof,identity.subject,await setsAvailable())};
  if(wilds){
   const state=await query(WILD_STATE_SQL,[hash,identity.subject]);
   if(state?.rows?.length!==1)throw Error("invalid_database_response");
   if(!plain(state.rows[0].state))throw Error("invalid_credentials");
   wildState=state.rows[0].state;
   snapshot={...snapshot,wilds:{...hunterView(state.rows[0].state,snapshot.materials,snapshot.character.serverTime),
    // Prices of another name and look; absent until the database can change them.
    ...(await heroAvailable()?{hero:{name:PRICES.name,form:PRICES.form}}:{}),
    // The fire can tell its memories only once the database keeps them.
    ...(await fireAvailable()?{fire:true}:{}),
    // The camp board pays for its quests only once the database can.
    ...(await questsAvailable()?{quests:true}:{}),
    // How long until full health, for the clock beside the bar.
    mend:healthClock(result.rows[0].snapshot.character,snapshot.character.serverTime,result.rows[0].snapshot.character.rules).fullHealthInMs,
    // Here and not among the potions, so that pages opened before them go on working.
    ...(await remediesAvailable()?{remedies:Object.fromEntries(REMEDY_IDS.map(id=>[id,result.rows[0].snapshot.potions[id]??0]))}:{})}};
  }
  // Counted only for those who hold an energy potion. If it fails, the server still refuses the third.
  if(snapshot.wilds&&readSips&&snapshot.potions.energy>0){
   try{snapshot.wilds.sips=Math.max(0,SIPS-await readSips(proof,snapshot.character.serverTime));}
   catch{console.error("SIPS_UNREAD");}
  }
  // Victories come first: they also decide which commanders may join.
  if(await bossesAvailable()){
   const wins=await query(HUNT_WINS_SQL,[hash,identity.subject]);
   if(wins?.rows?.length!==1)throw Error("invalid_database_response");
   if(wins.rows[0].wins===null)throw Error("invalid_credentials");
   snapshot={...snapshot,bosses:bossTrophies(wins.rows[0].wins)};
  }
  if(await lairsAvailable()){
   const state=await query(LAIR_STATE_SQL,[hash,identity.subject]);
   if(state?.rows?.length!==1)throw Error("invalid_database_response");
   if(!plain(state.rows[0].state))throw Error("invalid_credentials");
   lairState=state.rows[0].state;
   const map=await mapAvailable(),bosses=map&&await worldBossAvailable(),clans=await clansAvailable();let raids=null,guards;
   if(map&&await strikesAvailable()){
    const found=await query(LAIR_STRIKES_SQL,[hash,identity.subject]);
    if(found?.rows?.length!==1)throw Error("invalid_database_response");
    if(found.rows[0].strikes===null)throw Error("invalid_credentials");
    raids=strikeRows(found.rows[0].strikes);
    if(clans&&await guardsAvailable())guards=found.rows[0].strikes;
   }
   // A damaged lair must never keep a player out of the rest of the game.
   try{const at=snapshot.character.serverTime;snapshot={...snapshot,lair:lairView(raids?applyStrikes(cleanLair(state.rows[0].state),raids,at,snapshot.wallet.gold):state.rows[0].state,at,snapshot.character.level,combatStats(snapshot.character.totalXp,armyGear(snapshot.inventory.bonuses),result.rows[0].snapshot.character.rules),snapshot.bosses,{map,bosses,clans,...(raids?{threats:threatsOf(raids,at),defense:s=>defenseView(s,guardRows(guards??[]),at),...(guards?{guards:s=>guardsView(s,guardRows(guards),at)}:{})}:{})})};}
   catch{console.error("LAIR_STATE_INVALID");}
   const army=lairState.army;
   const align=map&&clans&&guards&&!guards.length&&(restoreCandidate(lairState.map,snapshot.character.nickname)||shaky(lairState.map))&&
    !army?.march&&!army?.strike&&!army?.guard&&!army?.boss&&!army?.fort&&!army?.parts?.length;
   if(!reconciled&&reconcileLair&&!quiet.has(proof)&&snapshot.lair?.founded&&
      (align||lairState.dust?.e>0||lairState.welcomeDue===true||snapshot.lair.wall.level>0&&!lairState.wallPaid)){
    try{
     await reconcileLair(proof,lairState.welcomeDue===true,!!align);
     // Read the committed wallet, including a concurrent payment from another device.
     return read(proof,true);
    }catch(error){
     if(error.message==="invalid_credentials")throw error;
     console.error("LAIR_REWARDS_DEFERRED");
    }
   }
  }
  const raw=result.rows[0].snapshot.character;
  const {energy,nextEnergyInMs,fullEnergyInMs}=energyClock(raw,raw.now,energyRules(raw.rules,lairState,wildState));
  return {...snapshot,...(isAdmin(identity.subject)?{admin:true}:{}),character:{...snapshot.character,energy,nextEnergyInMs,fullEnergyInMs}};
 };
}
