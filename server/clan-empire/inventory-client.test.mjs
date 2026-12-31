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

test("optional authoritative stats are preserved and immutable",()=>{
 const data=snapshot([item]);
 data.inventory.stats={health:100,strength:19,defense:14,endurance:25,mitigationPercent:3};
 const parsed=parseInventory(data);
 assert.deepEqual(parsed.stats,data.inventory.stats);
 assert.ok(Object.isFrozen(parsed.stats));
 assert.equal(parseInventory(snapshot([])).stats,undefined);
 for(const stats of [{...data.inventory.stats,strength:"19"},{...data.inventory.stats,mitigationPercent:21},null]){
 assert.throws(()=>parseInventory({inventory:{...data.inventory,stats}}),/invalid_response/);
 }
});
test("change response replaces previous combat statistics",async()=>{
 let strength=10;
 const c=createInventoryClient({apiOrigin:"https://example.test",getCredentials:()=>({provider:"telegram_session",proof:"session"}),fetchImpl:async()=>{
 const data=snapshot([item]);data.inventory.stats={health:100,strength,defense:5,endurance:10,mitigationPercent:0};return new Response(JSON.stringify(data));
 }});
 assert.equal((await c.list()).stats.strength,10);
 strength=13;
 assert.equal((await c.change(id,"equip")).stats.strength,13);
});

test("server forge ranks survive inventory parsing and localized display",async()=>{
 const {itemDescription}=await import("../../release/clan-empire-preview/inventory-view.mjs");
 const base=parseInventory(snapshot([item])).items[0];
 assert.equal(Object.hasOwn(base,"upgrade"),false);
 for(const upgrade of [0,1,5,6,10,15]){
  const parsed=parseInventory(snapshot([{...item,upgrade}])).items[0];
  assert.equal(parsed.upgrade,upgrade);
  for(const language of ["ru","uk","en","fr","zh","ar"]){
   const text=itemDescription(base,language);
   assert.equal(itemDescription(parsed,language),upgrade?text.replace(" · "," +"+upgrade+" · "):text);
  }
 }
 for(const upgrade of [null,-1,16,1.5,"3"])assert.throws(()=>parseInventory(snapshot([{...item,upgrade}])),/invalid_response/);
});
