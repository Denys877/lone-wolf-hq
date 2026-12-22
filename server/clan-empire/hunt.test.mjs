import test from "node:test";
import assert from "node:assert/strict";
import {resolveHunt,ENEMIES} from "./hunt.mjs";
const initial={totalXp:0,health:100,energy:100,energyAt:0};
test("first hunt costs ten energy and awards experience",()=>{const r=resolveHunt(initial,"forest_beast",0);assert.equal(r.victory,true);assert.equal(r.state.energy,90);assert.equal(r.xp,20);assert.equal(r.state.totalXp,20);assert.equal(initial.energy,100);});
test("locked enemy and unknown enemy rejected",()=>{for(const e of ["wild_wolf","constructor","missing"])assert.throws(()=>resolveHunt(initial,e,0),/enemy_unavailable/);});
test("insufficient energy rejected",()=>assert.throws(()=>resolveHunt({...initial,energy:9},"forest_beast",0),/insufficient_energy/));
test("defeat gives no XP and cannot produce negative health",()=>{const r=resolveHunt({...initial,health:1,totalXp:1000},"wild_wolf",0);assert.equal(r.victory,false);assert.equal(r.xp,0);assert.equal(r.state.health,0);});
test("forms have equal outcomes",()=>assert.deepEqual(resolveHunt({...initial,form:"black"},"forest_beast",0),resolveHunt({...initial,form:"silver"},"forest_beast",0)));
test("five immutable enemy definitions",()=>{assert.equal(Object.keys(ENEMIES).length,5);assert.ok(Object.isFrozen(ENEMIES.forest_beast));});

test("trusted weapon and armor bonuses improve combat without changing energy or XP",()=>{
 const state={...initial,totalXp:1000};
 const base=resolveHunt(state,"wild_wolf",0);
 const equipped=resolveHunt(state,"wild_wolf",0,undefined,{strength:9,defense:9,endurance:0});
 assert.ok(equipped.rounds[0].dealt>base.rounds[0].dealt);
 assert.ok(equipped.rounds[0].received<base.rounds[0].received);
 assert.equal(equipped.state.energy,base.state.energy);
 assert.equal(equipped.xp,base.xp);
});
test("reject invalid equipment bonuses",()=>{
 for(const strength of [-1,1.5,Infinity,9001])assert.throws(()=>resolveHunt(initial,"forest_beast",0,undefined,{strength,defense:0,endurance:0}),/invalid_equipment_bonus/);
});

test("equipment endurance mitigates damage with a twenty percent cap",()=>{
 const state={...initial,totalXp:4500};
 const fight=endurance=>resolveHunt(state,"dark_hunter",0,undefined,{strength:0,defense:0,endurance});
 const base=fight(0), capped=fight(100), excess=fight(9000);
 assert.equal(capped.rounds[0].received,Math.ceil(base.rounds[0].received*0.8));
 assert.ok(capped.rounds[0].received<base.rounds[0].received);
 assert.deepEqual(excess,capped);
 assert.equal(capped.rounds[0].dealt,base.rounds[0].dealt);
 assert.equal(capped.state.energy,base.state.energy);
 assert.ok(capped.state.health<=state.health);
});
