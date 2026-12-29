import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_RULES,energyRules,energyClock,restoreEnergy,spendEnergy,xpThreshold,progression,grantExperience} from './rules.mjs';
const eq=assert.deepEqual;
const throws=(fn,msg)=>assert.throws(fn,{name:'RangeError',message:msg});
test("fresh player has level one",()=>{eq(progression(0),{level:1,totalXp:0,xpIntoLevel:0,xpToNext:100,stats:{health:100,strength:10,defense:5,endurance:10}})});
test("no regeneration before three minutes",()=>eq(restoreEnergy({energy:90,energyAt:0},179999),{energy:90,energyAt:0}));
test("regeneration preserves partial interval",()=>eq(restoreEnergy({energy:90,energyAt:0},450000),{energy:92,energyAt:360000}));
test("cap discards stored time",()=>eq(restoreEnergy({energy:99,energyAt:0},900000),{energy:100,energyAt:900000}));
test("spending at cap restarts clock",()=>eq(spendEnergy({energy:100,energyAt:0},"hunt",900000),{energy:90,energyAt:900000}));
test("spending below cap keeps remainder",()=>eq(spendEnergy({energy:90,energyAt:0},"training",450000),{energy:87,energyAt:360000}));
test("insufficient energy rejected",()=>throws(()=>spendEnergy({energy:9,energyAt:0},"hunt",0),"insufficient_energy"));
test("unknown action rejected",()=>throws(()=>spendEnergy({energy:100,energyAt:0},"__proto__",0),"unknown_action"));
test("invalid stored energy and future clock rejected",()=>{throws(()=>restoreEnergy({energy:-1,energyAt:0},0),"invalid_integer");throws(()=>restoreEnergy({energy:101,energyAt:0},0),"invalid_integer");throws(()=>restoreEnergy({energy:90,energyAt:1},0),"invalid_integer");});
test("rules can change without code edits",()=>eq(spendEnergy({energy:20,energyAt:0},"hunt",1000,{...DEFAULT_RULES,maxEnergy:20,regenMs:1000,costs:{hunt:3,pvp:4,training:2}}),{energy:17,energyAt:1000}));
test("level thresholds and stats",()=>{eq([progression(99).level,progression(100).level,progression(299).level,progression(300).level],[1,2,2,3]);eq(progression(300).stats,{health:120,strength:14,defense:7,endurance:12});});
test("one award can cross multiple levels",()=>eq(grantExperience(90,510).level,4));
test("negative, fractional and overflowing XP rejected",()=>{throws(()=>grantExperience(0,-1),"invalid_integer");throws(()=>grantExperience(0,0.5),"invalid_integer");throws(()=>grantExperience(Number.MAX_SAFE_INTEGER,1),"invalid_integer");});
test("level cap has no next threshold",()=>{eq(progression(xpThreshold(100)).level,100);eq(progression(xpThreshold(100)).xpToNext,null);});
test("invalid rule rejected",()=>throws(()=>restoreEnergy({energy:90,energyAt:0},0,{...DEFAULT_RULES,regenMs:0}),"invalid_integer"));
test("PvP cost uses configuration",()=>eq(spendEnergy({energy:100,energyAt:0},"pvp",0),{energy:85,energyAt:0}));

const hour=3600000,empty={energy:0,energyAt:0};
test("five hours offline fill the old database preset and the clock stops",()=>{
 const r=energyRules({...DEFAULT_RULES,regenMs:300000});
 eq(energyClock(empty,0,r).fullEnergyInMs,5*hour);
 eq(energyClock(empty,5*hour,r),{energy:100,energyAt:5*hour,nextEnergyInMs:null,fullEnergyInMs:0});
 eq(spendEnergy(empty,"hunt",8*hour,r),{energy:90,energyAt:8*hour});
});
test("moon flame accelerates exactly its two offline hours, never time before or after",()=>{
 const r=energyRules(DEFAULT_RULES,null,{flame:{moon:{until:3*hour}}});
 eq(energyClock(empty,0,r).fullEnergyInMs,276*60000);
 eq(energyClock(empty,hour,r).energy,20);
 eq(energyClock(empty,hour,r).nextEnergyInMs,150000);
 eq(energyClock(empty,3*hour,r).energy,68);
 eq(energyClock(empty,3*hour,r).nextEnergyInMs,180000);
 eq(energyClock(empty,4*hour,r).energy,88);
});
test("den upgrades do not rewrite previous recovery; flame and den rates add",()=>{
 const before=energyRules(DEFAULT_RULES,{levels:{den:9},build:{id:"den",to:10,end:hour}});
 const after=energyRules(DEFAULT_RULES,{levels:{den:10},denUpgrades:{10:hour}});
 eq(energyClock(empty,2*hour,before),energyClock(empty,2*hour,after));
 eq(energyClock(empty,0,after).nextEnergyInMs,Math.ceil(18000000/116));
 const both=energyRules(DEFAULT_RULES,{levels:{den:10}},{flame:{moon:{until:2*hour}}});
 eq(energyClock(empty,0,both).nextEnergyInMs,Math.ceil(18000000/138));
 eq(energyClock(empty,2*hour,both).energy,55);
});
