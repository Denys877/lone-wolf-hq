// Clan Empire 0.1: pure server-side rules. Call only with trusted DB state, server time and server-owned rules.
// This module is not an API and does not persist data. Use a transaction and idempotency ledger at integration.
export const DEFAULT_RULES=Object.freeze({
  "maxEnergy": 100,
  "regenMs": 180000,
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

// Each segment has a fixed speed. Account for the exact part of the interval
// inside a blessing or after construction, including time spent offline.
export function energyRules(r,lair,wild){
 const level=lair?.levels?.den;
 const changes=[];
 let percent=100;
 if(Number.isInteger(level)&&level>=1&&level<=10){
  percent+=2*(level-1);
  for(const [rank,at] of Object.entries(lair.denUpgrades??{})){
   if(+rank>=2&&+rank<=level&&Number.isSafeInteger(at)){percent-=2;changes.push([at,2]);}
  }
  for(const b of [lair.build,lair.second]){
   if(b?.id==="den"&&b.to===level+1&&level<10&&Number.isSafeInteger(b.end))changes.push([b.end,2]);
  }
 }
 const until=wild?.flame?.moon?.until;
 if(Number.isSafeInteger(until)&&until>0)changes.push([until-2*3600000,20],[until,-20]);
 // The original database preset is five minutes. Preserve custom rule sets.
 return {...r,regenMs:r.regenMs===300000?DEFAULT_RULES.regenMs:r.regenMs,percent,changes:changes.sort((a,b)=>a[0]-b[0])};
}
function timeline(r,at){
 let rate=r.percent??100;
 const unit=100*r.regenMs,segments=[];
 for(const [time,delta] of r.changes??[]){
  if(time>at)segments.push([time,rate]);
  rate+=delta;
 }
 segments.push([Infinity,rate]);
 function due(n){
  let need=n*unit,start=at;
  for(const [end,speed] of segments){
   const work=(end-start)*speed;
   if(need<=work)return start+Math.ceil(need/speed);
   need-=work;start=end;
  }
 }
 return due;
}
export function energyClock(state,now,rules=DEFAULT_RULES){
 const r=validateRules(rules);integer(now,0);
 const at=integer(state.energyAt,0,now),energy=integer(state.energy,0,r.maxEnergy);
 const due=timeline(r,at),missing=r.maxEnergy-energy,full=due(missing);
 if(full<=now)return {energy:r.maxEnergy,energyAt:now,nextEnergyInMs:null,fullEnergyInMs:0};
 let lo=0,hi=missing;
 while(hi-lo>1){const mid=Math.floor((lo+hi)/2);if(due(mid)<=now)lo=mid;else hi=mid;}
 return {energy:energy+lo,energyAt:due(lo),nextEnergyInMs:due(lo+1)-now,fullEnergyInMs:full-now};
}
export function restoreEnergy(state,now,rules=DEFAULT_RULES){
 const {energy,energyAt}=energyClock(state,now,rules);
 return {energy,energyAt};
}

export function spendEnergy(state,action,now,rules=DEFAULT_RULES){const r=validateRules(rules);if(!["hunt","pvp","training"].includes(action))throw new RangeError("unknown_action");const restored=restoreEnergy(state,now,r);const cost=r.costs[action];if(restored.energy<cost)throw new RangeError("insufficient_energy");return {energy:restored.energy-cost,energyAt:restored.energyAt};}

// From this level on every further level asks for four times the experience.
// render-alpha-curve.sql holds the same numbers for the database.
export const STEEP=Object.freeze({from:25,times:4});
export function xpThreshold(level,rules=DEFAULT_RULES){const r=validateRules(rules);integer(level,1,r.maxLevel);const steps=level*(level-1)/2,easy=STEEP.from*(STEEP.from-1)/2;return r.xpBase*(steps+(STEEP.times-1)*Math.max(0,steps-easy));}

export function progression(totalXp,rules=DEFAULT_RULES){const r=validateRules(rules);integer(totalXp,0);let lo=1,hi=r.maxLevel;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(xpThreshold(mid,r)<=totalXp)lo=mid;else hi=mid-1;}const level=lo;const stats=Object.fromEntries(["health","strength","defense","endurance"].map(k=>[k,r.baseStats[k]+(level-1)*r.perLevel[k]]));return {level,totalXp,xpIntoLevel:totalXp-xpThreshold(level,r),xpToNext:level===r.maxLevel?null:xpThreshold(level+1,r)-totalXp,stats};}

export function grantExperience(totalXp,reward,rules=DEFAULT_RULES){integer(totalXp,0);integer(reward,0);return progression(integer(totalXp+reward,0),rules);}
