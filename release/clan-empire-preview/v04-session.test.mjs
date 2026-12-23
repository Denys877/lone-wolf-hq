import test from "node:test";
import assert from "node:assert/strict";
import {createV04Session} from "./v04-session.mjs";
test("session refreshes snapshot and blocks actions after account change",async()=>{
 let gameId="a",calls=0,snapshot;
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 const entry={getState:()=>({phase:"ready",character:{gameId}}),hasSession:()=>true,refresh:async()=>{},
 wallet:{read:async()=>({gold:10})},inventory:{list:async()=>[]},
 v04:Object.fromEntries(["boss","potion","forge","craft","daily"].map(k=>[k,async()=>{calls++;return {ok:true};}]))};
 const s=createV04Session({entry,storage,onSnapshot:v=>snapshot=v,onState(){},newId:()=>"request"});
 await s.refresh();assert.equal(snapshot.character.gameId,"a");
 await s.execute("forge","item");assert.equal(calls,1);
 assert.equal(s.getState().pending,null);
 gameId="b";assert.throws(()=>s.execute("forge","item"),/authentication_required/);
 s.close();assert.throws(()=>s.getState(),/authentication_required/);
});

test("confirmed mutation is not retried when character refresh fails",async()=>{
 let fail=false,calls=0,snapshot;
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 const entry={getState:()=>({phase:"ready",character:{gameId:"a"}}),hasSession:()=>true,
 refresh:async()=>{if(fail)throw Error("service_unavailable");},
 wallet:{read:async()=>({gold:10,crystals:0})},inventory:{list:async()=>({items:[]})},
 v04:Object.fromEntries(["boss","potion","forge","craft","daily"].map(k=>[k,async()=>{calls++;fail=true;return {ok:true};}]))};
 const s=createV04Session({entry,storage,onSnapshot:v=>snapshot=v,onState(){},newId:()=>"request"});
 await s.refresh();
 await s.execute("forge","item");
 assert.equal(s.getState().pending,null);
 assert.equal(s.getState().refreshRequired,true);
 assert.equal(snapshot,null);
 assert.equal(m.size,0);
 await s.retry();assert.equal(calls,1);
 fail=false;await s.refresh();assert.equal(s.getState().refreshRequired,false);
});
