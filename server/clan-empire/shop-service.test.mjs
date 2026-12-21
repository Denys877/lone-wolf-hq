import test from "node:test";
import assert from "node:assert/strict";
import {createShopService} from "./shop-service.mjs";
const requestId="00000000-0000-4000-8000-00000000000A";
const input={templateId:"weapon_common",requestId};
function fixture(){
 const calls=[];
 const service=createShopService({verifySession:async proof=>proof==="valid"?{provider:"telegram",subject:"42",accountId:"untrusted"}:null,store:{purchase:async(...args)=>{calls.push(args);return {itemId:"item",goldPaid:100,goldAfter:0};}}});
 return {service,calls};
}
test("authenticated catalog and purchase use verified identity only",async()=>{
 const {service,calls}=fixture();
 assert.equal((await service.catalog("valid")).length,45);
 assert.equal((await service.purchase("valid",input)).goldPaid,100);
 assert.deepEqual(calls,[[{provider:"telegram",subject:"42"},"weapon_common",requestId.toLowerCase()]]);
});
test("reject forged identity, price, level and malformed requests before store",async()=>{
 const {service,calls}=fixture();
 await assert.rejects(service.catalog("bad"),/invalid_credentials/);
 await assert.rejects(service.purchase("bad",input),/invalid_credentials/);
 for(const extra of [{price:0},{accountId:"victim"},{level:100},{gold:99999}]){
 await assert.rejects(service.purchase("valid",{...input,...extra}),/invalid_purchase/);
 }
 await assert.rejects(service.purchase("valid",{...input,templateId:"unknown"}),/item_unavailable/);
 await assert.rejects(service.purchase("valid",{...input,requestId:"bad"}),/invalid_request_id/);
 assert.equal(calls.length,0);
});
