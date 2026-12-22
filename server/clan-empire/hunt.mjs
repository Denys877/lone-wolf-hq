import {DEFAULT_RULES,progression,spendEnergy,grantExperience} from "./rules.mjs";
// Draft balance; trusted server state only. No persistence or endpoint.
export const ENEMIES=Object.freeze(Object.fromEntries([
 ["forest_beast",1,35,5,2,20],["wild_wolf",5,70,12,5,40],
 ["dark_hunter",10,130,22,10,75],["pack_leader",25,300,50,25,160],
 ["ancient_predator",50,650,100,50,350]
].map(([id,minLevel,health,strength,defense,xp])=>[id,Object.freeze({id,minLevel,health,strength,defense,xp})])));
export function resolveHunt(state,enemyId,now,rules=DEFAULT_RULES,bonuses={strength:0,defense:0,endurance:0}){
 for(const key of ["strength","defense","endurance"])if(!Number.isSafeInteger(bonuses?.[key])||bonuses[key]<0||bonuses[key]>9000)throw new RangeError("invalid_equipment_bonus");
 const enemy=Object.hasOwn(ENEMIES,enemyId)?ENEMIES[enemyId]:null;
 const p=progression(state.totalXp,rules);
 if(!enemy||p.level<enemy.minLevel)throw new RangeError("enemy_unavailable");
 if(!Number.isSafeInteger(state.health)||state.health<1||state.health>p.stats.health)throw new RangeError("invalid_health");
 // Provisional endurance mitigation: 1% per 5 equipment endurance, capped at 20%.
 const mitigation=Math.min(20,Math.floor(bonuses.endurance/5));
 const energy=spendEnergy(state,"hunt",now,rules);
 let health=state.health,remaining=enemy.health;const rounds=[];
 for(let turn=1;turn<=100&&health>0&&remaining>0;turn++){
  const dealt=Math.min(remaining,Math.max(1,p.stats.strength+bonuses.strength-enemy.defense));remaining-=dealt;
  const received=remaining===0?0:Math.min(health,Math.max(1,Math.ceil(Math.max(1,enemy.strength-p.stats.defense-bonuses.defense)*(100-mitigation)/100)));health-=received;
  rounds.push({turn,dealt,received,health,enemyHealth:remaining});
 }
 const victory=remaining===0;const xp=victory?enemy.xp:0;
 const next=grantExperience(state.totalXp,xp,rules);
 return {enemyId,victory,rounds,xp,state:{...energy,health,totalXp:next.totalXp},level:next.level};
}
