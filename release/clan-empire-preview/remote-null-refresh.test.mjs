import test from "node:test";
import assert from "node:assert/strict";
import {createRemoteState} from "./remote-state.mjs";
test("committed action with missing character requires refresh",async()=>{
 let character={gameId:"a"},calls=0;
 const remote=createRemoteState({character:{read:async()=>character},wallet:{read:async()=>({gold:1})},inventory:{list:async()=>[]},onChange(){}});
 await remote.refresh();
 await assert.rejects(remote.mutate(async()=>{calls++;character=null;return {ok:true};}),/action_completed_refresh_required/);
 assert.equal(calls,1);
 assert.equal(remote.getSnapshot(),null);
});
