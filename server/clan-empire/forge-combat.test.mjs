import test from "node:test";
import assert from "node:assert/strict";
import {forgeBonuses} from "./forge.mjs";
import {equipmentBonuses} from "./inventory.mjs";
import {combatStats} from "./combat-stats.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
test("forged equipped weapon raises authoritative combat strength without changing other stats",()=>{
 const items=[{id:"owned",templateId:"owned",equipped:true}];
 const stats=rank=>combatStats(0,equipmentBonuses(items,new Map([["owned",{slot:"weapon",rarity:"common",minLevel:1,bonuses:forgeBonuses("weapon_common",rank)}]]),1),DEFAULT_RULES);
 const base=stats(0),max=stats(5);
 assert.equal(max.strength-base.strength,5);
 assert.equal(max.defense,base.defense);
 assert.equal(max.endurance,base.endurance);
});
test("unequipped forged weapon contributes no combat bonus",()=>{
 const catalog=new Map([["owned",{slot:"weapon",rarity:"common",minLevel:1,bonuses:forgeBonuses("weapon_common",5)}]]);
 assert.deepEqual(equipmentBonuses([{id:"owned",templateId:"owned",equipped:false}],catalog,1),{strength:0,defense:0,endurance:0});
});
