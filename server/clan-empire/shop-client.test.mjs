import test from "node:test";
import assert from "node:assert/strict";
import {createShopClient,parseShopCatalog} from "../../release/clan-empire-preview/shop-client.mjs";
import {SHOP_CATALOG} from "./shop-catalog.mjs";
const id="00000000-0000-4000-8000-000000000001";
test("catalog validates all 45 unique templates",()=>{
 assert.equal(parseShopCatalog(SHOP_CATALOG).length,45);
 assert.throws(()=>parseShopCatalog([...SHOP_CATALOG.slice(1),SHOP_CATALOG[1]]),/invalid_response/);
 assert.throws(()=>parseShopCatalog([{...SHOP_CATALOG[0],gold:-1},...SHOP_CATALOG.slice(1)]),/invalid_response/);
});
test("retry uses same purchase ID and never sends client price",async()=>{
 const calls=[];
 const client=createShopClient({apiOrigin:"https://example.test",getCredentials:async()=>({provider:"telegram_session",proof:"session"}),fetchImpl:async(url,options)=>{
 calls.push(JSON.parse(options.body));
 if(calls.length===1)throw Error("offline");
 return {ok:true,status:200,json:async()=>({purchase:{itemId:id,goldPaid:100,goldAfter:50}})};
 }});
 await assert.rejects(client.purchase("weapon_common",id),/service_unavailable/);
 assert.equal((await client.purchase("weapon_common",id)).goldAfter,50);
 assert.deepEqual(calls,[{proof:"session",templateId:"weapon_common",requestId:id},{proof:"session",templateId:"weapon_common",requestId:id}]);
});
test("reject invalid credentials without network",async()=>{
 const client=createShopClient({apiOrigin:"https://example.test",getCredentials:async()=>null,fetchImpl:async()=>{throw Error("unexpected_network");}});
 await assert.rejects(client.catalog(),/authentication_required/);
});
