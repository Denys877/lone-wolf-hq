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

test("unreadable journal keeps startup read-only and restores the original ID after refresh",async()=>{
 const s=setup();
 await s.create().execute("forge","item");
 const read=s.storage.getItem;
 for(const [getItem,error] of [[()=>"{","invalid_pending_operation"],[()=>{throw Error("private diagnostic");},"storage_unavailable"]]){
  s.storage.getItem=getItem;
  const c=s.create();
  assert.equal(c.getState().error,error);
  await c.refresh();
  assert.equal(c.getState().refreshRequired,true);
  await c.execute("craft","ring_common");
  assert.equal(s.calls.length,1);
  s.storage.getItem=read;
  await c.refresh();
  assert.equal(c.getState().pending.requestId,"request-1");
 }
});

test("silent write failure prevents dispatch and failed deletion preserves replay",async()=>{
 const s=setup(),c=s.create(),write=s.storage.setItem;
 s.storage.setItem=()=>{};
 await assert.rejects(c.execute("forge","item"),/storage_unavailable/);
 assert.equal(s.calls.length,0);
 s.storage.setItem=write;
 s.recover();await c.refresh();
 const remove=s.storage.removeItem;
 s.storage.removeItem=()=>{};
 await c.execute("forge","item");
 assert.equal(c.getState().error,"storage_unavailable");
 assert.equal(s.journal.read().requestId,"request-1");
 s.storage.removeItem=remove;
 await c.refresh();await c.retry();
 assert.equal(s.journal.read(),null);
 assert.deepEqual(s.calls,[["item","request-1"],["item","request-1"]]);
});

test("daily retries carry the original operation ID after restart",async()=>{
 const s=setup();
 await s.create().execute("daily");
 assert.equal(s.journal.read().requestId,"request-1");
 const c=s.create();
 s.recover();await c.refresh();await c.retry();
 assert.deepEqual(s.calls,[["request-1"],["request-1"]]);
 assert.equal(s.journal.read(),null);
});

test("legacy daily entry is retired only after refresh without claiming another day",async()=>{
 const s=setup();
 s.journal.save({kind:"daily",requestId:null,args:[]});
 const c=s.create();
 await c.retry();
 assert.ok(s.journal.read());
 await c.refresh();await c.retry();
 assert.equal(s.calls.length,0);
 assert.equal(s.journal.read(),null);
 assert.equal(c.getState().pending,null);
});

test("session replacement while waiting for a journal lock cannot create a stale operation",async()=>{
 const {storage}=setup();
 let release,current=true,calls=0;
 const journal=createPendingOperation({storage,gameId:"replaced",locks:{
  request:(_key,_options,edit)=>new Promise((resolve,reject)=>{
   release=()=>{try{resolve(edit());}catch(e){reject(e);}};
  })
 }});
 const client=Object.fromEntries(["boss","potion","craft","forge","daily"].map(k=>[k,async()=>{calls++;throw Error("offline");}]));
 const controller=createV04Controller({client,journal,remote:{mutate:f=>f(),refresh:async()=>({}),clear(){}},onState(){},
  assertCurrent:()=>{if(!current)throw Error("authentication_required");},newId:()=>"request-stale"});
 const pending=controller.execute("daily");
 current=false;release();
 await assert.rejects(pending,/authentication_required/);
 assert.equal(journal.read(),null);
 assert.equal(calls,0);
 assert.equal(controller.getState().error,"authentication_required");
});

test("cross-renderer stale journals cannot dispatch concurrent mutations with Web Locks",async()=>{
 const {createV04Session}=await import("./v04-session.mjs");
 const held=new Set(),started=Promise.withResolvers(),reply=Promise.withResolvers(),calls=[];
 const mutationLocks={async request(key,options,visit){
  assert.equal(options.ifAvailable,true);assert.equal(options.mode,"exclusive");
  if(held.has(key))return visit(null);
  held.add(key);try{return await visit({name:key});}finally{held.delete(key);}
 }};
 const character={gameId:"shared"};
 function tab(id){
  // Separate maps deliberately emulate a renderer with stale localStorage.
  const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
  const entry={getState:()=>({phase:"ready",character}),hasSession:()=>true,v04:{},
   readCharacter:async()=>character,wallet:{read:async()=>({gold:100,crystals:0})},inventory:{list:async()=>({items:[]}),change:async()=>assert.fail("equipment must not dispatch")},
   shop:{purchase:async(...args)=>{calls.push(args);if(id==="a"){started.resolve();await reply.promise;}return {ok:true};}}};
  return createV04Session({entry,storage,mutationLocks,newId:()=>id,onSnapshot(){},onState(){}});
 }
 const a=tab("a"),b=tab("b");await Promise.all([a.refresh(),b.refresh()]);
 const first=a.execute("purchase","weapon_common");await started.promise;
 await assert.rejects(b.execute("purchase","weapon_common"),/action_pending/);
 assert.equal(b.getState().refreshRequired,true);
 await assert.rejects(b.changeEquipment("item","equip"),/action_pending/);
 await a.retry();assert.deepEqual(calls,[["weapon_common","a"]]);
 reply.resolve();await first;
 assert.equal(held.size,0);assert.equal(a.getState().pending,null);
 await b.refresh();assert.equal(b.getState().refreshRequired,false);
});
