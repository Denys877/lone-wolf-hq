import {progression,DEFAULT_RULES} from "./rules.mjs";
// A wolf of any level recovers from nothing to full in a hundred minutes: one
// percent of its own maximum each minute, also offline and after defeat.
export const HEALTH_FULL_MS=6000000;
// Whole points are stored, and healthAt keeps the begun part of the next one:
// it never stands later than the moment the last whole point was ready.
export function healthClock(state,now,rules=DEFAULT_RULES){
 const maxHealth=progression(state.totalXp,rules).stats.health;
 const {health,healthAt}=state;
 if(!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(healthAt)||healthAt<0||healthAt>now||!Number.isSafeInteger(health)||health<0||health>maxHealth)throw new RangeError("invalid_health_state");
 const due=n=>healthAt+Math.ceil(n*HEALTH_FULL_MS/maxHealth),full=due(maxHealth-health);
 if(full<=now)return {health:maxHealth,healthAt:now,fullHealthInMs:0};
 const gained=Math.floor((now-healthAt)*maxHealth/HEALTH_FULL_MS);
 return {health:health+gained,healthAt:Math.min(now,due(gained)),fullHealthInMs:full-now};
}
export function restoreHealth(state,now,rules=DEFAULT_RULES){
 const {health,healthAt}=healthClock(state,now,rules);
 return {health,healthAt};
}
