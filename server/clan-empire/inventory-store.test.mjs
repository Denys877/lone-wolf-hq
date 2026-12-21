import test from "node:test";
import assert from "node:assert/strict";
import {createInventoryStore,INVENTORY_SQL as S} from "./inventory-store.mjs";
const identity={provider:"telegram",subject:"verified"};
function fixture(){
 const updates=[];
 const driver={transaction:async fn=>fn(async(sql,args)=>{
 if(sql===S.account){assert.deepEqual(args,["telegram","verified"]);return [{account_id:"owner"}];}
 if(sql===S.items){assert.deepEqual(args,["owner"]);return [{id:"old",template_id:"weapon_common",equipped:true},{id:"new",template_id:"weapon_uncommon",equipped:false}];}
 if(sql===S.catalog)return [{id:"weapon_common",slot:"weapon",rarity:"common",min_level:1,strength:3,defense:0,endurance:0},{id:"weapon_uncommon",slot:"weapon",rarity:"uncommon",min_level:10,strength:8,defense:0,endurance:0}];
 if(sql===S.update){updates.push(args);return [{id:args[1]}];}
 throw Error("unexpected_query");
 })};
 return {driver,updates};
}
test("swap scopes every write to owner and clears old slot first",async()=>{
 const {driver,updates}=fixture();
 const r=await createInventoryStore(driver,()=>10).change(identity,"new","equip");
 assert.deepEqual(updates,[["owner","old",false],["owner","new",true]]);
 assert.equal(r.bonuses.strength,8);
});
test("foreign item and insufficient level cause no writes",async()=>{
 const {driver,updates}=fixture();
 const store=createInventoryStore(driver,()=>1);
 await assert.rejects(store.change(identity,"foreign","equip"),/unknown_item/);
 await assert.rejects(store.change(identity,"new","equip"),/invalid_equipment/);
 assert.deepEqual(updates,[]);
});
test("unknown identity is rejected before inventory lookup",async()=>{
 const driver={transaction:fn=>fn(async(sql)=>{assert.equal(sql,S.account);return [];})};
 await assert.rejects(createInventoryStore(driver,()=>1).change(identity,"new","equip"),/unknown_character/);
});
