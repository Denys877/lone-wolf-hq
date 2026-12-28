import test from "node:test";
import assert from "node:assert/strict";
import {access} from "node:fs/promises";
import {dangerArt,foeArt,placeArt} from "./hunt-art.mjs";
import {ENEMIES} from "./demo-rules/hunt.mjs";
import {BOSSES} from "./demo-rules/boss.mjs";
import {PLACES,TIERS} from "../../server/clan-empire/wilds/animals.mjs";
import {image} from "../../server/clan-empire/render-alpha.mjs";
test("every enemy, boss, danger and place of the hunt has a served picture",async()=>{
 const names=[...Object.keys(ENEMIES).map(foeArt),...Object.keys(BOSSES).map(foeArt),...Object.keys(PLACES).map(placeArt),...TIERS.map(t=>dangerArt(t.id)),"wild","hunt","boss","training"];
 for(const name of new Set(names)){assert.ok(name);const path="assets/hunt/"+name+".webp";assert.ok(image.test(path),path);await access(new URL(path,import.meta.url));}
 assert.equal(foeArt("constructor"),null);assert.equal(placeArt("toString"),null);
});
