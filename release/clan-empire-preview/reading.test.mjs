import test from "node:test";
import assert from "node:assert/strict";
import {coinParts,isolate,mountCoins,mountReading} from "./reading.mjs";
test("numbers keep their order inside Arabic, words stay as they are",()=>{
 const w=s=>"\u2066"+s+"\u2069";
 assert.equal(isolate("60 / 240"),w("60 / 240"));assert.equal(isolate("جلد 20/3"),"جلد "+w("20/3"));
 assert.equal(isolate("الدفاع +3 · ×2 · −5%"),"الدفاع "+w("+3")+" · "+w("×2")+" · "+w("−5%"));
 for(const plain of ["المستوى 15","2:37:38","25%","t.me/name"])assert.equal(isolate(plain),plain);
 for(const s of ["60 / 240","+3","11111111-1111-4111-8111-111111111111"])assert.equal(isolate(isolate(s)),w(s));
});
test("only Arabic turns the page around",()=>{
 const page={},select={value:"ru",ownerDocument:{documentElement:page}},turn=mountReading(select);
 for(const [value,dir] of [["ru","ltr"],["ar","rtl"],["zh","ltr"]]){select.value=value;turn();assert.equal(page.dir,dir);}
 assert.doesNotThrow(mountReading({value:"ar"}));
});
test("the sign of gold becomes the coin of the clan and the text stays whole",()=>{
 assert.deepEqual(coinParts("💰 50 · 100 🪙"),["💰"," 50 · 100 ","🪙"]);assert.deepEqual(coinParts("50"),["50"]);assert.equal(coinParts("💎 5 + 💰 7").join(""),"💎 5 + 💰 7");
 assert.doesNotThrow(mountCoins({}));
});
