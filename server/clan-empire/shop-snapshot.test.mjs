import test from "node:test";
import assert from "node:assert/strict";
import {readShopSnapshot} from "../../release/clan-empire-preview/shop-snapshot.mjs";
const fixture=()=>({getState:()=>({phase:"ready",character:{gameId:"a",level:10}}),hasSession:()=>true,wallet:{read:async()=>({gold:350})},inventory:{list:async()=>({items:[{equipped:true},{equipped:false}]})}});
test("shop snapshot counts only backpack items",async()=>assert.deepEqual(await readShopSnapshot(fixture()),{level:10,gold:350,bagCount:1}));
test("shop snapshot rejects changed account during refresh",async()=>{const e=fixture();let calls=0;e.getState=()=>({phase:"ready",character:{gameId:++calls===1?"a":"b",level:10}});await assert.rejects(readShopSnapshot(e),/authentication_required/);});
test("shop snapshot rejects missing session",async()=>{const e=fixture();e.hasSession=()=>false;await assert.rejects(readShopSnapshot(e),/authentication_required/);});
