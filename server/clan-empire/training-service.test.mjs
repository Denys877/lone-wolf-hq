import test from "node:test";
import assert from "node:assert/strict";
import {createTrainingService} from "./training-service.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
const id="12345678-1234-4234-8234-123456789abc";
function fixture(energy=10){
 let state={totalXp:95,health:100,energy,energyAt:1000,healthAt:1000},receipts=new Map(),fail=false;
 const train=createTrainingService({verifySession:async proof=>proof==="valid"?{provider:"telegram",subject:"1"}:null,store:{async transaction(identity,fn){
 let draft={...state},ledger=new Map(receipts);
 const result=await fn({lockCharacter:async()=>({state:draft,rules:DEFAULT_RULES}),readReceipt:async k=>ledger.get(k),serverTime:async()=>1000,saveState:async s=>{draft=s;},insertReceipt:async(k,r)=>{if(fail)throw Error("write_failed");ledger.set(k,r);}});
 state=draft;receipts=ledger;return result;
 }}});
 return {train,state:()=>state,fail:()=>{fail=true;}};
}
test("training advances level and replay does not spend energy twice",async()=>{
 const f=fixture(),request={proof:"valid",requestId:id};
 assert.deepEqual(await f.train(request),{xp:5,level:2,energy:5});
 assert.deepEqual(await f.train(request),{xp:5,level:2,energy:5});
 assert.equal(f.state().totalXp,100);assert.equal(f.state().energy,5);
});
test("training rejects insufficient energy and unauthenticated requests",async()=>{
 const f=fixture(4);
 await assert.rejects(f.train({proof:"valid",requestId:id}),/insufficient_energy/);
 await assert.rejects(f.train({proof:"bad",requestId:id}),/invalid_credentials/);
 assert.equal(f.state().totalXp,95);assert.equal(f.state().energy,4);
});
test("receipt failure rolls back character update in transactional fixture",async()=>{
 const f=fixture();f.fail();
 await assert.rejects(f.train({proof:"valid",requestId:id}),/write_failed/);
 assert.equal(f.state().totalXp,95);assert.equal(f.state().energy,10);
});
