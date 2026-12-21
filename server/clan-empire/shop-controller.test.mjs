import test from "node:test";
import assert from "node:assert/strict";
import {createShopController} from "../../release/clan-empire-preview/shop-controller.mjs";
const item={templateId:"weapon_common",minLevel:1,gold:100};
test("ambiguous failure retains ID, blocks other purchase and refreshes on success",async()=>{
 const calls=[];let state,refreshes=0;
 const c=createShopController({client:{catalog:async()=>[item,{...item,templateId:"armor_common"}],purchase:async(...a)=>{calls.push(a);if(calls.length===1)throw Error("offline");}},refresh:async()=>({gold:500-100*refreshes++}),render:s=>state=s,newId:()=>"request"});
 await c.load();
 assert.equal(await c.purchase(item.templateId),false);
 assert.equal(state.pending.requestId,"request");
 assert.equal(await c.purchase("armor_common"),false);
 assert.equal(await c.purchase(item.templateId),true);
 assert.deepEqual(calls,[[item.templateId,"request"],[item.templateId,"request"]]);
 assert.equal(state.pending,null);assert.equal(state.snapshot.gold,400);
});
test("double click is blocked and refresh failure does not retry confirmed purchase",async()=>{
 let resolve,state,calls=0,refreshes=0;
 const c=createShopController({client:{catalog:async()=>[item],purchase:()=>{calls++;return new Promise(r=>resolve=r);}},refresh:async()=>{if(refreshes++)throw Error("offline");return {};},render:s=>state=s,newId:()=>"request"});
 await c.load();const first=c.purchase(item.templateId);
 assert.equal(await c.purchase(item.templateId),false);
 resolve();assert.equal(await first,true);
 assert.equal(calls,1);assert.equal(state.pending,null);assert.equal(state.error,"refresh_required");
});
