import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {HEALTH_FULL_MS,healthClock,restoreHealth} from "./health.mjs";
import {progression,xpThreshold} from "./rules.mjs";
import * as shared from "../../release/clan-empire-preview/remedies.mjs";
const s={totalXp:0,health:0,healthAt:0},MIN=60000,at=level=>({...s,totalXp:xpThreshold(level)});
test("a wolf of any level recovers from nothing in exactly a hundred minutes",()=>{
 for(const [level,max] of [[1,100],[5,140],[10,190],[20,290],[30,390],[100,1090]]){
  const w=at(level);assert.equal(progression(w.totalXp).stats.health,max);
  assert.equal(restoreHealth(w,100*MIN-1).health,max-1);assert.deepEqual(restoreHealth(w,100*MIN),{health:max,healthAt:100*MIN});
  assert.equal(healthClock(w,0).fullHealthInMs,100*MIN);assert.equal(restoreHealth(w,50*MIN).health,max/2);
  assert.equal(healthClock({...w,health:max/2},0).fullHealthInMs,50*MIN);
  // Away for half an hour: thirty percent.
  assert.equal(restoreHealth(w,30*MIN).health,Math.floor(max*.3));
 }
});
test("the begun part of a point survives any number of settlements",()=>{
 for(const level of [2,7,30,53]){
  const w=at(level);let now=0,x=w;
  for(let i=0;i<400;i++){now+=7001+i*13;x={...w,...restoreHealth(x,now)};assert.ok(x.healthAt<=now);const once=restoreHealth(w,now).health;assert.ok(once-x.health<=1&&x.health<=once,level+" "+i);}
 }
 assert.deepEqual(restoreHealth(s,90000),{health:1,healthAt:60000});
});
test("recovery is capped, surplus time is discarded and nothing grows at full health",()=>{
 assert.deepEqual(restoreHealth({...s,health:99},180000),{health:100,healthAt:180000});
 assert.deepEqual(restoreHealth({...s,health:100},9e9),{health:100,healthAt:9e9});
});
test("invalid health and future timestamps rejected",()=>{assert.throws(()=>restoreHealth({...s,health:-1},0));assert.throws(()=>restoreHealth({...s,healthAt:1},0));assert.throws(()=>restoreHealth({...s,health:101},0));});
test("the page counts with the numbers of the server",async()=>{
 assert.equal(shared.HEALTH_FULL_MS,HEALTH_FULL_MS);
 assert.equal(await readFile(new URL("./health.mjs",import.meta.url),"utf8"),await readFile(new URL("../../release/clan-empire-preview/demo-rules/health.mjs",import.meta.url),"utf8"));
 for(const level of [1,5,13,30])for(const passed of [0,1,25000,61234,999999]){
  const w={...at(level),health:17},now=40000,c=healthClock(w,now),max=progression(w.totalXp).stats.health;
  const snapshot={character:{health:c.health,maxHealth:max,serverTime:now},wilds:{run:null,mend:c.fullHealthInMs}};
  const shown=shared.healthNow(snapshot,now+passed),real=healthClock(w,now+passed);
  assert.equal(shown.health,real.health);assert.equal(shown.left,real.fullHealthInMs);
  // During a hunt nothing runs.
  assert.deepEqual(shared.healthNow({...snapshot,wilds:{run:{},mend:c.fullHealthInMs}},now+passed),{health:c.health,left:0});
 }
 assert.deepEqual([100,140,190,290,390].map(m=>shared.perMinute(m,"en")),["1","1.4","1.9","2.9","3.9"]);
 assert.equal(shared.countdownText(6000000),"1:40:00");
});
