import test from "node:test";
import assert from "node:assert/strict";
import {createQuestController} from "../../release/clan-empire-preview/quest-controller.mjs";
const q={id:"daily_hunts",complete:true,claimed:false};
test("single flight claim refreshes authoritative progress",async()=>{
 let claims=0,resolve;const pending=new Promise(r=>resolve=r);
 const c=createQuestController({client:{list:async()=>[{...q,claimed:claims>0}],claim:async()=>{claims++;await pending;}},onState:()=>{}});
 await c.load();const a=c.claim(q.id);await c.claim(q.id);assert.equal(claims,1);resolve();await a;assert.equal(c.getState().quests[0].claimed,true);await c.claim(q.id);assert.equal(claims,1);
});
test("logout discards delayed list",async()=>{
 let resolve;const pending=new Promise(r=>resolve=r);
 const c=createQuestController({client:{list:()=>pending,claim:async()=>{}},onState:()=>{}});
 const a=c.load();c.reset();resolve([q]);await a;assert.deepEqual(c.getState(),{quests:[],busy:false,error:false});
});
test("failed claim clears stale progress and blocks retries until refresh",async()=>{
 let claims=0;const c=createQuestController({client:{list:async()=>[q],claim:async()=>{claims++;throw Error("network");}},onState:()=>{}});
 await c.load();await c.claim(q.id);assert.equal(c.getState().error,true);await c.claim(q.id);assert.equal(claims,1);await c.load();assert.equal(c.getState().error,false);
});
