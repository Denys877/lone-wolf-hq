import test from "node:test";
import assert from "node:assert/strict";
import {createHuntService} from "./hunt-service.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
const req={proof:"valid",requestId:"00000000-0000-4000-8000-000000000001",enemyId:"forest_beast"};
function fixture({fail=false,enableLoot=true}={}){
 let state={totalXp:0,health:100,healthAt:0,energy:100,energyAt:0},receipts=new Map(),loot=new Map(),tail=Promise.resolve(),awards=0;
 const service=createHuntService({enableLoot,verifySession:async()=>({provider:"telegram",subject:"123"}),store:{transaction(identity,fn){
 const job=tail.then(async()=>{
 let next={...state},ledger=new Map(receipts),items=new Map(loot);
 const result=await fn({lockCharacter:async()=>({state:next,rules:DEFAULT_RULES}),readReceipt:async k=>ledger.get(k),serverTime:async()=>0,saveState:async s=>{next=s;},insertReceipt:async(k,r)=>ledger.set(k,r),readLoot:async k=>items.get(k)??null,awardLoot:async(k,level)=>{assert.ok(ledger.has(k));assert.equal(level,1);awards++;if(fail)throw Error("loot_failed");items.set(k,"item");return "item";}});
 state=next;receipts=ledger;loot=items;return result;
 });tail=job.catch(()=>{});return job;
 }}});
 return {service,state:()=>state,awards:()=>awards,receipts:()=>receipts.size};
}
test("eight retries return same loot and spend energy once",async()=>{
 const f=fixture();const results=await Promise.all(Array.from({length:8},()=>f.service(req)));
 assert.ok(results.every(r=>r.lootItemId==="item"));assert.equal(f.awards(),1);assert.equal(f.state().energy,90);assert.equal(f.state().totalXp,20);
});
test("loot failure rolls back hunt in transactional fixture",async()=>{
 const f=fixture({fail:true});await assert.rejects(f.service(req),/loot_failed/);assert.equal(f.state().energy,100);assert.equal(f.state().totalXp,0);assert.equal(f.receipts(),0);
});
test("disabled loot preserves original response",async()=>{
 const f=fixture({enableLoot:false});const r=await f.service(req);assert.equal(Object.hasOwn(r,"lootItemId"),false);assert.equal(f.awards(),0);
});
