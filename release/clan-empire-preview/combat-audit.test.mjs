import test from "node:test";
import assert from "node:assert/strict";
import {ENEMIES,resolveHunt} from "./demo-rules/hunt.mjs";
import {BOSSES,resolveBoss} from "./demo-rules/boss.mjs";
import {resetDemo,recoverDemo} from "./demo-hunt.mjs";
import {fightBossDemo} from "./boss-view.mjs";
const strong={strength:900,defense:900,endurance:100};
test("every enemy and boss enforces unlocks, energy and victory rewards",()=>{
 for(const [entries,resolve,cost] of [[ENEMIES,(s,id,b)=>resolveHunt(s,id,0,undefined,b),10],[BOSSES,(s,id,b)=>resolveBoss(s,id,0,b),20]]){
  for(const e of Object.values(entries)){
   const s=resetDemo(e.minLevel,0);
   if(e.minLevel>1)assert.throws(()=>resolve(resetDemo(e.minLevel-1,0),e.id,strong),/unavailable/);
   assert.throws(()=>resolve({...s,energy:cost-1},e.id,strong),/insufficient_energy/);
   const win=resolve(s,e.id,strong);
   assert.equal(win.victory,true,e.id);
   assert.equal(win.xp,e.xp);
   assert.equal(win.state.energy,100-cost);
   assert.equal(win.state.totalXp,s.totalXp+e.xp);
   const loss=resolve({...s,health:1},e.id,{strength:0,defense:0,endurance:0});
   assert.equal(loss.victory,false,e.id);
   assert.equal(loss.xp,0);
   assert.equal(loss.state.health,0);
   assert.equal(loss.state.totalXp,s.totalXp);
   if(cost===20){assert.equal(win.gold,e.gold);assert.equal(loss.gold,0);}
  }
 }
});
test("boss damage resets recovery timestamp even with a partial recovery tick",()=>{
 const now=30000,s={...resetDemo(5,0),health:1};
 const r=fightBossDemo(s,"forest_guardian",now);
 assert.equal(r.victory,false);
 assert.equal(r.state.health,0);
 assert.equal(r.state.healthAt,now);
 assert.equal(r.state.wallet.gold,s.wallet.gold);
 assert.deepEqual(r.state.materials,s.materials);
 assert.equal(r.state.bossAttempts,1);
 assert.equal(r.state.bossWins.forest_guardian,0);
 assert.equal(recoverDemo(r.state,60000).health,0);
 assert.equal(recoverDemo(r.state,90000).health,1);
});
