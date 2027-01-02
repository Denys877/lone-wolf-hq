import test from "node:test";
import assert from "node:assert/strict";
import {createBossService} from "./boss-service.mjs";
import {DEFAULT_RULES,progression} from "./rules.mjs";
const now=1700000000000,requestId="12345678-1234-4123-8123-123456789abc";
test("boss retries award gold and materials once per account",async()=>{
 const accounts=new Map(),initial=()=>({state:{totalXp:1890000,health:progression(1890000).stats.health,energy:100,energyAt:now,healthAt:now},receipts:new Map(),gold:0,materials:0});
 let tail=Promise.resolve();
 const store={transaction(identity,fn){const run=tail.then(async()=>{
 if(!accounts.has(identity.subject))accounts.set(identity.subject,initial());
 const a=accounts.get(identity.subject);
 return fn({lockCharacter:async()=>({state:a.state,rules:DEFAULT_RULES}),readReceipt:async id=>a.receipts.get(id),serverTime:async()=>now,readEquipmentBonuses:async()=>({strength:100,defense:100,endurance:0}),saveState:async s=>{a.state=s;},insertReceipt:async(id,r)=>a.receipts.set(id,r),creditReward:async(id,r)=>{a.gold+=r.gold;},creditMaterials:async(id,r)=>{a.materials+=r.essence;}});
 });tail=run.catch(()=>{});return run;}};
 const fight=createBossService({verifySession:async proof=>({provider:"telegram",subject:proof}),store});
 const input={proof:"a",requestId,bossId:"forest_guardian",gold:999999};
 const results=await Promise.all(Array.from({length:12},()=>fight(input)));
 assert.ok(results.every(r=>r.victory&&r.reward.gold===45));
 assert.equal(accounts.get("a").gold,45);assert.equal(accounts.get("a").materials,1);assert.equal(accounts.get("a").state.energy,80);
 await assert.rejects(fight({...input,bossId:"blood_fang"}),/request_conflict/);
 await fight({...input,proof:"b"});assert.equal(accounts.get("b").gold,45);assert.equal(accounts.get("a").gold,45);
});
