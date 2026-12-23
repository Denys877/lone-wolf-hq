import test from "node:test";
import assert from "node:assert/strict";
import {achievementSnapshot,ACHIEVEMENT_IDS,TITLE_LEVELS} from "./achievements.mjs";
import {xpThreshold} from "./rules.mjs";
test("all 100 levels use correct title tier and achievement boundaries",()=>{
 for(let level=1;level<=100;level++){
 const s=achievementSnapshot({totalXp:xpThreshold(level),wins:0,everEquipped:false});
 const tier=TITLE_LEVELS.filter(n=>n<=level).length;
 assert.equal(s.level,level);assert.equal(s.titleTier,tier);assert.equal(s.nextTitleLevel,TITLE_LEVELS[tier]??null);
 assert.deepEqual(s.unlocked,[10,25,50,100].filter(n=>n<=level).map(n=>"level_"+n));
 }
});
test("victory thresholds and historical equipment remain independent of current inventory",()=>{
 for(const wins of [0,1,9,10,99,100,101]){
 const s=achievementSnapshot({totalXp:0,wins,everEquipped:true,items:[]});
 assert.equal(s.unlocked.includes("first_win"),wins>=1);
 assert.equal(s.unlocked.includes("ten_wins"),wins>=10);
 assert.equal(s.unlocked.includes("hundred_wins"),wins>=100);
 assert.ok(s.unlocked.includes("first_equipment"));
 }
 assert.deepEqual(achievementSnapshot({totalXp:xpThreshold(100),wins:100,everEquipped:true}).unlocked,ACHIEVEMENT_IDS);
});
test("reject malformed persisted counters",()=>{
 for(const wins of [-1,0.5,NaN,Infinity,"100"])assert.throws(()=>achievementSnapshot({totalXp:0,wins,everEquipped:false}),/invalid_achievement_state/);
 assert.throws(()=>achievementSnapshot({totalXp:0,wins:0,everEquipped:"true"}),/invalid_achievement_state/);
});
