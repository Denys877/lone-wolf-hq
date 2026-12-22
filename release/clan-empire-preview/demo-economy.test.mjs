import test from "node:test";
import assert from "node:assert/strict";
import {resetDemo,huntDemo,buyDemo,claimDemo,demoQuests,equipDemo,demoInventory} from "./demo-hunt.mjs";
test("hunt, quest, purchase, equip and reset",()=>{let s=resetDemo();assert.throws(()=>buyDemo(s,"weapon_common"));for(let i=0;i<3;i++)s=huntDemo(s,0,()=>0.99).state;assert.equal(s.wallet.gold,40);assert.equal(demoQuests(s)[0].complete,true);s=claimDemo(s,"daily_hunts");s=claimDemo(s,"daily_wins");assert.throws(()=>claimDemo(s,"daily_wins"));assert.equal(s.wallet.gold,75);for(let i=0;i<3;i++)s=huntDemo(s,0,()=>0.99).state;s=buyDemo(s,"weapon_common");assert.equal(s.wallet.gold,5);s=equipDemo(s,s.items[0].id,"equip");assert.equal(demoInventory(s).bonuses.strength,3);assert.equal(resetDemo().wallet.gold,10);});
