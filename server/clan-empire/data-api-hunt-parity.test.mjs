import test from "node:test";
import assert from "node:assert/strict";
import {buildHuntParityCases,expectedHunt} from "./data-api-hunt-parity.mjs";
test("hunt parity fixtures cover every enemy, victory/loss, 100-round bound, rewards, regen, level and all intended denials",()=>{
 const cases=buildHuntParityCases(),out=cases.map(expectedHunt);
 assert.equal(cases.length,407);
 assert.equal(new Set(cases.filter(c=>!c.enemy.startsWith("no_")).map(c=>c.enemy)).size,5);
 assert.ok(out.some(x=>x.result?.victory===true));
 assert.ok(out.some(x=>x.result?.victory===false));
 assert.ok(out.some(x=>x.result?.rounds.length===100));
 for(const name of ["enemy_unavailable","character_recovering","insufficient_energy","invalid_integer","invalid_equipment_bonus","invalid_health_state"])assert.ok(out.some(x=>x.error===name),name);
 const crossing=out.at(-7).result;assert.equal(crossing.level,2);assert.equal(crossing.xp,20);assert.deepEqual(crossing.reward,{gold:10,crystals:0});assert.deepEqual(crossing.materials,{hide:1,bone:1});
 for(const x of out.filter(x=>x.result&&!x.result.victory)){assert.equal(x.result.xp,0);assert.equal(x.result.reward.gold,0);assert.deepEqual(x.result.materials,{});}
});
