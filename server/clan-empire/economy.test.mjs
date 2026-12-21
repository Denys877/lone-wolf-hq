import test from "node:test";
import assert from "node:assert/strict";
import {huntReward,changeBalance,HUNT_GOLD} from "./economy.mjs";
test("victory grants server-owned gold only",()=>{for(const [enemyId,gold] of Object.entries(HUNT_GOLD))assert.deepEqual(huntReward({enemyId,victory:true,gold:9999}),{gold,crystals:0});});
test("defeat grants nothing",()=>assert.deepEqual(huntReward({enemyId:"forest_beast",victory:false}),{gold:0,crystals:0}));
test("unknown enemy and forged victory rejected",()=>{assert.throws(()=>huntReward({enemyId:"constructor",victory:true}));assert.throws(()=>huntReward({enemyId:"forest_beast",victory:1}));});
test("credit and debit preserve independent balances",()=>assert.deepEqual(changeBalance({gold:20,crystals:3},{gold:-10,crystals:1}),{gold:10,crystals:4}));
test("negative and overflowing balances rejected",()=>{assert.throws(()=>changeBalance({gold:0,crystals:0},{gold:-1,crystals:0}));assert.throws(()=>changeBalance({gold:Number.MAX_SAFE_INTEGER,crystals:0},{gold:1,crystals:0}));});
