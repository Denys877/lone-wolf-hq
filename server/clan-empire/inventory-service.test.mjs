import test from "node:test";
import assert from "node:assert/strict";
import {createInventoryService} from "./inventory-service.mjs";
const id="00000000-0000-4000-8000-000000000001";
test("passes only verified identity and validated action",async()=>{
 const service=createInventoryService({verifySession:async()=>({provider:"telegram",subject:"verified",accountId:"untrusted"}),store:{change:async(...args)=>args}});
 assert.deepEqual(await service.change("proof",id,"equip"),[{provider:"telegram",subject:"verified"},id,"equip"]);
});
test("rejects invalid proof identity item and action before store",async()=>{
 const service=createInventoryService({verifySession:async p=>p==="valid"?{provider:"telegram",subject:"verified"}:null,store:{change:async()=>assert.fail("unexpected write")}});
 for(const [args,error] of [[["",id,"equip"],/invalid_credentials/],[["bad",id,"equip"],/invalid_credentials/],[["valid","bad","equip"],/invalid_item_id/],[["valid",id,"sell"],/invalid_action/]])await assert.rejects(service.change(...args),error);
});
