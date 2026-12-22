import test from "node:test";
import assert from "node:assert/strict";
import {createSessionShop,PURCHASE_SQL} from "./shop-purchase-adapter.mjs";
const id="00000000-0000-4000-8000-000000000001";
const input={templateId:"weapon_common",requestId:id};
test("purchase uses verified identity only",async()=>{
 const calls=[];
 const shop=createSessionShop({sessions:{verify:async proof=>{if(proof!=="valid")throw Error("invalid_credentials");return {provider:"telegram",subject:"123"};}},query:async(...args)=>{calls.push(args);return {rows:[{purchase:{itemId:id,goldPaid:100,goldAfter:400}}]};}});
 await assert.rejects(shop.purchase("bad",input),/invalid_credentials/);
 await assert.rejects(shop.purchase("valid",{...input,subject:"999"}),/invalid_purchase/);
 assert.equal(calls.length,0);
 assert.equal((await shop.purchase("valid",input)).goldAfter,400);
 assert.deepEqual(calls,[[PURCHASE_SQL,["telegram","123","weapon_common",id]]]);
});
test("malformed database receipt fails closed",async()=>{
 const shop=createSessionShop({sessions:{verify:async()=>({provider:"telegram",subject:"123"})},query:async()=>({rows:[{purchase:{itemId:id,goldPaid:100,goldAfter:-1}}]})});
 await assert.rejects(shop.purchase("valid",input),/invalid_database_response/);
});
