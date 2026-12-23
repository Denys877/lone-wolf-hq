import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {DEFAULT_RULES} from "./rules.mjs";
import {buildAtomicSnapshotV2,createSnapshotV2Service,SNAPSHOT_V2_SQL} from "./snapshot-v2-service.mjs";
const proof="a".repeat(43),identity={provider:"telegram",subject:"123"},now=Date.parse("2026-12-23T12:00:00Z");
const raw=()=>({character:{gameId:"00000000-0000-4000-8000-000000000001",nickname:"Wolf",form:"black",totalXp:0,health:100,healthAt:now,energy:50,energyAt:now,now,rules:DEFAULT_RULES},wallet:{gold:80,crystals:0},items:[],materials:{bone:4},potions:{health:2},daily:{utcDay:"2026-12-23",lastClaim:{day:"2026-12-22",step:2,gold:15}}});
test("extended snapshot normalizes absent resources without altering raw values or v1",()=>{
 const value=raw(),s=buildAtomicSnapshotV2(value);
 assert.equal(s.version,2);assert.equal(s.character.serverTime,now);
 assert.deepEqual(s.materials,{hide:0,bone:4,fang:0,ore:0,essence:0});
 assert.deepEqual(s.potions,{health:2,energy:0});assert.deepEqual(s.daily,value.daily);
 assert.deepEqual(value.materials,{bone:4});
 assert.equal(buildAtomicSnapshotV2({...raw(),daily:{utcDay:"2026-12-23",lastClaim:null}}).daily.lastClaim,null);
});
test("invalid resource IDs, quantities, days and rewards fail the entire extended snapshot",()=>{
 for(const bad of [{materials:{unknown:1}},{materials:{bone:-1}},{materials:{bone:2.5}},{materials:{bone:Number.MAX_SAFE_INTEGER+1}},{materials:null},{potions:{health:11}},{potions:{health:"1"}},{daily:{utcDay:"2026-12-22",lastClaim:null}},{daily:{utcDay:"2026-12-23",lastClaim:{day:"2026-12-24",step:1,gold:10}}},{daily:{utcDay:"2026-12-23",lastClaim:{day:"2026-02-30",step:1,gold:10}}},{daily:{utcDay:"2026-12-23",lastClaim:{day:"2026-12-23",step:1,gold:60}}}]){
  assert.throws(()=>buildAtomicSnapshotV2({...raw(),...bad}),/invalid_snapshot/);
 }
});
test("v2 adapter binds verified subject and token, rejects revoked session and never falls back to v1",async()=>{
 let queries=0;
 const read=createSnapshotV2Service({verifySession:async p=>{assert.equal(p,proof);return identity;},query:async(sql,params)=>{
  queries++;assert.equal(sql,SNAPSHOT_V2_SQL);assert.deepEqual(params,[createHash("sha256").update(proof).digest("hex"),"123"]);
  return {rows:[{snapshot:raw()}]};
 }});
 await assert.rejects(read("bad"),/invalid_credentials/);assert.equal(queries,0);
 assert.equal((await read(proof)).version,2);assert.equal(queries,1);
 const rejected=createSnapshotV2Service({verifySession:async()=>identity,query:async()=>({rows:[{snapshot:null}]})});
 await assert.rejects(rejected(proof),/invalid_credentials/);
 const foreign=createSnapshotV2Service({verifySession:async()=>({provider:"web",subject:"123"}),query:async()=>assert.fail("unauthorized SQL")});
 await assert.rejects(foreign(proof),/invalid_credentials/);
});

