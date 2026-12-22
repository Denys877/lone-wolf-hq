import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
for(const name of ["rules","combat-stats","hunt","health","hunt-cycle","economy","quests","inventory","equipment","item-catalog","loot"])test("demo matches server: "+name,()=>{const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");assert.equal(read("./demo-rules/"+name+".mjs"),read("../../server/clan-empire/"+name+".mjs"));});
