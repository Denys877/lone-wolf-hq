import test from "node:test";
import assert from "node:assert/strict";
import {createPotionService} from "./potion-service.mjs";
const requestId="12345678-1234-4123-8123-123456789abc";
function fixture(hasActiveHunt){
 const accounts=new Map(),receipts=new Map();let queue=Promise.resolve();
 const store={transaction(identity,fn){const run=queue.then(async()=>{
 const key=identity.subject;
 if(!accounts.has(key))accounts.set(key,{totalXp:0,health:50,healthAt:0,energy:50,energyAt:0,wallet:{gold:200,crystals:0},potions:{health:0,energy:0}});
 return fn({lockState:async()=>({state:accounts.get(key)}),readReceipt:async id=>receipts.get(key+":"+id),serverTime:async()=>0,saveState:async s=>accounts.set(key,s),insertReceipt:async(id,r)=>receipts.set(key+":"+id,r)});
 });queue=run.catch(()=>{});return run;}};
 return {accounts,service:createPotionService({store,hasActiveHunt,verifySession:async proof=>({provider:"telegram",subject:proof})})};
}
test("concurrent purchase retries debit only once and isolate accounts",async()=>{
 const {service,accounts}=fixture(),req={proof:"alice",requestId,id:"health",action:"buy"};
 const results=await Promise.all(Array.from({length:12},()=>service(req)));
 assert.ok(results.every(r=>r.stock===1&&r.wallet.gold===100));
 assert.equal(accounts.get("alice").potions.health,1);
 await assert.rejects(service({...req,id:"energy"}),/request_conflict/);
 await service({...req,proof:"bob"});
 assert.equal(accounts.get("bob").wallet.gold,100);
 assert.equal(accounts.get("alice").wallet.gold,100);
});
test("consumption replay restores health once",async()=>{
 const {service,accounts}=fixture();
 await service({proof:"alice",requestId,id:"health",action:"buy"});
 const req={proof:"alice",requestId:"12345678-1234-4123-8123-123456789abd",id:"health",action:"use"};
 const results=await Promise.all([service(req),service(req)]);
 assert.ok(results.every(r=>r.health===100&&r.stock===0));
 assert.equal(accounts.get("alice").health,100);
});

test("unfinished hunt refuses potion without loss and committed receipts replay during a later hunt",async()=>{
 let active=true;
 const {service,accounts}=fixture(async subject=>{assert.equal(subject,"alice");return active;});
 await service({proof:"alice",requestId,id:"health",action:"buy"});
 const req={proof:"alice",requestId:"12345678-1234-4123-8123-123456789abd",id:"health",action:"use"};
 const before=structuredClone(accounts.get("alice"));
 await assert.rejects(service(req),/potion_in_battle/);
 assert.deepEqual(accounts.get("alice"),before);
 active=false;
 const paid=await service(req);assert.equal(paid.health,100);assert.equal(paid.stock,0);
 active=true;assert.deepEqual(await service(req),paid);
});
