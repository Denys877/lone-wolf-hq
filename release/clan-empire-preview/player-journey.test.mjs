import test from "node:test";
import assert from "node:assert/strict";
import {resetDemo,huntDemo,equipDemo,demoInventory,claimDemo,demoQuests,progression,recoverDemo,buyDemo} from "./demo-hunt.mjs";
import {homeSummary} from "./home-summary.mjs";
test("complete new player journey through loot, gear, quests, level and recovery",()=>{
 const start=Date.UTC(2026,11,23,12);let s=resetDemo(1,start);
 const first=huntDemo(s,0,()=>0,start);assert.equal(first.victory,true);assert.ok(first.lootItemId);s=first.state;
 s=equipDemo(s,first.lootItemId,"equip");assert.equal(homeSummary(s).equipped,1);
 for(let i=0;i<2;i++)s=huntDemo(s,0,()=>0.99,start).state;
 assert.equal(homeSummary(s).claimable,2);s=claimDemo(s,"daily_hunts");s=claimDemo(s,"daily_wins");
 assert.equal(progression(s.totalXp).level,2);assert.equal(s.wallet.gold,75);assert.equal(s.energy,70);
 assert.throws(()=>claimDemo(s,"daily_wins"));assert.throws(()=>buyDemo(s,"weapon_legendary"));
 for(let i=0;i<3;i++)s=huntDemo(s,0,()=>0.99,start).state;
 assert.equal(s.wallet.gold,105);s={...s,wallet:{...s.wallet,gold:155}};s=buyDemo(s,"weapon_common");assert.equal(s.wallet.gold,5);assert.equal(s.items.length,2);
 const purchased=s.items.find(i=>i.templateId==="weapon_common");s=equipDemo(s,purchased.id,"equip");assert.equal(demoInventory(s).bonuses.strength,3);
 s=recoverDemo(s,start+86400000);assert.equal(s.energy,100);assert.equal(s.health,progression(s.totalXp).stats.health);assert.equal(s.wins,6);assert.equal(demoQuests(s)[0].progress,0);assert.equal(demoQuests(s)[2].progress,6);assert.equal(s.wallet.gold,5);
});
test("failed actions leave original state intact",()=>{const s=resetDemo(),before=JSON.stringify(s);assert.throws(()=>huntDemo(s,4));assert.throws(()=>buyDemo(s,"weapon_common"));assert.throws(()=>claimDemo(s,"daily_hunts"));assert.throws(()=>equipDemo(s,"missing","equip"));assert.equal(JSON.stringify(s),before);});
