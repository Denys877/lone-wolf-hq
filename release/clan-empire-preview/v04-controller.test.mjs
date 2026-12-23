import test from "node:test";
import assert from "node:assert/strict";
import {createV04Controller} from "./v04-controller.mjs";
const noop=async()=>({ok:true});
function fixture(overrides={},remoteOverrides={}){
 const changes=[];
 const controller=createV04Controller({client:{boss:noop,potion:noop,forge:noop,craft:noop,daily:noop,...overrides},remote:{mutate:fn=>fn(),refresh:async()=>({character:{level:1}}),clear:()=>{},...remoteOverrides},onState:s=>changes.push(s),newId:()=>"stable-id"});
 return {controller,changes};
}
test("ambiguous failure retains ID and blocks other actions until refresh",async()=>{
 const calls=[];const {controller:c}=fixture({boss:async(...args)=>{calls.push(args);if(calls.length===1)throw Error("service_unavailable");return {victory:true};}});
 await c.execute("boss","forest_guardian");
 assert.equal(c.getState().pending.requestId,"stable-id");
 assert.equal(c.getState().refreshRequired,true);
 await c.retry();assert.equal(calls.length,1);
 await c.refresh();
 await assert.rejects(c.execute("craft","weapon_common"),/action_pending/);
 await c.retry();assert.deepEqual(calls,[["forest_guardian","stable-id"],["forest_guardian","stable-id"]]);
 assert.equal(c.getState().pending,null);assert.equal(c.getState().result.victory,true);
});
test("completed mutation with failed refresh must not retry automatically",async()=>{
 const {controller:c}=fixture({}, {mutate:async fn=>{await fn();throw Error("action_completed_refresh_required");}});
 await c.execute("daily");assert.equal(c.getState().pending,null);assert.equal(c.getState().refreshRequired,true);
 await c.refresh();assert.equal(c.getState().refreshRequired,false);
});
test("logout discards late mutation response",async()=>{
 let resolve;const pending=new Promise(r=>resolve=r);
 const {controller:c}=fixture({forge:()=>pending});
 const action=c.execute("forge","item");c.reset();resolve({upgrade:1});await action;
 assert.equal(c.getState().result,null);assert.equal(c.getState().pending,null);
});

test("confirmed training rejection releases pending operation after refresh",async()=>{
 const {controller:c}=fixture({training:async()=>{throw Error("insufficient_energy");}});
 await c.execute("training");assert.equal(c.getState().pending,null);assert.equal(c.getState().refreshRequired,true);
 await c.refresh();await c.execute("craft","weapon_common");assert.equal(c.getState().result.ok,true);
});

test("confirmed hunt rejection releases pending operation after refresh",async()=>{
 const {controller:c}=fixture({hunt:async()=>{throw Error("hunt_unavailable");}});
 await c.execute("hunt","forest_beast");assert.equal(c.getState().pending,null);assert.equal(c.getState().refreshRequired,true);
 await c.refresh();await c.execute("craft","weapon_common");assert.equal(c.getState().result.ok,true);
});
test("ambiguous hunt failure preserves pending request",async()=>{
 const {controller:c}=fixture({hunt:async()=>{throw Error("service_unavailable");}});
 await c.execute("hunt","forest_beast");assert.equal(c.getState().pending.requestId,"stable-id");
 await c.refresh();await assert.rejects(c.execute("craft","weapon_common"),/action_pending/);
});

test("confirmed purchase rejection releases pending but conflict retains it",async()=>{
 for(const error of ["purchase_rejected","purchase_conflict"]){
 const {controller:c}=fixture({purchase:async()=>{throw Error(error);}});
 await c.execute("purchase","weapon_common");assert.equal(c.getState().pending===null,error==="purchase_rejected");
 await c.refresh();if(error==="purchase_rejected"){await c.execute("craft","weapon_common");assert.equal(c.getState().result.ok,true);}else await assert.rejects(c.execute("craft","weapon_common"),/action_pending/);
 }
});

test("confirmed RPG action rejection releases pending after refresh",async()=>{
 for(const [kind,error,args] of [["forge","upgrade_unavailable",["item"]],["potion","already_full",["health","use"]],["craft","craft_unavailable",["weapon_common"]],["boss","insufficient_energy",["forest_guardian"]]]){
 const {controller:c}=fixture({[kind]:async()=>{throw Error(error);}});
 await c.execute(kind,...args);assert.equal(c.getState().pending,null);assert.equal(c.getState().refreshRequired,true);
 await c.refresh();await c.execute("daily");assert.equal(c.getState().result.ok,true);
 }
});
