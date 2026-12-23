import test from "node:test";
import assert from "node:assert/strict";
import {createV04Controller} from "./v04-controller.mjs";
import {createPendingOperation} from "./pending-operation.mjs";
function setup(){
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 const journal=createPendingOperation({storage,gameId:"player"});
 const calls=[];let fail=true;
 const action=async(...args)=>{calls.push(args);if(fail)throw Error("service_unavailable");return {ok:true};};
 const client=Object.fromEntries(["boss","potion","forge","craft","daily"].map(k=>[k,action]));
 const remote={mutate:fn=>fn(),refresh:async()=>({}),clear(){}};
 const create=()=>createV04Controller({client,remote,journal,onState(){},newId:()=>"request-1"});
 return {create,journal,calls,storage,recover:()=>{fail=false;}};
}
test("restart preserves request ID until successful retry",async()=>{
 const s=setup();await s.create().execute("forge","item");
 const c=s.create();assert.equal(c.getState().refreshRequired,true);
 assert.equal(c.getState().pending.requestId,"request-1");
 await c.retry();assert.equal(s.calls.length,1);
 s.recover();await c.refresh();await c.retry();
 assert.deepEqual(s.calls,[["item","request-1"],["item","request-1"]]);
 assert.equal(s.journal.read(),null);
});
test("storage failure prevents dispatch",async()=>{
 const s=setup(),c=s.create();s.storage.setItem=()=>{throw Error("quota");};
 await assert.rejects(c.execute("forge","item"),/quota/);
 assert.equal(s.calls.length,0);
});
test("logout remains possible if storage becomes unavailable after dispatch",async()=>{
 const s=setup(),c=s.create();
 await c.execute("forge","item");
 s.storage.getItem=()=>{throw Error("storage_unavailable");};
 c.reset();
 assert.equal(c.getState().pending.requestId,"request-1");
 assert.equal(c.getState().refreshRequired,true);
});
