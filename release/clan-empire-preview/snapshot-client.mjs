import {apiBase} from "./api-base.mjs";
import {validateCharacter} from "./character-client.mjs";
import {parseInventory} from "./inventory-client.mjs";
import {validateHunter} from "./wild-client.mjs";
import {isAnvil} from "./forge-world.mjs";
import {validateLair} from "./lair-view.mjs";
import {validateQuests} from "./quest-client.mjs";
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
const wildMaterials=["meat","claw","trophy"],materials=["hide","bone","fang","ore","essence"],potions=["health","energy"];
const achievementIds=["first_win","ten_wins","level_10","first_equipment","hundred_wins","level_25","level_50","level_100"];
const bossIds=["forest_guardian","blood_fang","cursed_werewolf","ancient_alpha","dark_lord"];
const rewardSteps=[10,15,20,25,30,40,60];
const questRules={daily_hunts:[3,15,0,30],daily_wins:[2,20,0,40],weekly_hunts:[20,100,1,150],weekly_wins:[15,150,2,200]};
const dayMs=86400000;
function validDay(s){return typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;}
function stock(v,ids,max){
 if(!keys(v,ids)||ids.some(id=>!Number.isSafeInteger(v[id])||v[id]<0||v[id]>max))throw Error("invalid_response");
 return Object.freeze({...v});
}
export function parseSnapshotV2(data){
 const s=data?.snapshot,hasBosses=!!s&&Object.hasOwn(s,"bosses"),hasWilds=!!s&&Object.hasOwn(s,"wilds"),hasLair=!!s&&Object.hasOwn(s,"lair"),hasForge=!!s&&Object.hasOwn(s,"forge");
 if(!keys(data,["snapshot"])||!keys(s,[...(hasBosses?["bosses"]:[]),...(hasWilds?["wilds"]:[]),...(hasLair?["lair"]:[]),...(hasForge?["forge"]:[]),...(s?.admin===true?["admin"]:[]),"version","character","wallet","inventory","materials","potions","daily","quests","achievements"])||s.version!==2)throw Error("invalid_response");
 const base=parseSnapshot({snapshot:{version:1,character:s.character,wallet:s.wallet,inventory:s.inventory}});
 if(hasForge&&(!isAnvil(s.forge)||s.forge.item&&!base.inventory.items.some(i=>i.id===s.forge.item)))throw Error("invalid_response");
 const daily=s.daily,now=base.character.serverTime;
 if(!keys(daily,["utcDay","lastClaim"])||!validDay(daily.utcDay)||daily.utcDay!==new Date(now).toISOString().slice(0,10))throw Error("invalid_response");
 const c=daily.lastClaim;
 if(c!==null&&(!keys(c,["day","step","gold"])||!validDay(c.day)||c.day>daily.utcDay||!Number.isInteger(c.step)||c.step<1||c.step>7||c.gold!==rewardSteps[c.step-1]))throw Error("invalid_response");
 if(!Array.isArray(s.achievements)||s.achievements.length>achievementIds.length||new Set(s.achievements).size!==s.achievements.length||s.achievements.some(id=>!achievementIds.includes(id)))throw Error("invalid_response");
 if(!Array.isArray(s.quests)||s.quests.some(q=>!q||typeof q!=="object"||Array.isArray(q)))throw Error("invalid_response");
 const quests=validateQuests(s.quests);
 const today=Math.floor(now/dayMs),week=today-((today+3)%7);
 for(const q of quests){
  const [target,gold,crystals,xp]=questRules[q.id],raw=s.quests.find(x=>x.id===q.id);
  const day=q.id.startsWith("daily_"),start=(day?today:week)*dayMs,end=start+(day?1:7)*dayMs;
  if(!keys(raw,["id","startMs","endMs","progress","target","complete","reward","eventKey","claimed"])||
     !keys(raw.reward,["gold","crystals","xp"])||q.startMs!==start||q.endMs!==end||q.target!==target||
     q.reward.gold!==gold||q.reward.crystals!==crystals||q.reward.xp!==xp||raw.eventKey!=="quest:"+q.id+":"+start||q.claimed&&!q.complete)throw Error("invalid_response");
 }
 return Object.freeze({...base,version:2,...(s.admin?{admin:true}:{}),materials:stock(s.materials,[...materials,...(hasWilds?wildMaterials:[]),...(hasForge?["shard"]:[])],Number.MAX_SAFE_INTEGER),
  potions:stock(s.potions,potions,10),daily:Object.freeze({utcDay:daily.utcDay,lastClaim:c===null?null:Object.freeze({...c})}),
  quests:Object.freeze(quests.map(q=>Object.freeze({...q,reward:Object.freeze(q.reward)}))),achievements:Object.freeze([...s.achievements]),
  ...(hasWilds?{wilds:validateHunter(s.wilds)}:{}),
  ...(hasForge?{forge:Object.freeze({...s.forge})}:{}),
  ...(hasLair?{lair:validateLair(s.lair)}:{}),
  ...(hasBosses?{bosses:stock(s.bosses,bossIds,Number.MAX_SAFE_INTEGER)}:{})});
}
export function createSnapshotClient({apiOrigin,getCredentials,fetchImpl=fetch,version=1}){
 const base=apiBase(apiOrigin);
 if(typeof getCredentials!=="function"||![1,2].includes(version))throw Error("invalid_configuration");
 return Object.freeze({async read(){
  const c=await getCredentials();
  if(c?.provider!=="telegram_session"||typeof c.proof!=="string"||!c.proof||c.proof.length>16384)throw Error("authentication_required");
  let response;try{response=await fetchImpl(base+(version===2?"/v1/snapshot/read-v2":"/v1/snapshot/read"),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({proof:c.proof}),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});}catch{throw Error("service_unavailable");}
  if(response.status===401)throw Error("authentication_required");
  if(response.status===429)throw Error("rate_limited");
  if(!response.ok)throw Error("service_unavailable");
  // No fallback to independent reads: a malformed or unavailable snapshot fails closed.
  let data;try{data=await response.json();}catch{throw Error("invalid_response");}
  return version===2?parseSnapshotV2(data):parseSnapshot(data);
 }});
}
