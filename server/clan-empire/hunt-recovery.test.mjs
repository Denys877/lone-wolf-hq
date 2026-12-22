import test from "node:test";
import assert from "node:assert/strict";
import {createPendingHuntStorage} from "../../release/clan-empire-preview/hunt-pending.mjs";
import {createHuntController} from "../../release/clan-empire-preview/hunt-controller.mjs";
const id="12345678-1234-4123-8123-123456789abc";
test("restart recovers original request without exposing it to another account",async()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const pendingStorage=createPendingHuntStorage(storage,"player-a");
 const calls=[];
 const first=createHuntController({pendingStorage,newId:()=>id,onState:()=>{},client:{hunt:async(...args)=>{calls.push(args);throw Error("service_unavailable");}}});
 await first.attack("forest_beast");first.reset();
 assert.equal(createPendingHuntStorage(storage,"player-b").read(),null);
 const second=createHuntController({pendingStorage,newId:()=>assert.fail("must reuse request"),onState:()=>{},client:{hunt:async(...args)=>{calls.push(args);return {victory:true};}}});
 assert.equal(second.getState().pending.requestId,id);
 await second.retry();assert.deepEqual(calls,[["forest_beast",id],["forest_beast",id]]);assert.equal(pendingStorage.read(),null);
});
test("storage failure prevents sending an untracked battle",async()=>{
 const c=createHuntController({pendingStorage:{read:()=>null,write:()=>{throw Error("quota");}},newId:()=>id,onState:()=>{},client:{hunt:async()=>assert.fail("must not send")}});
 await c.attack("forest_beast");assert.equal(c.getState().error,"storage_unavailable");
});
