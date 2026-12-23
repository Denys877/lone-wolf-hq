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

test("two tabs serialize journal edits and a stale retry cannot recreate a completed operation",async()=>{
 const {storage}=setup(),calls=[],names=[];
 let tail=Promise.resolve();
 const locks={request(key,options,edit){
  names.push(key);assert.equal(options.mode,"exclusive");
  const task=tail.then(edit);
  tail=task.catch(()=>{});
  return task;
 }};
 function tab(id){
  const journal=createPendingOperation({storage,gameId:"shared",locks});
  const action=async(...args)=>{calls.push(args);if(calls.length===1)throw Error("offline");return {ok:true};};
  const client=Object.fromEntries(["boss","potion","craft","forge","daily"].map(k=>[k,action]));
  return createV04Controller({journal,client,remote:{mutate:f=>f(),refresh:async()=>({}),clear(){}},newId:()=>id,onState(){}});
 }
 const a=tab("a"),b=tab("b");
 await Promise.all([a.execute("forge","item"),assert.rejects(b.execute("craft","weapon_common"),/action_pending/)]);
 assert.equal(b.getState().refreshRequired,true);
 await b.refresh();
 assert.equal(b.getState().pending.requestId,"a");
 const stale=tab("stale");await stale.refresh();
 await b.retry();
 await assert.rejects(stale.retry(),/action_pending/);
 await stale.refresh();assert.equal(stale.getState().pending,null);
 await a.refresh();
 assert.equal(a.getState().pending,null);
 assert.deepEqual(calls,[["item","a"],["item","a"]]);
 assert.ok(names.length>=4&&new Set(names).size===1);
});

test("logout while waiting for the account lock cancels dispatch and journal writes",async()=>{
 const {storage}=setup();
 let release;
 const locks={request:(_key,_options,edit)=>new Promise(resolve=>{release=()=>resolve(edit());})};
 const journal=createPendingOperation({storage,gameId:"logout",locks});
 const action=async()=>assert.fail("unexpected action");
 const client=Object.fromEntries(["boss","potion","craft","forge","daily"].map(k=>[k,action]));
 const c=createV04Controller({journal,client,remote:{mutate:f=>f(),refresh:async()=>({}),clear(){}},onState(){}});
 const task=c.execute("daily");
 c.reset();release();await task;
 assert.equal(journal.read(),null);
 assert.equal(c.getState().busy,false);
});
