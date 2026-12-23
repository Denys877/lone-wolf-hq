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
