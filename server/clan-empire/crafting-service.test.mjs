import test from "node:test";
import assert from "node:assert/strict";
import {createCraftingService} from "./crafting-service.mjs";
import {RECIPES} from "./crafting.mjs";
const recipe=RECIPES.find(r=>r.minLevel===1);
test("concurrent crafting retries create exactly one item and debit materials once per account",async()=>{
 const accounts=new Map(),receipts=new Map();let queue=Promise.resolve(),serial=0;
 const store={transaction(identity,fn){const run=queue.then(async()=>{
 const key=identity.subject;
 if(!accounts.has(key))accounts.set(key,{totalXp:0,items:[],materials:{...recipe.cost}});
 return fn({lockState:async()=>({state:accounts.get(key)}),readReceipt:async id=>receipts.get(key+":"+id),saveCraft:async(materials,item)=>{const s=accounts.get(key);accounts.set(key,{...s,materials,items:[...s.items,item]});},insertReceipt:async(id,r)=>receipts.set(key+":"+id,r)});
 });queue=run.catch(()=>{});return run;}};
 const craft=createCraftingService({store,verifySession:async proof=>({provider:"telegram",subject:proof}),newItemId:()=>`12345678-1234-4123-8123-${String(++serial).padStart(12,"0")}`});
 const req={proof:"alice",requestId:"12345678-1234-4123-8123-123456789abc",templateId:recipe.id};
 const results=await Promise.all(Array.from({length:12},()=>craft(req)));
 assert.ok(results.every(r=>r.item.id===results[0].item.id));
 assert.equal(accounts.get("alice").items.length,1);
 assert.ok(Object.values(accounts.get("alice").materials).every(n=>n===0));
 await assert.rejects(craft({...req,templateId:"different"}),/request_conflict/);
 await assert.rejects(craft({...req,requestId:"12345678-1234-4123-8123-123456789abd"}),/craft_unavailable/);
 const bob=await craft({...req,proof:"bob"});
 assert.notEqual(bob.item.id,results[0].item.id);
 assert.equal(accounts.get("alice").items.length,1);
 assert.equal(accounts.get("bob").items.length,1);
});
