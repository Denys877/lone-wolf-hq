import test from "node:test";
import assert from "node:assert/strict";
import {createItemCatalog,ITEM_CATALOG} from "./item-catalog.mjs";
import {changeEquipment} from "./equipment.mjs";
const catalog=createItemCatalog();
const item=(id,templateId="weapon_common",equipped=false)=>({id,templateId,equipped});
test("45 unique templates",()=>{assert.equal(ITEM_CATALOG.length,45);assert.equal(catalog.size,45);});
test("equip swaps existing item without mutating input",()=>{
 const items=[item("a","weapon_common",true),item("b","weapon_uncommon")];
 const next=changeEquipment(items,catalog,10,"b","equip");
 assert.deepEqual(next.items.map(i=>i.equipped),[false,true]);assert.equal(next.bonuses.strength,8);assert.equal(items[0].equipped,true);
});
test("unequip removes bonuses",()=>{const r=changeEquipment([item("a","weapon_common",true)],catalog,1,"a","unequip");assert.equal(r.bonuses.strength,0);});
test("full bag allows swap but not unequip",()=>{
 const items=[item("a","weapon_common",true),...Array.from({length:20},(_,i)=>item("b"+i))];
 assert.throws(()=>changeEquipment(items,catalog,1,"a","unequip"),/bag_full/);
 assert.equal(changeEquipment(items,catalog,1,"b0","equip").items.filter(i=>!i.equipped).length,20);
});
test("reject unknown item, action and insufficient level",()=>{
 const items=[item("a","weapon_legendary")];
 assert.throws(()=>changeEquipment(items,catalog,1,"b","equip"),/unknown_item/);
 assert.throws(()=>changeEquipment(items,catalog,1,"a","sell"),/invalid_action/);
 assert.throws(()=>changeEquipment(items,catalog,1,"a","equip"),/invalid_equipment/);
});

test("all nine slots coexist and repeat equip never stacks bonuses",()=>{
 const slots=["helmet","armor","weapon","gloves","shield","boots","amulet","ring","artifact"];
 let items=slots.map(slot=>item(slot,slot+"_common"));
 for(const slot of slots)items=changeEquipment(items,catalog,1,slot,"equip").items;
 assert.equal(items.filter(i=>i.equipped).length,9);
 const first=changeEquipment(items,catalog,1,"weapon","equip");
 const retry=changeEquipment(first.items,catalog,1,"weapon","equip");
 assert.deepEqual(retry,first);
 assert.equal(first.bonuses.strength,9);
 assert.equal(first.bonuses.defense,9);
 assert.equal(first.bonuses.endurance,9);
});
