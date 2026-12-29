import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {CALM_HOURS} from "./guide-view.mjs";
import {MOVE_CALM} from "../../server/clan-empire/prices.mjs";
// The rules quote the numbers of the game itself, so they cannot grow old.
test("the rules stand in every language and carry no numbers of their own",async()=>{
 const text=await readFile(new URL("./guide-view.mjs",import.meta.url),"utf8"),laws=[...text.matchAll(/laws:\[([\s\S]*?)\]\],/g)].map(m=>m[1]);
 assert.equal(laws.length,3);assert.equal((text.match(/ aim:\[/g)??[]).length,3);
 const used=laws.map(l=>[...l.matchAll(/\$\{([^}]+)\}/g)].map(m=>m[1]));assert.ok(used[0].length>12);
 for(const l of laws){assert.equal((l.match(/^ {3}\[/gm)??[]).length,15);assert.ok(!/\d/.test(l.replace(/\$\{[^}]+\}/g,"")));}
 assert.equal(CALM_HOURS*3600000,MOVE_CALM);
 assert.deepEqual(used[1],used[0]);assert.deepEqual(used[2],used[0]);
});

import {raidExample as ex} from "./guide-view.mjs";
import {applyStrikes} from "../../server/clan-empire/lair/strikes.mjs";
import {newLair,WOOD_CAP} from "../../server/clan-empire/lair/rules.mjs";
import {emptyArmy} from "../../server/clan-empire/lair/army.mjs";
import {strikeLoad} from "./map-world.mjs";
test("the raid example matches the server with and without a tight load",()=>{
 const s={...newLair(1),map:{home:15},army:emptyArmy(),wood:ex.wood};
 s.levels.store=WOOD_CAP.indexOf(ex.capacity)+1;
 const loot=carry=>{
  const strike={units:{scout:3,guard:0,fang:0},there:1,attack:100,roll:0,carry,plunder:true};
  const {gold,wood}=applyStrikes(s,[{name:"A",strike}],1,ex.gold).map.log[0];
  return [gold,wood];
 };
 assert.deepEqual(loot(1000),[ex.maxGold,ex.maxWood]);
 assert.deepEqual(loot(ex.load/strikeLoad(1)),[ex.take,ex.take]);
});
