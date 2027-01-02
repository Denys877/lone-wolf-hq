import {progression,DEFAULT_RULES} from "./rules.mjs";
// A wolf of any level regains one point of health a minute, also offline and after defeat.
export const HEALTH_POINT_MS=60000;
// Whole points are stored, and healthAt keeps the begun part of the next one:
// it never stands later than the moment the last whole point was ready.
export function healthClock(state,now,rules=DEFAULT_RULES){
 const maxHealth=progression(state.totalXp,rules).stats.health;
 const {health,healthAt}=state;
 if(!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(healthAt)||healthAt<0||healthAt>now||!Number.isSafeInteger(health)||health<0||health>maxHealth)throw new RangeError("invalid_health_state");
 const due=n=>healthAt+n*HEALTH_POINT_MS,full=due(maxHealth-health);
 if(full<=now)return {health:maxHealth,healthAt:now,fullHealthInMs:0};
 const gained=Math.floor((now-healthAt)/HEALTH_POINT_MS);
 return {health:health+gained,healthAt:due(gained),fullHealthInMs:full-now};
}
export function restoreHealth(state,now,rules=DEFAULT_RULES){
 const {health,healthAt}=healthClock(state,now,rules);
 return {health,healthAt};
}
