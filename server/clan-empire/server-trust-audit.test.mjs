import test from "node:test";
import assert from "node:assert/strict";
import {DEFAULT_RULES,restoreEnergy,spendEnergy,grantExperience} from "./rules.mjs";
import {changeBalance,huntReward,HUNT_GOLD} from "./economy.mjs";
test("server economy rejects negative balances, fractional amounts and overflow",()=>{
 for(const delta of [-11,0.5,NaN,Infinity,Number.MAX_SAFE_INTEGER]) assert.throws(()=>changeBalance({gold:10,crystals:0},{gold:delta,crystals:0}));
 assert.throws(()=>changeBalance({gold:10,crystals:0},{gold:0,crystals:-1}));
 assert.throws(()=>grantExperience(0,-1));
});
test("server hunt rewards are derived from known enemy and victory only",()=>{
 for(const [enemyId,gold] of Object.entries(HUNT_GOLD)){
 assert.deepEqual(huntReward({enemyId,victory:true,gold:999999}),{gold,crystals:0});
 assert.deepEqual(huntReward({enemyId,victory:false}),{gold:0,crystals:0});
 }
 for(const enemyId of ["unknown","__proto__","constructor"])assert.throws(()=>huntReward({enemyId,victory:true}));
 assert.throws(()=>huntReward({enemyId:"forest_beast",victory:1}));
});
test("server energy rejects future timestamps and repeated spending beyond balance",()=>{
 const now=1000000;
 assert.throws(()=>restoreEnergy({energy:100,energyAt:now+1},now));
 let state={energy:100,energyAt:now};
 for(let i=0;i<10;i++)state=spendEnergy(state,"hunt",now);
 assert.equal(state.energy,0);
 assert.throws(()=>spendEnergy(state,"hunt",now));
 assert.equal(restoreEnergy(state,now+DEFAULT_RULES.regenMs).energy,1);
});

import {restoreHealth,HEALTH_REGEN_MS} from "./health.mjs";
test("health recovery rejects forged timestamps and impossible health",()=>{
 const now=1000000,base={totalXp:0,health:0,healthAt:now};
 for(const patch of [{health:-1},{health:101},{health:0.5},{healthAt:now+1},{totalXp:-1}])assert.throws(()=>restoreHealth({...base,...patch},now));
 assert.deepEqual(restoreHealth(base,now),{health:0,healthAt:now});
 const next=restoreHealth(base,now+HEALTH_REGEN_MS);
 assert.equal(next.health,1);
 assert.deepEqual(restoreHealth({...base,...next},now+HEALTH_REGEN_MS),next);
 assert.equal(restoreHealth(base,now+100*HEALTH_REGEN_MS).health,100);
});
