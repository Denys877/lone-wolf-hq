import {progression,DEFAULT_RULES} from "./rules.mjs";
// Provisional recovery: one HP per minute, including after defeat.
export const HEALTH_REGEN_MS=60000;
export function restoreHealth(state,now,rules=DEFAULT_RULES){
 const maxHealth=progression(state.totalXp,rules).stats.health;
 const {health,healthAt}=state;
 if(!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(healthAt)||healthAt<0||healthAt>now||!Number.isSafeInteger(health)||health<0||health>maxHealth)throw new RangeError("invalid_health_state");
 const ticks=Math.floor((now-healthAt)/HEALTH_REGEN_MS);
 if(health+ticks>=maxHealth)return {health:maxHealth,healthAt:now};
 return {health:health+ticks,healthAt:healthAt+ticks*HEALTH_REGEN_MS};
}
