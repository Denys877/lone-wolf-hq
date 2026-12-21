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
