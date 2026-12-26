import {ENEMIES} from "./hunt.mjs";
import {BOSSES,BOSS_BATTLE,BOSS_ENERGY} from "./boss.mjs";
import {combatStats} from "./combat-stats.mjs";
import {restoreHealth} from "./health.mjs";
import {progression,spendEnergy,grantExperience} from "./rules.mjs";

const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const unavailable=()=>{throw Error("enemy_unavailable");};
const intents=["strike","rush","open"];
// Classic enemies grow with the hunter. "blows" is how many average hits they
// take, "bite" the share of base health one plain attack costs.
// Newcomers meet the original animal; the growth is complete at level six.
export const HUNT_SCALE=Object.freeze({
 forest_beast:{blows:5.5,bite:.185},wild_wolf:{blows:5.6,bite:.19},dark_hunter:{blows:5.8,bite:.19},
 pack_leader:{blows:6,bite:.2},ancient_predator:{blows:6.3,bite:.205}
});
export const huntRamp=level=>Math.min(1,Math.max(0,(level-1)/5));
// A longer fight pays up to half as much again.
export const huntValue=(amount,level)=>Math.round(amount*(1+.5*huntRamp(level)));
export function scaleEnemy(enemy,base,stats){
 const {blows,bite}=HUNT_SCALE[enemy.id],ramp=huntRamp(base.level),mix=(a,b)=>a+(b-a)*ramp;
 // Most of the gear counts: equipment helps, but cannot make a hunt automatic.
 const average=Math.max(1,base.stats.strength*.2+stats.strength*.8-enemy.defense),wound=base.stats.health*bite;
 return {health:Math.round(mix(enemy.health,average*blows)),
  hit:Math.max(2,Math.round(mix(enemy.strength+12+enemy.minLevel-stats.defense,Math.max(wound*.6,wound-(stats.defense-base.stats.defense)*.25))))};
}
function findEnemy(id,allowBosses){
 if(Object.hasOwn(ENEMIES,id))return ENEMIES[id];
 if(!allowBosses||!Object.hasOwn(BOSSES,id))return null;
 return {...BOSSES[id],boss:true,health:BOSSES[id].health*BOSS_BATTLE.health};
}
// One encounter per tester. Access is serialized by the character row lock.
// Only terminal receipts affect quests, inventory or the wallet. When the store
// provides readBattle/saveBattle, the fight commits with its transaction and
// survives a server restart; otherwise it lives in this process only.
export function createEncounters(random){
 const active=new Map(),trails=new Map();
 const scenes=["snare","ridge","fog","cache","quiet"];
 const advance=async function advance({subject,tx,character,enemyId,requestId,move="strike",fight,turn=1,bonuses,readBonuses,allowBosses=false}){
  const enemy=typeof enemyId==="string"?findEnemy(enemyId,allowBosses):null;
  if(!enemy||!uuid.test(requestId)||!["strike","guard","power","escape","scout","snare","ridge","fog","cache"].includes(move)||
     !Number.isInteger(turn)||turn<1||turn>12||(turn===1?fight!==undefined||move==="escape":typeof fight!=="string"||!uuid.test(fight)))unavailable();
  const special=scenes.includes(move);
  if(turn!==1&&(special||move==="scout"))unavailable();
  const id=fight??requestId;
  const receipt=await tx.readReceipt(id);
  if(receipt){
   if(receipt.enemyId!==enemyId)unavailable();
   return {id,receipt};
  }
  const now=await tx.serverTime();
  const durable=typeof tx.readBattle==="function";
  const saved=durable?await tx.readBattle():null;
  // Always stores both parts, so a rolled back move leaves neither behind.
  const keep=async(nextBattle,nextTrail)=>{
   if(durable)return tx.saveBattle(nextBattle||nextTrail?{battle:nextBattle??null,trail:nextTrail??null}:null);
   if(nextBattle)active.set(subject,nextBattle);else active.delete(subject);
   if(nextTrail)trails.set(subject,nextTrail);else trails.delete(subject);
  };
  let battle=durable?saved?.battle??null:active.get(subject);
  if(battle&&(now>=battle.expires||battle.id!==id&&await tx.readReceipt(battle.id))){
   if(!durable)active.delete(subject);battle=null;
  }
  if(battle){
   if(turn===1)return {pending:battle.result};
   if(battle.id!==id||battle.result.enemyId!==enemyId)unavailable();
   // A stale tab may read the current round but cannot play it twice.
   if(turn<=battle.result.rounds.length)return {pending:battle.result};
   if(turn!==battle.result.rounds.length+1)unavailable();
  }else if(turn!==1)unavailable();
  const {state,rules}=character;
  const base=progression(state.totalXp,rules);
  if(base.level<enemy.minLevel)unavailable();
  const restored=restoreHealth(state,now,rules);
  if(!restored.health)throw Error("character_recovering");
  const energy=spendEnergy(state,"hunt",now,enemy.boss?{...rules,costs:{...rules.costs,hunt:BOSS_ENERGY}}:rules);
  // Scouting is free. Keep the same draw across retries, target changes and
  // returns to the trail until the first move is accepted or the trail expires.
  let trail=durable?saved?.trail??null:trails.get(subject);
  if(trail&&(now>=trail.expires||trail.terminal&&await tx.readReceipt(trail.terminal))){if(!durable)trails.delete(subject);trail=null;}
  if(move==="scout"){
   if(!trail){
    trail={scene:scenes[Math.floor(random()*scenes.length)],expires:now+1800000};
    await keep(battle,trail);
   }
   return {pending:{scouting:true,scene:trail.scene,enemyId}};
  }
  if(special&&trail?.scene!==move)unavailable();
  const stats=combatStats(state.totalXp,readBonuses?await readBonuses():bonuses,rules);
  const history=battle?.result.rounds??[];
  const intent=battle?.result.intent??"strike";
  const hp=Math.min(restored.health,history.at(-1)?.health??restored.health);
  const scaled=enemy.boss?null:scaleEnemy(enemy,base,stats);
  // Fixed by the opening: changing equipment mid-fight cannot change it.
  const enemyMax=history.length?battle.result.enemyMax:scaled?.health??enemy.health;
  const target=history.at(-1)?.enemyHealth??enemyMax;
  const escape=move==="escape",guard=move==="guard",power=move==="power";
  const evade=power&&intent!=="open"&&random()<0.38;
  const force=Math.max(1,stats.strength-enemy.defense);
  // The cache holds a flash charge. A wet fuse costs the opening.
  const dud=move==="cache"&&random()<0.5;
  const multiplier=move==="ridge"?2:move==="snare"?0.75:move==="fog"?0.5:
   move==="cache"?(dud?0:2.5):guard?(intent==="rush"?1.5:0.35):power?2:1;
  const dealt=escape||evade||dud?0:Math.min(target,Math.max(1,Math.floor(force*multiplier)));
  const enemyHealth=target-dealt;
  const hit=scaled?.hit??Math.max(2,enemy.strength+12+enemy.minLevel-stats.defense)*BOSS_BATTLE.damage;
  const danger=move==="ridge"?2:intent==="rush"?2:intent==="open"?0.35:1;
  // No two bites are equal: up to a third weaker or stronger, never for newcomers.
  const luck=scaled&&base.level>1?1+huntRamp(base.level)*(random()*.66-.33):1;
  const received=escape||!enemyHealth||move==="snare"||move==="fog"||move==="cache"&&!dud?0:Math.min(hp,Math.ceil(hit*luck*danger*(guard?0.18:power?1.5:1)*(100-stats.mitigationPercent)/100));
  const health=hp-received;
  const rounds=[...history,{turn,move,intent,dealt,received,health,enemyHealth}];
  const victory=enemyHealth===0,xp=victory?(enemy.boss?enemy.xp:huntValue(enemy.xp,base.level)):0;
  const next=grantExperience(state.totalXp,xp,rules);
  const result={enemyId,victory,rounds,xp,level:next.level,fight:id,...(enemyMax===undefined?{}:{enemyMax})};
  if(!victory&&health&&!escape&&turn<12){
   result.ongoing=true;
   const enraged=!!enemy.boss&&enemyHealth*2<=enemy.health;
   if(enraged)result.enraged=true;
   result.intent=move==="fog"||intent==="rush"?"open":enraged?(random()<BOSS_BATTLE.enragedRush?"rush":"strike"):intents[Math.floor(random()*2)];
   await keep({id,result,expires:now+1800000},null);
   return {pending:result};
  }
  // Keep the last nonterminal round until the DB commit can be observed.
  // Never publish an uncommitted win to a retry.
  // The next scout observes a committed one-hit battle via its receipt.
  // A durable fight is cleared by the same commit that writes its receipt.
  if(durable)await keep(null,null);
  else if(turn===1&&trail)trail.terminal=id;
  result.escaped=escape;
  result.state={...energy,health,totalXp:next.totalXp,healthAt:health<restored.health?now:restored.healthAt};
  return {id,result};
 };
 // A potion must not be consumed while an unfinished encounter can overwrite its recovery.
 advance.hasActive=async(subject,now,readReceipt,readBattle)=>{const battle=readBattle?(await readBattle())?.battle:active.get(subject);return !!(battle&&now<battle.expires&&!await readReceipt(battle.id));};
 return advance;
}
