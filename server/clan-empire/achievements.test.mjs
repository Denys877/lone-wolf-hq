import test from "node:test";
import assert from "node:assert/strict";
import {recordLevelChange,ACHIEVEMENT_SQL} from "./achievement-store.mjs";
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
test("level jumps grant only crossed milestones without a synthetic win",async()=>{
 const unlocked=[];
 const query=async(sql,[account,id])=>{
  assert.equal(sql,ACHIEVEMENT_SQL.unlock);
  assert.equal(account,"player");
  unlocked.push(id);
  return [{achievement_id:id}];
 };
 const change={query,accountId:"player",from:9,to:50,source:"quest",id:"daily",enableAchievements:true};
 await recordLevelChange(change);
 assert.deepEqual(unlocked,["level_10","level_25","level_50"]);
 await recordLevelChange({...change,from:50});
 await recordLevelChange({...change,from:25,to:49});
 await recordLevelChange({...change,enableAchievements:false});
 await assert.rejects(recordLevelChange({...change,to:8}),/invalid_level_change/);
 assert.equal(unlocked.length,3);
});
