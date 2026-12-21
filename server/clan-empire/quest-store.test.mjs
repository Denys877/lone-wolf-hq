import test from "node:test";
import assert from "node:assert/strict";
import {createQuestStore,QUEST_SQL} from "./quest-store.mjs";
const identity={provider:"telegram",subject:"123"};
const now=Date.UTC(2026,11,21,12);
function setup(found=true){
 const calls=[];
 const store=createQuestStore({transaction:fn=>fn(async(s,p)=>{
 calls.push([s,p]);
 if(s===QUEST_SQL.account)return found?[{account_id:"account-a"}]:[];
 if(s===QUEST_SQL.time)return [{now_ms:String(now)}];
 if(s===QUEST_SQL.counts)return [{counts:{hunts:3,wins:2}}];
 if(s===QUEST_SQL.claimed)return [{quest_id:"daily_hunts"}];
 if(s===QUEST_SQL.claim)return [{result:{alreadyClaimed:true}}];
 throw Error("unexpected_sql");
 })});
 return {store,calls};
}
test("list resolves verified account and both periods",async()=>{
 const {store,calls}=setup();const rows=await store.list(identity);
 assert.equal(rows.length,4);
 assert.equal(rows[0].claimed,true);assert.equal(rows[0].complete,true);
 assert.equal(rows[2].complete,false);assert.equal(rows[2].claimed,false);
 assert.deepEqual(calls[0],[QUEST_SQL.account,["telegram","123"]]);
 assert.equal(calls.filter(([s])=>s===QUEST_SQL.counts).length,2);
 for(const [s,p] of calls)if(s===QUEST_SQL.counts||s===QUEST_SQL.claimed)assert.equal(p[0],"account-a");
});
test("claim uses resolved account",async()=>{
 const {store,calls}=setup();assert.deepEqual(await store.claim(identity,"daily_hunts"),{alreadyClaimed:true});
 assert.deepEqual(calls[1],[QUEST_SQL.claim,["account-a","daily_hunts"]]);
});
test("missing character cannot read or claim",async()=>{
 const {store,calls}=setup(false);
 await assert.rejects(store.list(identity),/unknown_character/);
 await assert.rejects(store.claim(identity,"daily_hunts"),/unknown_character/);
 assert.ok(calls.every(([s])=>s===QUEST_SQL.account));
});
