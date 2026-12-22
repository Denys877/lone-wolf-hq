import test from "node:test";
import assert from "node:assert/strict";
import {resetDemo,huntDemo,buyDemo,equipDemo,demoInventory,recoverDemo} from "./demo-hunt.mjs";
test("locked territory and insufficient energy",()=>{const s=resetDemo();assert.throws(()=>huntDemo(s,1));assert.throws(()=>huntDemo({...s,energy:0},0));});
test("loot is awarded and equipment affects strength",()=>{const r=huntDemo(resetDemo(),0,()=>0);assert.ok(r.lootItemId);assert.equal(r.state.items.length,1);const s=equipDemo(r.state,r.lootItemId,"equip");assert.equal(demoInventory(s).bonuses.defense,3);});
test("full backpack rejects purchase and loot",()=>{let s={...resetDemo(),wallet:{gold:10000,crystals:0}};for(let i=0;i<20;i++)s=buyDemo(s,"weapon_common");assert.throws(()=>buyDemo(s,"weapon_common"));const r=huntDemo(s,0,()=>0);assert.equal(r.lootItemId,null);assert.equal(r.state.items.length,20);});
test("recovery caps resources",()=>{const s=recoverDemo({...resetDemo(),health:0,energy:0},30000000);assert.equal(s.health,100);assert.equal(s.energy,100);});
