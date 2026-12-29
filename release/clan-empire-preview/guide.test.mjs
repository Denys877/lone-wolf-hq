import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {CALM_HOURS,MEND} from "./guide-view.mjs";
import {MOVE_CALM} from "../../server/clan-empire/prices.mjs";
import {HEALTH_REGEN_MS} from "../../server/clan-empire/health.mjs";
import {DEFAULT_RULES} from "../../server/clan-empire/rules.mjs";
import {POTIONS} from "../../server/clan-empire/potions.mjs";
import {REST_COOLDOWN,REST_PERCENT} from "../../server/clan-empire/lair/rules.mjs";
// The rules quote the numbers of the game itself, so they cannot grow old.
test("the rules stand in every language and carry no numbers of their own",async()=>{
 const text=await readFile(new URL("./guide-view.mjs",import.meta.url),"utf8"),laws=[...text.matchAll(/laws:\[([\s\S]*?)\]\],/g)].map(m=>m[1]);
 assert.equal(laws.length,3);assert.equal((text.match(/ aim:\[/g)??[]).length,3);
 const used=laws.map(l=>[...l.matchAll(/\$\{([^}]+)\}/g)].map(m=>m[1]));assert.ok(used[0].length>12);
 for(const l of laws){assert.equal((l.match(/^ {3}\[/gm)??[]).length,15);assert.ok(!/\d/.test(l.replace(/\$\{[^}]+\}/g,"")));}
 assert.equal(CALM_HOURS*3600000,MOVE_CALM);
 assert.deepEqual(MEND,{health:HEALTH_REGEN_MS/60000,energy:DEFAULT_RULES.regenMs/60000,rest:[REST_PERCENT[0],REST_PERCENT.at(-1)],again:REST_COOLDOWN/3600000,potion:POTIONS.health.percent});
 assert.equal(POTIONS.energy.percent,MEND.potion);
 assert.deepEqual(used[1],used[0]);assert.deepEqual(used[2],used[0]);
});
