import test from "node:test";
import assert from "node:assert/strict";
import {restoreHealth} from "./health.mjs";
const s={totalXp:0,health:0,healthAt:0};
test("defeated character recovers after one minute",()=>assert.deepEqual(restoreHealth(s,60000),{health:1,healthAt:60000}));
test("partial minute preserved",()=>assert.deepEqual(restoreHealth(s,90000),{health:1,healthAt:60000}));
test("recovery capped and surplus time discarded",()=>assert.deepEqual(restoreHealth({...s,health:99},180000),{health:100,healthAt:180000}));
test("maximum health scales with level",()=>assert.deepEqual(restoreHealth({...s,totalXp:100,health:109},60000),{health:110,healthAt:60000}));
test("invalid health and future timestamps rejected",()=>{assert.throws(()=>restoreHealth({...s,health:-1},0));assert.throws(()=>restoreHealth({...s,healthAt:1},0));});
