// Deterministic fixtures shared by Node and isolated PostgreSQL parity tests.
import {DEFAULT_RULES,progression,xpThreshold} from "./rules.mjs";
import {ENEMIES} from "./hunt.mjs";
import {resolveHuntCycle} from "./hunt-cycle.mjs";
import {huntReward} from "./economy.mjs";
import {huntMaterials} from "./materials.mjs";
const now=1700000000000;
const noBonuses={strength:0,defense:0,endurance:0};
export function buildHuntParityCases(){
 const custom={...DEFAULT_RULES,maxEnergy:120,regenMs:90000,xpBase:80,costs:{hunt:13,pvp:15,training:5},baseStats:{health:200,strength:1,defense:100,endurance:10},perLevel:{health:0,strength:0,defense:0,endurance:0}};
 const cases=[];
 for(const rules of [DEFAULT_RULES,custom]){
  for(const level of [1,4,5,9,10,24,25,49,50,100]){
   const totalXp=xpThreshold(level,rules);
   const max=progression(totalXp,rules).stats.health;
   for(const enemy of Object.keys(ENEMIES)){
    for(const mode of [0,1,2,3]){
     const bonuses=mode===2?{strength:17,defense:8,endurance:125}:mode===3?{strength:0,defense:0,endurance:4}:noBonuses;
     const state={totalXp,health:mode===1?1:mode===3?0:max,healthAt:now-(mode===3?60000:0),
      energy:mode===2?rules.costs.hunt-1:mode===3?0:rules.maxEnergy,
      energyAt:now-(mode===2?rules.regenMs:0)};
     cases.push({state,enemy,now,rules,bonuses});
    }
   }
  }
 }
 const state={totalXp:80,health:100,healthAt:now,energy:100,energyAt:now};
 for(const [enemy,patch,bonuses] of [["forest_beast",{},noBonuses],["forest_beast",{health:0},noBonuses],["no_such_enemy",{},noBonuses],["forest_beast",{energyAt:now+1},noBonuses],["forest_beast",{healthAt:now+1},noBonuses],["forest_beast",{}, {...noBonuses,endurance:9001}],["forest_beast",{totalXp:Number.MAX_SAFE_INTEGER},noBonuses]]){
  cases.push({state:{...state,...patch},enemy,now,rules:DEFAULT_RULES,bonuses});
 }
 return cases;
}
export function expectedHunt({state,enemy,now,rules,bonuses}){
 try{
  const result=resolveHuntCycle(state,enemy,now,rules,bonuses);
  return {result:{...result,reward:huntReward(result),materials:huntMaterials(result)}};
 }catch(e){return {error:e.message};}
}
