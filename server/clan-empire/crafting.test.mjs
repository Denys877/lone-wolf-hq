import test from "node:test";
import assert from "node:assert/strict";
import {RECIPES,craftItem} from "./crafting.mjs";
import {xpThreshold} from "./rules.mjs";
import {MATERIALS} from "./materials.mjs";
test("all 45 recipes debit exact materials and create one unique unequipped item",()=>{
 assert.equal(RECIPES.length,45);
 assert.equal(new Set(RECIPES.map(r=>r.id)).size,45);
 for(const r of RECIPES){
 const state={totalXp:xpThreshold(r.minLevel),items:[],materials:Object.fromEntries(MATERIALS.map(k=>[k,100]))};
 const next=craftItem(state,r.id,"new-item");
 assert.deepEqual(next.items,[{id:"new-item",templateId:r.id,equipped:false,upgrade:0}]);
 for(const k of MATERIALS){assert.equal(next.materials[k],100-(r.cost[k]??0));assert.equal(state.materials[k],100);}
 assert.equal(state.items.length,0);
 assert.throws(()=>craftItem(next,r.id,"new-item"),/invalid_item_id/);
 assert.throws(()=>craftItem({...state,materials:{}},r.id,"other"),/craft_unavailable/);
 assert.throws(()=>craftItem({...state,materials:{bone:-1}},r.id,"other"),/invalid_material/);
 if(r.minLevel>1)assert.throws(()=>craftItem({...state,totalXp:xpThreshold(r.minLevel)-1},r.id,"other"),/craft_unavailable/);
 assert.throws(()=>craftItem({...state,items:Array.from({length:20},(_,i)=>({id:String(i),equipped:false}))},r.id,"other"),/bag_full/);
 }
});
