import test from "node:test";
import assert from "node:assert/strict";
import {buyPotion,usePotion} from "./potions.mjs";
const base={totalXp:0,health:90,healthAt:0,energy:90,energyAt:0,wallet:{gold:1000,crystals:0},potions:{health:0,energy:0}};
test("purchase and consume both potions with capped recovery",()=>{
 for(const [id,cost] of [["health",100],["energy",200]]){
 const bought=buyPotion(base,id);assert.equal(bought.wallet.gold,1000-cost);
 const used=usePotion(bought,id,0);assert.equal(used[id],100);assert.equal(used.potions[id],0);
 assert.throws(()=>usePotion(used,id,0),/potion_unavailable/);
 }
});
test("reject full stock, insufficient gold, full health and invalid stock",()=>{
 assert.throws(()=>buyPotion({...base,potions:{health:10}},"health"),/potion_limit/);
 assert.throws(()=>buyPotion({...base,wallet:{gold:99,crystals:0}},"health"),/insufficient_gold/);
 assert.throws(()=>usePotion({...base,health:100,potions:{health:1}},"health",0),/already_full/);
 assert.throws(()=>buyPotion({...base,potions:{health:-1}},"health"),/invalid_stock/);
});

test("recovery scales with character max health and configured energy maximum",()=>{
 const high={...base,totalXp:1000,health:1,energy:1,potions:{health:1,energy:1}};
 assert.equal(usePotion(high,"health",0).health,71);
 assert.equal(usePotion(high,"energy",0).energy,51);
});
import {xpThreshold,progression} from "./rules.mjs";
import {REMEDIES,REMEDY_IDS,POTION_IDS} from "../../release/clan-empire-preview/remedies.mjs";
import {POTIONS} from "./potions.mjs";
test("the five healing potions follow the agreed table",()=>{
 assert.deepEqual(REMEDY_IDS.map(id=>{const {heal,gold,level}=REMEDIES[id];return [id.slice(7),heal,gold,level];}),[["small",25,50,1],["medium",60,120,5],["large",120,240,10],["great",200,400,20],["imperial",300,600,25]]);
 assert.deepEqual(Object.keys(POTIONS),[...POTION_IDS]);
 for(const id of REMEDY_IDS){
  const {gold,level}=REMEDIES[id],at=l=>({...base,totalXp:xpThreshold(l)});
  if(level>1)assert.throws(()=>buyPotion(at(level-1),id),/potion_unavailable/);
  const b=buyPotion(at(level),id);assert.equal(b.wallet.gold,1000-gold);assert.equal(b.potions[id],1);
  assert.equal(buyPotion(at(60),id).potions[id],1);
 }
});
test("a healing potion gives its points, never above the maximum, and keeps the begun point",()=>{
 const w={...base,totalXp:xpThreshold(10),health:100,potions:{health_large:1,health_medium:2}};
 assert.equal(progression(w.totalXp).stats.health,190);
 assert.deepEqual([usePotion(w,"health_large",0).health,usePotion(w,"health_large",0).potions.health_large],[190,0]);
 const near=usePotion({...w,health:170},"health_medium",0);assert.equal(near.health,190);assert.equal(near.potions.health_medium,1);
 const part=usePotion({...w,health:20},"health_medium",100000);assert.equal(part.health,81);assert.equal(part.healthAt,60000);
 assert.throws(()=>usePotion({...w,health:190},"health_medium",0),/already_full/);
 // The wolf became whole by itself while the page still showed wounds.
 assert.throws(()=>usePotion({...w,health:189},"health_medium",60000),/already_full/);
});
