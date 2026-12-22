import {restoreHealth} from "./health.mjs";
import {resolveHunt} from "./hunt.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
// Draft orchestration, invoked only inside a trusted transaction.
export function resolveHuntCycle(state,enemyId,now,rules=DEFAULT_RULES,bonuses){
 const restored=restoreHealth(state,now,rules);
 if(restored.health===0)throw new RangeError("character_recovering");
 const result=resolveHunt({...state,...restored},enemyId,now,rules,bonuses);
 return {...result,state:{...result.state,healthAt:result.state.health<restored.health?now:restored.healthAt}};
}
