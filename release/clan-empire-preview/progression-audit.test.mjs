import test from "node:test";
import assert from "node:assert/strict";
import {DEFAULT_RULES,xpThreshold,progression,restoreEnergy,spendEnergy} from "./demo-rules/rules.mjs";
import {ENEMIES} from "./demo-rules/hunt.mjs";
import {resetDemo} from "./demo-hunt.mjs";
test("all 100 level thresholds and stat boundaries",()=>{
  for(let level=1;level<=100;level++){
    const xp=xpThreshold(level),p=progression(xp);
    assert.equal(p.level,level);
    assert.equal(p.xpIntoLevel,0);
    assert.equal(p.stats.health,100+10*(level-1));
    if(level>1)assert.equal(progression(xp-1).level,level-1);
    if(level<100)assert.equal(p.xpToNext,(level<25?100:400)*level);
    else assert.equal(p.xpToNext,null);
  }
  assert.equal(xpThreshold(100),1890000);
  assert.equal(progression(2000000).level,100);
});
test("energy budget and optimistic hunt-only progression baseline",()=>{
  const rules=DEFAULT_RULES;
  let xp=0,hunts=0;
  while(progression(xp).level<100){
    const level=progression(xp).level;
    const best=Math.max(...Object.values(ENEMIES).filter(e=>e.minLevel<=level).map(e=>e.xp));
    assert.ok(best>0);
    xp+=best;hunts++;
    assert.ok(hunts<50000);
  }
  const energy=hunts*rules.costs.hunt;
  const regenDays=Math.max(0,energy-rules.maxEnergy)*rules.regenMs/86400000;
  assert.equal(86400000/rules.regenMs,480);
  assert.ok(regenDays>146);
  assert.ok(regenDays<147);
  let s=resetDemo(1,0);
  for(let i=0;i<10;i++)s={...s,...spendEnergy(s,"hunt",0)};
  assert.equal(s.energy,0);
  assert.throws(()=>spendEnergy(s,"hunt",0),/insufficient_energy/);
  assert.equal(restoreEnergy(s,29*60000).energy,9);
  assert.equal(restoreEnergy(s,30*60000).energy,10);
  assert.equal(restoreEnergy(s,86400000).energy,100);
});
