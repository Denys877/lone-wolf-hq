import test from "node:test";
import assert from "node:assert/strict";
import {createHuntService} from "./hunt-service.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
const id="00000000-0000-4000-8000-000000000001";
function fixture(initial={},now=0){
 let state={totalXp:0,health:100,healthAt:0,energy:100,energyAt:0,...initial}, receipts=new Map(),tail=Promise.resolve(),fail=false;
 const service=createHuntService({verifySession:async p=>{if(p!=="valid")throw Error("invalid_credentials");return {provider:"telegram",subject:"123"};},store:{transaction(identity,fn){assert.equal(identity.subject,"123");const job=tail.then(async()=>{let next={...state},ledger=new Map(receipts);const result=await fn({lockCharacter:async()=>({state:next,rules:DEFAULT_RULES}),readReceipt:async k=>ledger.get(k),serverTime:async()=>now,saveState:async s=>{next=s;},insertReceipt:async(k,r)=>{if(fail)throw Error("write_failed");ledger.set(k,r);}});state=next;receipts=ledger;return result;});tail=job.catch(()=>{});return job;}}});
 return {service,state:()=>state,fail:()=>{fail=true;}};
}
const req={proof:"valid",requestId:id,enemyId:"forest_beast"};
test("concurrent retries award once",async()=>{const f=fixture();const results=await Promise.all(Array.from({length:8},()=>f.service(req)));assert.ok(results.every(r=>r.xp===20));assert.equal(f.state().totalXp,20);assert.equal(f.state().energy,90);});
test("request id cannot be reused for another enemy",async()=>{const f=fixture();await f.service(req);await assert.rejects(f.service({...req,enemyId:"wild_wolf"}),/request_conflict/);assert.equal(f.state().totalXp,20);});
test("receipt failure rolls back state in transactional fixture",async()=>{const f=fixture();f.fail();await assert.rejects(f.service(req),/write_failed/);assert.equal(f.state().energy,100);assert.equal(f.state().totalXp,0);});
test("invalid session or request rejected",async()=>{const f=fixture();await assert.rejects(f.service({...req,proof:"bad"}),/invalid_credentials/);await assert.rejects(f.service({...req,requestId:"bad"}),/invalid_request/);assert.equal(f.state().energy,100);});

test("recovery and damage persist atomically",async()=>{const f=fixture({health:0},6000000);const r=await f.service(req);assert.equal(r.victory,true);assert.equal(f.state().healthAt,6000000);assert.equal(f.state().health,r.state.health);assert.equal(f.state().totalXp,20);});
test("defeated character cannot spend energy before recovery",async()=>{const f=fixture({health:0},59999);await assert.rejects(f.service(req),/character_recovering/);assert.equal(f.state().energy,100);});

test("equipment is read server-side once and replay preserves original combat",async()=>{
 let reads=0,saves=0,receipt=null;
 const service=createHuntService({enableEquipment:true,verifySession:async()=>({provider:"telegram",subject:"123"}),store:{transaction:async(identity,fn)=>fn({lockCharacter:async()=>({state:{totalXp:0,health:100,healthAt:0,energy:100,energyAt:0},rules:DEFAULT_RULES}),readReceipt:async()=>receipt,readEquipmentBonuses:async()=>{reads++;return {strength:9,defense:9,endurance:0};},serverTime:async()=>0,saveState:async()=>{saves++;},insertReceipt:async(k,r)=>{receipt=r;}})}});
 const first=await service({...req,bonuses:{strength:9000,defense:9000,endurance:9000}});
 const base=await fixture().service(req);
 assert.equal(first.rounds[0].dealt,Math.min(35,base.rounds[0].dealt+9));
 assert.deepEqual(await service(req),first);
 assert.equal(reads,1);assert.equal(saves,1);
});

test("concurrent reward retries credit gold only once and ignore client reward",async()=>{
 let state={totalXp:0,health:100,healthAt:0,energy:100,energyAt:0},receipt=null,gold=0,credits=0,tail=Promise.resolve();
 const service=createHuntService({enableRewards:true,verifySession:async()=>({provider:"telegram",subject:"123"}),store:{transaction(identity,fn){const job=tail.then(()=>fn({lockCharacter:async()=>({state,rules:DEFAULT_RULES}),readReceipt:async()=>receipt,serverTime:async()=>0,saveState:async s=>{state=s;},creditReward:async(k,r)=>{assert.equal(k,id);gold+=r.gold;credits++;},insertReceipt:async(k,r)=>{receipt=r;}}));tail=job.catch(()=>{});return job;}}});
 const results=await Promise.all(Array.from({length:12},()=>service({...req,reward:{gold:999999,crystals:999999},xp:999999})));
 assert.equal(gold,10);assert.equal(credits,1);assert.equal(state.totalXp,20);assert.equal(state.energy,90);
 assert.ok(results.every(r=>r.reward.gold===10&&r.reward.crystals===0));
});

test("same request UUID is independent for two verified player accounts",async()=>{
 const accounts=new Map(["alice","bob"].map(subject=>[subject,{state:{totalXp:0,health:100,healthAt:0,energy:100,energyAt:0},wallet:{gold:0,crystals:0},receipts:new Map()}]));
 const service=createHuntService({enableRewards:true,verifySession:async proof=>({provider:"telegram",subject:proof}),store:{transaction:async(identity,fn)=>{
 const a=accounts.get(identity.subject);if(!a)throw Error("unknown_account");
 return fn({lockCharacter:async()=>({state:a.state,rules:DEFAULT_RULES}),readReceipt:async k=>a.receipts.get(k),serverTime:async()=>0,saveState:async s=>{a.state=s;},creditReward:async(k,r)=>{a.wallet.gold+=r.gold;a.wallet.crystals+=r.crystals;},insertReceipt:async(k,r)=>{a.receipts.set(k,r);}});
 }}});
 await service({...req,proof:"alice",subject:"bob"});
 assert.equal(accounts.get("bob").state.totalXp,0);assert.equal(accounts.get("bob").wallet.gold,0);
 await service({...req,proof:"bob"});
 await service({...req,proof:"alice"});
 for(const a of accounts.values()){assert.equal(a.state.totalXp,20);assert.equal(a.state.energy,90);assert.deepEqual(a.wallet,{gold:10,crystals:0});assert.equal(a.receipts.size,1);}
});
