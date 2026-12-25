import test from "node:test";
import assert from "node:assert/strict";
import {potionOptions} from "./potion-view.mjs";
const snapshot={character:{health:25,maxHealth:100,energy:100,maxEnergy:100},wallet:{gold:150},potions:{health:1,energy:10}};
test("shop and inventory conditions are distinct and sourced from server snapshot",()=>{
 assert.deepEqual(potionOptions(snapshot,"buy").map(p=>[p.id,p.gold,p.disabled]),[["health",100,false],["energy",200,true]]);
 assert.deepEqual(potionOptions(snapshot,"use").map(p=>[p.id,p.stock,p.disabled]),[["health",1,false],["energy",10,true]]);
 assert.deepEqual(potionOptions(null,"buy"),[]);
});
