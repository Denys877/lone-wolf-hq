import test from "node:test";
import assert from "node:assert/strict";
import {combatStatsRows} from "../../release/clan-empire-preview/combat-stats-view.mjs";
const snapshot={stats:{health:100,strength:19,defense:14,endurance:25,mitigationPercent:3}};
test("all three languages preserve authoritative values",()=>{
 for(const lang of ["ru","uk","en","fr","zh","ar"])assert.deepEqual(combatStatsRows(snapshot,lang).map(r=>r.value),["100","19","14","25","3%"]);
 assert.equal(combatStatsRows(snapshot,"uk")[3].label,"Витривалість");
 assert.equal(combatStatsRows(snapshot,"en")[1].label,"Strength");
});
test("missing and malformed stats never render invented values",()=>{
 for(const value of [null,{}, {stats:{...snapshot.stats,strength:"19"}},{stats:{...snapshot.stats,mitigationPercent:21}}])assert.deepEqual(combatStatsRows(value),[]);
});
test("updated snapshot replaces displayed strength",()=>{
 assert.equal(combatStatsRows({...snapshot,stats:{...snapshot.stats,strength:10}})[1].value,"10");
});
