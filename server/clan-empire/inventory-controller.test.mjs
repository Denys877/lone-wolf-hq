import test from "node:test";
import assert from "node:assert/strict";
import {createInventoryController} from "../../release/clan-empire-preview/inventory-controller.mjs";
const snapshot=equipped=>({items:[{id:"a",equipped}],bonuses:{}});
test("duplicate click sends only one change",async()=>{
 let resolve,calls=0;
 const pending=new Promise(r=>resolve=r);
 const c=createInventoryController({client:{list:async()=>snapshot(false),change:()=>{calls++;return pending;}},onState:()=>{}});
 await c.load();const a=c.change("a","equip");await c.change("a","equip");assert.equal(calls,1);resolve(snapshot(true));await a;assert.equal(c.getState().inventory.items[0].equipped,true);
});
test("logout discards pending inventory response",async()=>{
 let resolve;const pending=new Promise(r=>resolve=r);
 const c=createInventoryController({client:{list:()=>pending,change:async()=>{}},onState:()=>{}});
 const a=c.load();c.reset();resolve(snapshot(false));await a;assert.equal(c.getState().inventory,null);
});
test("failed mutation clears stale snapshot",async()=>{
 const c=createInventoryController({client:{list:async()=>snapshot(false),change:async()=>{throw Error("network");}},onState:()=>{}});
 await c.load();await c.change("a","equip");assert.equal(c.getState().error,true);assert.equal(c.getState().inventory,null);await c.load();assert.equal(c.getState().error,false);
});

test("late equipment mutation cannot overwrite next account stats",async()=>{
 let finish,account=1;
 const pending=new Promise(r=>finish=r);
 const snap=(strength,equipped)=>({...snapshot(equipped),stats:{strength}});
 const c=createInventoryController({client:{list:async()=>snap(account===1?10:50,false),change:()=>pending},onState:()=>{}});
 await c.load();
 const old=c.change("a","equip");
 c.reset();account=2;await c.load();
 finish(snap(13,true));await old;
 assert.equal(c.getState().inventory.stats.strength,50);
 assert.equal(c.getState().inventory.items[0].equipped,false);
});
