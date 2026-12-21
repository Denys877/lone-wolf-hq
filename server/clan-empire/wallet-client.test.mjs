import test from "node:test";
import assert from "node:assert/strict";
import {createWalletClient} from "../../release/clan-empire-preview/wallet-client.mjs";
const apiOrigin="https://example.test";
test("wallet reads only authenticated server balance",async()=>{
 const client=createWalletClient({apiOrigin,getCredentials:()=>({provider:"telegram_session",proof:"session"}),fetchImpl:async(url,options)=>{
 assert.equal(url,apiOrigin+"/v1/wallet/read");assert.deepEqual(JSON.parse(options.body),{proof:"session"});assert.equal(options.credentials,"omit");return new Response(JSON.stringify({wallet:{gold:15,crystals:0}}));}});
 assert.deepEqual(await client.read(),{gold:15,crystals:0});
});
test("invalid balances rejected",async()=>{
 for(const wallet of [null,{gold:-1,crystals:0},{gold:1.5,crystals:0},{gold:"15",crystals:0}]){
 const client=createWalletClient({apiOrigin,getCredentials:()=>({provider:"telegram_session",proof:"session"}),fetchImpl:async()=>new Response(JSON.stringify({wallet}))});
 await assert.rejects(client.read(),/invalid_response/);
 }
});
test("no session means no network request",async()=>{
 const client=createWalletClient({apiOrigin,getCredentials:()=>null,fetchImpl:async()=>{assert.fail("unexpected request");}});
 await assert.rejects(client.read(),/authentication_required/);
});
