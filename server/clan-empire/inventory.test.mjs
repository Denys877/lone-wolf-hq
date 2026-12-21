import test from "node:test";
import assert from "node:assert/strict";
import {validateInventory,equipmentBonuses,BAG_CAPACITY} from "./inventory.mjs";
const catalog=new Map([["claw",{slot:"weapon",rarity:"common",minLevel:1,bonuses:{strength:3}}],["armor",{slot:"armor",rarity:"rare",minLevel:10,bonuses:{defense:5,endurance:2}}]]);
const item=(id,templateId="claw",equipped=false)=>({id,templateId,equipped});
test("only equipped items contribute bonuses",()=>assert.deepEqual(equipmentBonuses([item("1","claw",true),item("2","armor",true),item("3")],catalog,10),{strength:3,defense:5,endurance:2}));
test("reject duplicate instance and duplicate equipped slot",()=>{
 assert.throws(()=>validateInventory([item("1"),item("1")],catalog,1),/invalid_item/);
 assert.throws(()=>validateInventory([item("1","claw",true),item("2","claw",true)],catalog,1),/invalid_equipment/);
});
test("enforce minimum level and known templates",()=>{
 assert.throws(()=>validateInventory([item("1","armor",true)],catalog,9),/invalid_equipment/);
 assert.throws(()=>validateInventory([item("1","unknown")],catalog,1),/invalid_template/);
});
test("bag capacity excludes equipped items",()=>{
 const bag=Array.from({length:BAG_CAPACITY},(_,i)=>item(String(i)));
 assert.equal(validateInventory([...bag,item("equipped","claw",true)],catalog,1),true);
 assert.throws(()=>validateInventory([...bag,item("extra")],catalog,1),/bag_full/);
});
test("reject negative and overflowing bonuses",()=>{
 for(const strength of [-1,Number.MAX_SAFE_INTEGER+1]){
 const c=new Map([["claw",{...catalog.get("claw"),bonuses:{strength}}]]);
 assert.throws(()=>equipmentBonuses([item("1","claw",true)],c,1),/invalid_bonus/);
 }
});
