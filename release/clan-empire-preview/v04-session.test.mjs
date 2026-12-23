import test from "node:test";
import assert from "node:assert/strict";
import {createV04Session} from "./v04-session.mjs";
test("session refreshes snapshot and blocks actions after account change",async()=>{
 let gameId="a",calls=0,snapshot;
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 const entry={getState:()=>({phase:"ready",character:{gameId}}),hasSession:()=>true,readCharacter:async()=>({gameId}),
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
 readCharacter:async()=>{if(fail)throw Error("service_unavailable");return {gameId:"a"};},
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

test("equipment mutation blocks parallel actions and refreshes inventory",async()=>{
 let equipped=false,release,calls=0,snapshot;
 const wait=new Promise(resolve=>{release=resolve;});
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 const entry={getState:()=>({phase:"ready",character:{gameId:"a"}}),hasSession:()=>true,readCharacter:async()=>({gameId:"a"}),
 wallet:{read:async()=>({gold:10,crystals:0})},
 inventory:{list:async()=>({items:[{id:"item",equipped}]}),change:async(id,action)=>{assert.equal(id,"item");assert.equal(action,"equip");calls++;await wait;equipped=true;return {ok:true};}},
 v04:Object.fromEntries(["boss","potion","forge","craft","daily"].map(k=>[k,async()=>{throw Error("unexpected_action");}]))};
 const s=createV04Session({entry,storage,onSnapshot:v=>snapshot=v,onState(){}});
 await s.refresh();
 assert.equal(s.getState().refreshRequired,false);
 const pending=s.changeEquipment("item","equip");
 pending.catch(()=>{});
 assert.equal(s.getState().busy,true);
 assert.throws(()=>s.execute("forge","item"),/action_pending/);
 await assert.rejects(s.changeEquipment("item","unequip"),/action_pending/);
 release();await pending;
 assert.equal(calls,1);assert.equal(snapshot.inventory.items[0].equipped,true);
 assert.equal(s.getState().busy,false);
});

test("hunt receipt synchronizes level, wallet and loot before equipment change",async()=>{
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 let level=1,gold=10,energy=10,items=[],snapshot,calls=0;
 const character=()=>({gameId:"a",level,energy});
 const entry={getState:()=>({phase:"ready",character:character()}),hasSession:()=>true,readCharacter:async()=>character(),
 wallet:{read:async()=>({gold})},inventory:{list:async()=>({items:items.map(i=>({...i}))}),change:async(id,action)=>{assert.equal(id,"loot");assert.equal(action,"equip");items[0].equipped=true;return {ok:true};}},
 hunt:{hunt:async(enemy,id)=>{assert.equal(enemy,"forest_beast");assert.equal(id,"hunt-id");calls++;level=2;gold+=15;energy-=2;items=[{id:"loot",equipped:false}];return {enemyId:enemy,victory:true,xp:25,level,reward:{gold:15,crystals:0},lootItemId:"loot",rounds:[]};}},
 v04:Object.fromEntries(["boss","potion","forge","craft","daily"].map(k=>[k,async()=>{throw Error("unexpected_action");}]))};
 const s=createV04Session({entry,storage,onSnapshot:v=>snapshot=v,onState(){},newId:()=>"hunt-id"});
 await s.refresh();await s.execute("hunt","forest_beast");
 assert.equal(calls,1);assert.equal(snapshot.character.level,2);assert.equal(snapshot.character.energy,8);assert.equal(snapshot.wallet.gold,25);assert.equal(snapshot.inventory.items[0].id,"loot");assert.equal(s.getState().result.victory,true);assert.equal(m.size,0);
 await s.changeEquipment("loot","equip");assert.equal(snapshot.inventory.items[0].equipped,true);assert.equal(calls,1);
});

test("purchase survives lost response and restart without duplicate debit",async()=>{
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 let gold=100,items=[],snapshot,calls=0;const receipts=new Map();
 const entry={getState:()=>({phase:"ready",character:{gameId:"buyer"}}),hasSession:()=>true,readCharacter:async()=>({gameId:"buyer",level:1}),
 wallet:{read:async()=>({gold})},inventory:{list:async()=>({items:[...items]})},
 shop:{purchase:async(template,id)=>{calls++;assert.equal(template,"weapon_common");assert.equal(id,"purchase-id");if(receipts.has(id))return receipts.get(id);gold-=30;items.push({id:"item",templateId:template});receipts.set(id,{itemId:"item",goldPaid:30,goldAfter:gold});throw Error("service_unavailable");}},
 v04:Object.fromEntries(["boss","potion","forge","craft","daily"].map(k=>[k,async()=>{throw Error("unexpected_action");}]))};
 const open=()=>createV04Session({entry,storage,onSnapshot:v=>snapshot=v,onState(){},newId:()=>"purchase-id"});
 let s=open();await s.refresh();await s.execute("purchase","weapon_common");assert.equal(s.getState().pending.requestId,"purchase-id");assert.equal(gold,70);s.close();
 s=open();assert.equal(s.getState().refreshRequired,true);await s.refresh();await s.retry();
 assert.equal(calls,2);assert.equal(snapshot.wallet.gold,70);assert.equal(snapshot.inventory.items.length,1);assert.equal(s.getState().pending,null);assert.equal(m.size,0);
});

test("training survives lost response and restart without duplicate XP or energy debit",async()=>{
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 let xp=0,energy=100,calls=0,snapshot;const receipts=new Map();
 const character=()=>({gameId:"trainee",level:1,totalXp:xp,energy});
 const entry={getState:()=>({phase:"ready",character:character()}),hasSession:()=>true,readCharacter:async()=>character(),wallet:{read:async()=>({gold:0})},inventory:{list:async()=>({items:[]})},
 training:{train:async id=>{calls++;assert.equal(id,"training-id");if(receipts.has(id))return receipts.get(id);xp+=5;energy-=5;receipts.set(id,{xp:5,level:1,energy});throw Error("service_unavailable");}},
 v04:Object.fromEntries(["boss","potion","forge","craft","daily"].map(k=>[k,async()=>{throw Error("unexpected_action");}]))};
 const open=()=>createV04Session({entry,storage,onSnapshot:v=>snapshot=v,onState(){},newId:()=>"training-id"});
 let s=open();await s.refresh();await s.execute("training");assert.equal(s.getState().pending.requestId,"training-id");s.close();
 s=open();await s.refresh();await s.retry();assert.equal(calls,2);assert.equal(snapshot.character.totalXp,5);assert.equal(snapshot.character.energy,95);assert.equal(s.getState().pending,null);assert.equal(m.size,0);
});
