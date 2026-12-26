import test from "node:test";
import assert from "node:assert/strict";
import {createPresence,ONLINE_MS} from "./presence.mjs";
import {mountPresence,PING_MS} from "../../release/clan-empire-preview/presence.mjs";
test("players count once, leave at once on exit and fade when silent",async()=>{
 let t=1e6;const who={a1:"7",a2:"7",b:"8"};
 const p=createPresence({now:()=>t,verifySession:async x=>{if(!who[x])throw Error("invalid_credentials");return {subject:who[x]};}});
 assert.deepEqual(await p.ping({proof:"a1"}),{online:1});
 assert.deepEqual(await p.ping({proof:"a2"}),{online:1});
 assert.deepEqual(await p.ping({proof:"b"}),{online:2});
 await assert.rejects(p.ping({proof:"x"}),/invalid_credentials/);
 p.leave("b");assert.equal((await p.ping({proof:"a1"})).online,1);
 await p.ping({proof:"b"});t+=ONLINE_MS+1;assert.equal((await p.ping({proof:"a1"})).online,1);
 assert.ok(ONLINE_MS>2*PING_MS,"one lost request must not drop a player");
});
test("the page asks only while visible and never shows a stale number",async t=>{
 t.mock.timers.enable({apis:["setInterval","Date"],now:1e9});
 const root={hidden:false,textContent:""},on={},doc={hidden:false,addEventListener:(k,f)=>{on[k]=f;},removeEventListener:k=>{delete on[k];}};
 let calls=0,reply=async()=>({online:3});const flush=()=>new Promise(r=>setImmediate(r));
 const v=mountPresence({doc,root,language:"ru",ping:()=>{calls++;return reply();}});await flush();
 assert.equal(root.textContent,"🟢 Сейчас в игре: 3");assert.equal(root.hidden,false);
 v.setLanguage("en");assert.equal(root.textContent,"🟢 Playing now: 3");
 on.visibilitychange();await flush();assert.equal(calls,1);
 doc.hidden=true;t.mock.timers.tick(PING_MS*3);await flush();assert.equal(calls,1);
 doc.hidden=false;on.visibilitychange();await flush();assert.equal(calls,2);
 reply=async()=>{throw Error("service_unavailable");};t.mock.timers.tick(PING_MS);await flush();assert.equal(root.hidden,true);
 v.close();t.mock.timers.tick(PING_MS*2);await flush();assert.equal(calls,3);assert.deepEqual(on,{});
});
