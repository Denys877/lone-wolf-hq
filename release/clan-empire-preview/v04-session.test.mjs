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
