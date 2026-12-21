import test from "node:test";
import assert from "node:assert/strict";
import {resolveHuntCycle} from "./hunt-cycle.mjs";
const s={totalXp:0,health:100,healthAt:0,energy:100,energyAt:0};
test("successful hunt resets recovery clock after damage",()=>{const r=resolveHuntCycle(s,"forest_beast",60000);assert.equal(r.state.healthAt,60000);assert.equal(r.state.energy,90);assert.equal(r.state.totalXp,20);assert.ok(r.state.health<100);});
test("zero health blocks hunt before recovery",()=>assert.throws(()=>resolveHuntCycle({...s,health:0},"forest_beast",59999),/character_recovering/));
test("offline recovery permits hunt",()=>{const r=resolveHuntCycle({...s,health:0},"forest_beast",6000000);assert.equal(r.victory,true);assert.equal(r.state.totalXp,20);});
test("energy recovery occurs in same cycle",()=>{const r=resolveHuntCycle({...s,energy:0},"forest_beast",3000000);assert.equal(r.state.energy,0);});
