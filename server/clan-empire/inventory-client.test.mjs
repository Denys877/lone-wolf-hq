import test from "node:test";
import assert from "node:assert/strict";
import {createInventoryClient,parseInventory} from "../../release/clan-empire-preview/inventory-client.mjs";
const id="00000000-0000-4000-8000-000000000001";
const item={id,templateId:"weapon_common",equipped:false};
const snapshot=items=>({inventory:{items,bonuses:{strength:0,defense:0,endurance:0}}});
test("authenticated list and change use strict request bodies",async()=>{
 const requests=[];
 const c=createInventoryClient({apiOrigin:"https://example.test",getCredentials:()=>({provider:"telegram_session",proof:"session"}),fetchImpl:async(url,o)=>{requests.push([url,JSON.parse(o.body),o.credentials]);return new Response(JSON.stringify(snapshot([item])));}});
 assert.equal((await c.list()).items[0].slot,"weapon");
 await c.change(id,"equip");
 assert.deepEqual(requests,[["https://example.test/v1/inventory/list",{proof:"session"},"omit"],["https://example.test/v1/inventory/change",{proof:"session",itemId:id,action:"equip"},"omit"]]);
});
test("reject malformed inventory and duplicate items",()=>{
 for(const items of [[item,item],[{...item,templateId:"unknown"}],[{...item,equipped:"true"}]])assert.throws(()=>parseInventory(snapshot(items)),/invalid_response/);
 assert.throws(()=>parseInventory({inventory:{items:[],bonuses:{strength:-1,defense:0,endurance:0}}}),/invalid_response/);
});
test("reject duplicate equipped slots and oversized backpack",()=>{
 const make=(i,equipped)=>({...item,id:"00000000-0000-4000-8000-"+String(i).padStart(12,"0"),equipped});
 assert.throws(()=>parseInventory(snapshot([make(1,true),make(2,true)])),/invalid_response/);
 assert.throws(()=>parseInventory(snapshot(Array.from({length:21},(_,i)=>make(i,false)))),/invalid_response/);
});
test("no session means no request",async()=>{
 const c=createInventoryClient({apiOrigin:"https://example.test",getCredentials:()=>null,fetchImpl:async()=>assert.fail("unexpected request")});
 await assert.rejects(c.list(),/authentication_required/);
});
