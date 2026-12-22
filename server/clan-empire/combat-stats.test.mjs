import test from "node:test";
import assert from "node:assert/strict";
import {combatStats} from "./combat-stats.mjs";
test("effective stats preserve base health and add equipment",()=>{
 assert.deepEqual(combatStats(0,{strength:9,defense:9,endurance:15}),{health:100,strength:19,defense:14,endurance:25,mitigationPercent:3});
});
test("mitigation is capped and invalid bonuses rejected",()=>{
 assert.equal(combatStats(0,{strength:0,defense:0,endurance:9000}).mitigationPercent,20);
 assert.throws(()=>combatStats(0,{strength:-1,defense:0,endurance:0}),/invalid_equipment_bonus/);
});
