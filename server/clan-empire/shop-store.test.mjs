import test from "node:test";
import assert from "node:assert/strict";
import {createShopStore,SHOP_SQL} from "./shop-store.mjs";
import {INVENTORY_SQL} from "./inventory-store.mjs";
const id="00000000-0000-4000-8000-000000000001", identity={provider:"telegram",subject:"1"};
function fixture({count=0,level=1,prior=[],fail=false}={}){
 const calls=[];
 const store=createShopStore({transaction:fn=>fn(async(sql,args)=>{
 calls.push([sql,args]);
 if(sql===INVENTORY_SQL.account)return [{account_id:"a"}];
 if(sql===SHOP_SQL.receipt)return prior;
 if(sql===SHOP_SQL.count)return [{count}];
 if(sql===SHOP_SQL.debit){if(fail)throw Error("insufficient_gold");return [{wallet:{gold:400}}];}
 if(sql===SHOP_SQL.item)return [{id:"item"}];
 if(sql===SHOP_SQL.record)return [{item_id:"item"}];
 throw Error("unexpected_query");
 })},()=>level);
 return {store,calls};
}
test("server price and transaction ordering",async()=>{
 const {store,calls}=fixture();
 assert.deepEqual(await store.purchase(identity,"weapon_common",id),{itemId:"item",goldPaid:100,goldAfter:400});
 assert.deepEqual(calls.map(c=>c[0]),[INVENTORY_SQL.account,SHOP_SQL.receipt,SHOP_SQL.count,SHOP_SQL.debit,SHOP_SQL.item,SHOP_SQL.record]);
 assert.deepEqual(calls[3][1],["a","shop:"+id,-100]);
});
test("full bag, locked item and failed debit never insert item",async()=>{
 for(const [options,template,error] of [[{count:20},"weapon_common",/bag_full/],[{},"weapon_legendary",/item_unavailable/],[{fail:true},"weapon_common",/insufficient_gold/]]){
 const {store,calls}=fixture(options);
 await assert.rejects(store.purchase(identity,template,id),error);
 assert.ok(!calls.some(c=>c[0]===SHOP_SQL.item));
 }
});
test("replay and conflict never debit again",async()=>{
 const {store,calls}=fixture({prior:[{template_id:"weapon_common",item_id:"old",gold_paid:"100",gold_after:"400"}]});
 assert.equal((await store.purchase(identity,"weapon_common",id)).itemId,"old");
 await assert.rejects(store.purchase(identity,"armor_common",id),/request_conflict/);
 assert.ok(!calls.some(c=>c[0]===SHOP_SQL.debit));
});
