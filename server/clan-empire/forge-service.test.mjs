import test from "node:test";
import assert from "node:assert/strict";
import {createForgeService,createForgeStore,FORGE_SQL} from "./forge-service.mjs";
const itemId="12345678-1234-4123-8123-123456789abc",requestId="12345678-1234-4123-8123-123456789abd";
test("forge adapter resolves owner from verified identity and ignores client account and price",async()=>{
 const calls=[];
 const driver={transaction:fn=>fn(async(sql,args)=>{
 calls.push([sql,args]);
 if(sql===FORGE_SQL.account)return [{account_id:"verified-owner"}];
 if(sql===FORGE_SQL.upgrade)return [{result:{itemId,upgrade:1,goldPaid:50,goldAfter:50}}];
 throw Error("unexpected_query");
 })};
 const upgrade=createForgeService({verifySession:async()=>({provider:"telegram",subject:"verified-subject"}),store:createForgeStore(driver)});
 const result=await upgrade({proof:"session",itemId,requestId,accountId:"victim",goldPaid:0,upgrade:5});
 assert.deepEqual(calls,[[FORGE_SQL.account,["telegram","verified-subject"]],[FORGE_SQL.upgrade,["verified-owner",itemId,requestId]]]);
 assert.equal(result.goldPaid,50);assert.equal(result.upgrade,1);
});
test("invalid identity and request never reach forge store",async()=>{
 let calls=0;
 const upgrade=createForgeService({verifySession:async()=>null,store:{upgrade:async()=>{calls++;}}});
 await assert.rejects(upgrade({proof:"bad",itemId,requestId}),/invalid_credentials/);
 await assert.rejects(upgrade({proof:"bad",itemId:"bad",requestId}),/invalid_request/);
 assert.equal(calls,0);
});
test("missing account prevents upgrade query",async()=>{
 const store=createForgeStore({transaction:fn=>fn(async(sql)=>{assert.equal(sql,FORGE_SQL.account);return [];})});
 await assert.rejects(store.upgrade({provider:"telegram",subject:"missing"},itemId,requestId),/unknown_character/);
});
