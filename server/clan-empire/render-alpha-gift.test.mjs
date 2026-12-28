import test from "node:test";
import assert from "node:assert/strict";
import {giftOrder} from "./render-alpha-gift.mjs";
const wolf="11111111-2222-4333-8444-555555555555";
test("a present names one wolf, a known resource and a small amount",()=>{
 assert.deepEqual(giftOrder(" "+wolf.toUpperCase()+" bone 1 "),{wolf,material:"bone",amount:1});
 for(const bad of [undefined,"",wolf,wolf+" gold 1",wolf+" bone 0",wolf+" bone -1",wolf+" bone 100","x bone 1",wolf+" bone 1; drop"])assert.throws(()=>giftOrder(bad),/gift_invalid/);
});
