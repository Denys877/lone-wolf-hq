import {restoreHealth} from "./health.mjs";
import {combatStats} from "./combat-stats.mjs";
import {DEFAULT_RULES,progression,spendEnergy,grantExperience} from "./rules.mjs";
export const BOSS_ENERGY=20;
export const BOSSES=Object.freeze(Object.fromEntries([
["forest_guardian",5,100,14,7,90,45],["blood_fang",15,240,32,17,200,100],["cursed_werewolf",30,450,62,32,420,210],["ancient_alpha",60,900,122,62,850,425],["dark_lord",100,1600,205,105,1500,750]
].map(([id,minLevel,health,strength,defense,xp,gold])=>[id,Object.freeze({id,minLevel,health,strength,defense,xp,gold})])));
// Turn-based encounters: tuned so level gear and reading intents both matter.
// Below half health a boss is enraged and charges far more often.
export const BOSS_BATTLE=Object.freeze({health:2,damage:1.5,enragedRush:0.75});
export function bossReward(result){
 const boss=Object.hasOwn(BOSSES,result?.enemyId)?BOSSES[result.enemyId]:null;
 if(!boss)return null;
 const rank=Object.keys(BOSSES).indexOf(boss.id)+1;
 return {gold:result.victory?boss.gold:0,materials:result.victory?{essence:rank,fang:rank}:{}};
}
export function resolveBoss(state,id,now,bonuses={strength:0,defense:0,endurance:0},rules=DEFAULT_RULES){
 const boss=Object.hasOwn(BOSSES,id)?BOSSES[id]:null,p=progression(state.totalXp,rules);
 if(!boss||p.level<boss.minLevel)throw Error("boss_unavailable");
 if(!Number.isSafeInteger(state.health)||state.health<1||state.health>p.stats.health)throw Error("invalid_health");
 const stats=combatStats(state.totalXp,bonuses,rules),energy=spendEnergy(state,"hunt",now,{...rules,costs:{...rules.costs,hunt:BOSS_ENERGY}});
 let health=state.health,remaining=boss.health;const rounds=[];
 for(let turn=1;turn<=100&&health>0&&remaining>0;turn++){const dealt=Math.min(remaining,Math.max(1,stats.strength-boss.defense));remaining-=dealt;const received=remaining===0?0:Math.min(health,Math.max(1,Math.ceil(Math.max(1,boss.strength-stats.defense)*(100-stats.mitigationPercent)/100)));health-=received;rounds.push({turn,dealt,received,health,enemyHealth:remaining});}
 const victory=remaining===0,xp=victory?boss.xp:0,next=grantExperience(state.totalXp,xp,rules);
 return {bossId:id,victory,rounds,xp,gold:victory?boss.gold:0,state:{...energy,health,totalXp:next.totalXp},level:next.level};
}

export function resolveBossCycle(state,id,now,rules=DEFAULT_RULES,bonuses){const restored=restoreHealth(state,now,rules);if(restored.health===0)throw Error("character_recovering");const result=resolveBoss({...state,...restored},id,now,bonuses,rules);return {...result,state:{...result.state,healthAt:result.state.health<restored.health?now:restored.healthAt}};}
