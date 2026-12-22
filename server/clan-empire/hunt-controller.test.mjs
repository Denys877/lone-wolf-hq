import test from "node:test";
import assert from "node:assert/strict";
import {createHuntController} from "../../release/clan-empire-preview/hunt-controller.mjs";
test("ambiguous failure retries original request and blocks different enemy",async()=>{
 const calls=[];let ids=0;
 const c=createHuntController({newId:()=>String(++ids),onState:()=>{},client:{hunt:async(...args)=>{calls.push(args);if(calls.length===1)throw Error("service_unavailable");return {victory:true};}}});
 await c.attack("forest_beast");await c.attack("wild_wolf");await c.retry();
 assert.deepEqual(calls,[["forest_beast","1"],["forest_beast","1"]]);
 assert.equal(c.getState().pending,null);assert.equal(c.getState().result.victory,true);
 await c.attack("wild_wolf");assert.deepEqual(calls[2],["wild_wolf","2"]);
});
test("duplicate click and late response after logout cannot overwrite new session",async()=>{
 let finish,calls=0;
 const old=new Promise(r=>finish=r);
 const c=createHuntController({newId:()=>String(calls+1),onState:()=>{},client:{hunt:()=>++calls===1?old:Promise.resolve({victory:false})}});
 const first=c.attack("forest_beast");await c.attack("forest_beast");assert.equal(calls,1);
 c.reset();await c.attack("wild_wolf");finish({victory:true});await first;
 assert.equal(c.getState().result.victory,false);
});
test("definitive rejection clears pending request",async()=>{
 const c=createHuntController({newId:()=>"id",onState:()=>{},client:{hunt:async()=>{throw Error("hunt_unavailable");}}});
 await c.attack("forest_beast");assert.equal(c.getState().pending,null);assert.equal(c.getState().error,"hunt_unavailable");
});
