import test from "node:test";
import assert from "node:assert/strict";
import {createRemoteState} from "./remote-state.mjs";
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
test("complete snapshots and mutation refresh use server values",async()=>{
 let gold=10;const changes=[];
 const state=createRemoteState({character:{read:async()=>({level:1})},wallet:{read:async()=>({gold})},inventory:{list:async()=>({items:[]})},onChange:s=>changes.push(s)});
 await state.refresh();assert.equal(state.getSnapshot().wallet.gold,10);
 const receipt=await state.mutate(async()=>{gold=20;return {ok:true};});
 assert.deepEqual(receipt,{ok:true});assert.equal(state.getSnapshot().wallet.gold,20);assert.equal(changes.length,2);
});
test("logout discards delayed snapshot",async()=>{
 const pending=deferred();const changes=[];
 const state=createRemoteState({character:{read:()=>pending.promise},wallet:{read:async()=>({gold:10})},inventory:{list:async()=>({items:[]})},onChange:s=>changes.push(s)});
 const read=state.refresh();state.clear();pending.resolve({level:1});
 assert.equal(await read,null);assert.equal(state.getSnapshot(),null);assert.deepEqual(changes,[null]);
});
test("duplicate actions blocked and failed refresh clears snapshot",async()=>{
 let fail=false;const pending=deferred();
 const state=createRemoteState({character:{read:async()=>({level:1})},wallet:{read:async()=>{if(fail)throw Error("offline");return {gold:10};}},inventory:{list:async()=>({items:[]})},onChange:()=>{}});
 await state.refresh();const first=state.mutate(()=>pending.promise);
 await assert.rejects(state.mutate(async()=>{}),/action_pending/);
 fail=true;pending.resolve({ok:true});
 await assert.rejects(first,/action_completed_refresh_required/);assert.equal(state.getSnapshot(),null);
 await assert.rejects(state.mutate(async()=>{}),/snapshot_required/);
});

test("wallet changes around inventory trigger a bounded read retry and never repeat a mutation",async()=>{
 let gold=100,unstable=false,calls=0,reads=0;
 const changes=[];
 const remote=createRemoteState({
  wallet:{read:async()=>({gold,crystals:0})},character:{read:async()=>({level:1})},
  inventory:{list:async()=>{reads++;if(unstable)gold--;return {items:[]};}},
  onChange:s=>changes.push(s)
 });
 await remote.refresh();
 unstable=true;
 await assert.rejects(remote.mutate(async()=>{calls++;return {};}),/action_completed_refresh_required/);
 assert.equal(calls,1);
 assert.equal(reads,3);
 assert.equal(changes.length,2);
 assert.equal(changes[1],null);
 assert.equal(remote.getSnapshot(),null);
 unstable=false;await remote.refresh();
 assert.equal(remote.getSnapshot().wallet.gold,98);
});

test("logout while checking the second wallet read suppresses a late snapshot",async()=>{
 const pending=deferred(),started=deferred(),changes=[];
 let calls=0;
 const remote=createRemoteState({
  character:{read:async()=>({level:1})},inventory:{list:async()=>[]},
  wallet:{read:async()=>{if(++calls===1)return {gold:100};started.resolve();return pending.promise;}},
  onChange:s=>changes.push(s)
 });
 const refresh=remote.refresh();await started.promise;remote.clear();pending.resolve({gold:100});
 assert.equal(await refresh,null);
 assert.deepEqual(changes,[null]);
});

test("a step inside a wild hunt updates the snapshot without a second read",async()=>{
 let reads=0;const seen=[];
 const run={wild:true,ongoing:true,run:"r1",step:1};
 const remote=createRemoteState({atomicVersion:2,onChange:s=>seen.push(s),atomicRead:async()=>{reads++;return {version:2,character:{},wallet:{},inventory:{},materials:{},potions:{},daily:{},quests:[],achievements:[],wilds:{xp:1,run}};}});
 await remote.refresh();
 await remote.mutate(async()=>({...run,step:2}));
 assert.equal(reads,1);assert.equal(remote.getSnapshot().wilds.run.step,2);assert.equal(remote.getSnapshot().wilds.xp,1);
 await remote.mutate(async()=>({wild:true,outcome:"win",run:"r1",step:3}));
 assert.equal(reads,2);
 await remote.mutate(async()=>({...run,run:"r2",step:2}));
 assert.equal(reads,3);
});
test("a refused command keeps the shown data, any other failure hides it",async()=>{
 const snapshot={version:1,character:{},wallet:{},inventory:{}},seen=[];
 const r=createRemoteState({atomicRead:async()=>snapshot,onChange:s=>seen.push(s)});await r.refresh();
 await assert.rejects(r.mutate(async()=>{throw Object.assign(Error("clan_name_taken"),{refused:true});}),/clan_name_taken/);assert.equal(r.getSnapshot(),snapshot);assert.equal(seen.length,1);
 await assert.rejects(r.mutate(async()=>{throw Error("service_unavailable");}),/service_unavailable/);assert.equal(r.getSnapshot(),null);
});
