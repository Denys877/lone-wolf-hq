import test from "node:test";
import assert from "node:assert/strict";
import {shopAvailability} from "../../release/clan-empire-preview/shop-view.mjs";
const item={minLevel:10,gold:350};
test("shop availability is conservative",()=>{
 const state={level:10,gold:350,bagCount:19};
 assert.equal(shopAvailability(item,state),"available");
 assert.equal(shopAvailability(item,{...state,level:9}),"level");
 assert.equal(shopAvailability(item,{...state,gold:349}),"gold");
 assert.equal(shopAvailability(item,{...state,bagCount:20}),"bag");
 assert.equal(shopAvailability(item,{...state,gold:null}),"unknown");
});
