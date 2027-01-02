import test from "node:test";
import assert from "node:assert/strict";
import {progression,xpThreshold,DEFAULT_RULES} from "./rules.mjs";
import {ENEMIES,resolveHunt} from "./hunt.mjs";
test("all 100 level thresholds are reachable and strictly increasing",()=>{for(let l=1;l<=100;l++){const xp=xpThreshold(l);assert.equal(progression(xp).level,l);if(l>1)assert.equal(progression(xp-1).level,l-1);}assert.equal(xpThreshold(100),1890000);});
test("from level 25 on a level costs four times as much, before it nothing changes",()=>{for(let l=1;l<100;l++)assert.equal(xpThreshold(l+1)-xpThreshold(l),(l<25?100:400)*l);assert.equal(xpThreshold(25),30000);});
test("each territory can be defeated at its unlock level with full health and base stats",()=>{for(const e of Object.values(ENEMIES)){const totalXp=xpThreshold(e.minLevel);const r=resolveHunt({totalXp,health:progression(totalXp).stats.health,energy:100,energyAt:0},e.id,0);assert.equal(r.victory,true,e.id);assert.equal(r.state.energy,90);}});
