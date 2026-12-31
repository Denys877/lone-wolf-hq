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

test("inventory stats use stored rules and refresh after swap",async()=>{
 const items=[{id:"old",template_id:"weapon_common",equipped:true},{id:"new",template_id:"weapon_uncommon",equipped:false}];
 const driver={transaction:fn=>fn(async(sql,args)=>{
 if(sql===S.account)return [{account_id:"owner",total_xp:"9000",rules_version:999}];
 if(sql===S.rules){assert.deepEqual(args,[999]);return [{max_energy:100,regen_ms:300000,hunt_cost:10,pvp_cost:15,training_cost:5,xp_base:200,max_level:10,base_health:100,base_strength:20,base_defense:5,base_endurance:10,health_per_level:10,strength_per_level:2,defense_per_level:1,endurance_per_level:1}];}
 if(sql===S.items)return items.map(i=>({...i}));
 if(sql===S.catalog)return [{id:"weapon_common",slot:"weapon",rarity:"common",min_level:1,strength:3,defense:0,endurance:0},{id:"weapon_uncommon",slot:"weapon",rarity:"uncommon",min_level:10,strength:8,defense:0,endurance:0}];
 if(sql===S.update){assert.equal(args[0],"owner");items.find(i=>i.id===args[1]).equipped=args[2];return [{id:args[1]}];}
 throw Error("unexpected_query");
 })};
 const store=createInventoryStore(driver,()=>{throw Error("legacy resolver must not run");},{includeStats:true});
 assert.equal((await store.list(identity)).stats.strength,41);
 const next=await store.change(identity,"new","equip");
 assert.equal(next.stats.strength,46);
 assert.deepEqual((await store.list(identity)).stats,next.stats);
 assert.equal((await store.change(identity,"new","unequip")).stats.strength,38);
});

test("two verified players have isolated inventories and equipment writes",async()=>{
 const accounts={alice:[{id:"alice-item",template_id:"weapon_common",equipped:false}],bob:[{id:"bob-item",template_id:"weapon_common",equipped:false}]};
 const writes=[];
 const driver={transaction:fn=>fn(async(sql,args)=>{
 if(sql===S.account)return Object.hasOwn(accounts,args[1])?[{account_id:args[1]}]:[];
 if(sql===S.items)return accounts[args[0]].map(i=>({...i}));
 if(sql===S.catalog)return [{id:"weapon_common",slot:"weapon",rarity:"common",min_level:1,strength:3,defense:0,endurance:0}];
 if(sql===S.update){const item=accounts[args[0]].find(i=>i.id===args[1]);if(!item)return [];item.equipped=args[2];writes.push(args);return [{id:item.id}];}
 throw Error("unexpected_query");
 })};
 const store=createInventoryStore(driver,()=>1),alice={provider:"telegram",subject:"alice"},bob={provider:"telegram",subject:"bob"};
 await assert.rejects(store.change(alice,"bob-item","equip"),/unknown_item/);
 await store.change(alice,"alice-item","equip");
 assert.equal(accounts.alice[0].equipped,true);assert.equal(accounts.bob[0].equipped,false);
 await store.change(bob,"bob-item","equip");
 assert.deepEqual(writes,[["alice","alice-item",true],["bob","bob-item",true]]);
});

test("forge-enabled inventory preserves ranks and recomputes bonuses on equipment swap",async()=>{
 const items=[{id:"old",template_id:"weapon_common",equipped:true,upgrade_rank:1},{id:"new",template_id:"weapon_common",equipped:false,upgrade_rank:5}];
 const driver={transaction:fn=>fn(async(sql,args)=>{
 if(sql===S.account)return [{account_id:"owner"}];
 if(sql===S.itemsForge){assert.deepEqual(args,["owner"]);return items.map(i=>({...i}));}
 if(sql===S.catalog)return [{id:"weapon_common",slot:"weapon",rarity:"common",min_level:1,strength:3,defense:0,endurance:0}];
 if(sql===S.update){assert.equal(args[0],"owner");items.find(i=>i.id===args[1]).equipped=args[2];return [{id:args[1]}];}
 throw Error("unexpected_query");
 })};
 const store=createInventoryStore(driver,()=>1,{enableForge:true});
 assert.equal((await store.list(identity)).bonuses.strength,4);
 const next=await store.change(identity,"new","equip");
 assert.equal(next.bonuses.strength,8);
 assert.equal(next.items.find(i=>i.id==="new").upgrade,5);
 assert.equal((await store.list(identity)).bonuses.strength,8);
 assert.equal((await store.change(identity,"new","unequip")).bonuses.strength,0);
});

test("sale only credits a bag item at a quarter of catalog price, rounded down",async()=>{
 const {driver}=fixture();
 const sales=[];
 const store=createInventoryStore({transaction:fn=>driver.transaction(query=>fn(async(sql,args)=>{
  if(sql!==S.sell)return query(sql,args);
  sales.push(args);
  return [{credit:"87"}];
 }))},()=>10);
 for(const id of ["old","foreign"])await assert.rejects(store.change(identity,id,"sell"),/unknown_item/);
 assert.equal(sales.length,0);
 const result=await store.change(identity,"new","sell");
 assert.deepEqual(result.items.map(i=>i.id),["old"]);
 assert.deepEqual(sales,[["owner","new"]]);
});

test("a thing under lock is not sold, whatever the phone asks",async()=>{
 const {driver}=fixture(),id="0000000a-0000-4000-8000-000000000001";let locks="0000000a",sales=0;
 const store=createInventoryStore({transaction:fn=>driver.transaction(query=>fn(async(sql,args)=>{
  if(sql===S.sell){sales++;return [{credit:"87"}];}
  const rows=await query(sql,args);
  if(sql===S.account)return rows.map(r=>({...r,lair_state:{locks}}));
  return sql===S.items?rows.map(r=>r.id==="new"?{...r,id}:r):rows;
 }))},()=>10);
 await assert.rejects(store.change(identity,id,"sell"),/unknown_item/);assert.equal(sales,0);
 locks="0000000b";await store.change(identity,id,"sell");assert.equal(sales,1);
});
