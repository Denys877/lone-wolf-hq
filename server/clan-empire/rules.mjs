// Clan Empire 0.1: pure server-side rules. Call only with trusted DB state, server time and server-owned rules.
// This module is not an API and does not persist data. Use a transaction and idempotency ledger at integration.
export const DEFAULT_RULES=Object.freeze({
  "maxEnergy": 100,
  "regenMs": 300000,
  "costs": {
    "hunt": 10,
    "pvp": 15,
    "training": 5
  },
  "xpBase": 100,
  "maxLevel": 100,
  "baseStats": {
    "health": 100,
    "strength": 10,
    "defense": 5,
    "endurance": 10
  },
  "perLevel": {
    "health": 10,
    "strength": 2,
    "defense": 1,
    "endurance": 1
  }
});
Object.freeze(DEFAULT_RULES.costs);Object.freeze(DEFAULT_RULES.baseStats);Object.freeze(DEFAULT_RULES.perLevel);
function integer(n,min,max=Number.MAX_SAFE_INTEGER){if(!Number.isSafeInteger(n)||n<min||n>max)throw new RangeError("invalid_integer");return n;}

function validateRules(r){integer(r.maxEnergy,1,1000000);integer(r.regenMs,1,86400000);integer(r.xpBase,1,1000000);integer(r.maxLevel,1,10000);for(const action of ["hunt","pvp","training"])integer(r.costs[action],1,r.maxEnergy);for(const key of ["health","strength","defense","endurance"]){integer(r.baseStats[key],1,1000000);integer(r.perLevel[key],0,1000000);}return r;}

export function restoreEnergy(state,now,rules=DEFAULT_RULES){const r=validateRules(rules);integer(now,0);const at=integer(state.energyAt,0,now);const energy=integer(state.energy,0,r.maxEnergy);if(energy===r.maxEnergy)return {energy,energyAt:now};const ticks=Math.floor((now-at)/r.regenMs);if(ticks>=r.maxEnergy-energy)return {energy:r.maxEnergy,energyAt:now};return {energy:energy+ticks,energyAt:at+ticks*r.regenMs};}

export function spendEnergy(state,action,now,rules=DEFAULT_RULES){const r=validateRules(rules);if(!["hunt","pvp","training"].includes(action))throw new RangeError("unknown_action");const restored=restoreEnergy(state,now,r);const cost=r.costs[action];if(restored.energy<cost)throw new RangeError("insufficient_energy");return {energy:restored.energy-cost,energyAt:restored.energyAt};}

export function xpThreshold(level,rules=DEFAULT_RULES){const r=validateRules(rules);integer(level,1,r.maxLevel);return r.xpBase*level*(level-1)/2;}

export function progression(totalXp,rules=DEFAULT_RULES){const r=validateRules(rules);integer(totalXp,0);let lo=1,hi=r.maxLevel;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(xpThreshold(mid,r)<=totalXp)lo=mid;else hi=mid-1;}const level=lo;const stats=Object.fromEntries(["health","strength","defense","endurance"].map(k=>[k,r.baseStats[k]+(level-1)*r.perLevel[k]]));return {level,totalXp,xpIntoLevel:totalXp-xpThreshold(level,r),xpToNext:level===r.maxLevel?null:xpThreshold(level+1,r)-totalXp,stats};}

export function grantExperience(totalXp,reward,rules=DEFAULT_RULES){integer(totalXp,0);integer(reward,0);return progression(integer(totalXp+reward,0),rules);}
