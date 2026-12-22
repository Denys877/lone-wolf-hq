import {progression,DEFAULT_RULES} from "./rules.mjs";
export function combatStats(totalXp,bonuses={strength:0,defense:0,endurance:0},rules=DEFAULT_RULES){
 for(const key of ["strength","defense","endurance"])if(!Number.isSafeInteger(bonuses?.[key])||bonuses[key]<0||bonuses[key]>9000)throw new RangeError("invalid_equipment_bonus");
 const base=progression(totalXp,rules).stats;
 return {...base,strength:base.strength+bonuses.strength,defense:base.defense+bonuses.defense,endurance:base.endurance+bonuses.endurance,mitigationPercent:Math.min(20,Math.floor(bonuses.endurance/5))};
}
