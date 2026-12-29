import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
// The rules quote the numbers of the game itself, so they cannot grow old.
test("the rules stand in every language and carry no numbers of their own",async()=>{
 const text=await readFile(new URL("./guide-view.mjs",import.meta.url),"utf8"),laws=[...text.matchAll(/laws:\[([\s\S]*?)\]\],/g)].map(m=>m[1]);
 assert.equal(laws.length,3);assert.equal((text.match(/ aim:\[/g)??[]).length,3);
 const used=laws.map(l=>[...l.matchAll(/\$\{([^}]+)\}/g)].map(m=>m[1]));assert.ok(used[0].length>12);
 for(const l of laws){assert.equal((l.match(/^ {3}\[/gm)??[]).length,10);assert.ok(!/\d/.test(l.replace(/\$\{[^}]+\}/g,"")));}
 assert.deepEqual(used[1],used[0]);assert.deepEqual(used[2],used[0]);
});
