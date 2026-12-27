import test from "node:test";
import assert from "node:assert/strict";
import {access,readFile} from "node:fs/promises";
import {serviceWords,calmText} from "./services.mjs";
import {PRICES,MOVE_CALM} from "../../server/clan-empire/prices.mjs";
import {parseWildCommand} from "./wild-client.mjs";
test("four services have a price on the server, words in three languages and a picture",async()=>{
 assert.deepEqual(PRICES,{name:2,form:2,clan:3,move:5});
 const keys=Object.keys(serviceWords("ru")).sort();
 for(const l of ["uk","en"]){assert.deepEqual(Object.keys(serviceWords(l)).sort(),keys);assert.ok(Object.values(serviceWords(l)).every(Boolean));}
 assert.match(calmText("ru",MOVE_CALM),/через 8 ч\.$/);
 await access(new URL("./assets/scenes/move.webp",import.meta.url));
 // The page never carries a price of its own.
 assert.doesNotMatch(await readFile(new URL("./services.mjs",import.meta.url),"utf8"),/price\s*=\s*\d|\d\s*💎/u);
});
test("the longest name fits the journal and the command",()=>{
 const command="wild:hero:n2."+"𠮷".repeat(32);
 assert.equal(parseWildCommand(command).arg,command.slice(10));assert.ok(command.length<=96);
});
