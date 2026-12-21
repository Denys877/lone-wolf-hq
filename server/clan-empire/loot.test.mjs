import test from "node:test";
import assert from "node:assert/strict";
import {rollHuntLoot} from "./loot.mjs";
const ctx={victory:true,level:100,bagCount:0};
const rng=(...values)=>()=>values.shift();
test("defeat and full bag never draw",()=>{
 const fail=()=>assert.fail("unexpected draw");
 assert.equal(rollHuntLoot({...ctx,victory:false},fail),null);
 assert.equal(rollHuntLoot({...ctx,bagCount:20},fail),null);
});
test("drop threshold and rarity boundaries",()=>{
 assert.equal(rollHuntLoot(ctx,rng(.2)),null);
 assert.match(rollHuntLoot(ctx,rng(.19,0,0)),/_common$/);
 assert.match(rollHuntLoot(ctx,rng(0,.995,0)),/_legendary$/);
});
test("low level cannot receive inaccessible equipment",()=>{
 assert.match(rollHuntLoot({...ctx,level:1},rng(0,.999,.999)),/_common$/);
});
test("reject invalid random and context",()=>{
 assert.throws(()=>rollHuntLoot(ctx,rng(1)),/invalid_random/);
 assert.throws(()=>rollHuntLoot({...ctx,bagCount:-1},rng(0)),/invalid_loot_context/);
});
