import test from "node:test";
import assert from "node:assert/strict";
import {buyPotion,usePotion} from "./potions.mjs";
const base={totalXp:0,health:90,healthAt:0,energy:90,energyAt:0,wallet:{gold:1000,crystals:0},potions:{health:0,energy:0}};
test("purchase and consume both potions with capped recovery",()=>{
 for(const [id,cost] of [["health",50],["energy",100]]){
 const bought=buyPotion(base,id);assert.equal(bought.wallet.gold,1000-cost);
 const used=usePotion(bought,id,0);assert.equal(used[id],100);assert.equal(used.potions[id],0);
 assert.throws(()=>usePotion(used,id,0),/potion_unavailable/);
 }
});
test("reject full stock, insufficient gold, full health and invalid stock",()=>{
 assert.throws(()=>buyPotion({...base,potions:{health:10}},"health"),/potion_limit/);
 assert.throws(()=>buyPotion({...base,wallet:{gold:49,crystals:0}},"health"),/insufficient_or_overflow/);
 assert.throws(()=>usePotion({...base,health:100,potions:{health:1}},"health",0),/already_full/);
 assert.throws(()=>buyPotion({...base,potions:{health:-1}},"health"),/invalid_stock/);
});
