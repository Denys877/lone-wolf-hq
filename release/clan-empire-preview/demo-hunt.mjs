import {resolveHunt,ENEMIES} from "./demo-rules/hunt.mjs";
import {progression,xpThreshold} from "./demo-rules/rules.mjs";
import {ITEM_CATALOG} from "./demo-rules/item-catalog.mjs";
import {rollHuntLoot} from "./demo-rules/loot.mjs";
import {equipmentBonuses} from "./demo-rules/inventory.mjs";
import {changeEquipment} from "./demo-rules/equipment.mjs";
const catalog=new Map(ITEM_CATALOG.map(t=>[t.id,t]));
export const enemyIds=Object.keys(ENEMIES);
export function resetDemo(level=1){return {totalXp:xpThreshold(level),health:progression(xpThreshold(level)).stats.health,energy:100,energyAt:0,items:[],serial:0};}
export function demoInventory(state){return {items:state.items.map(i=>({...catalog.get(i.templateId),...i})),bonuses:equipmentBonuses(state.items,catalog,progression(state.totalXp).level)};}
export function equipDemo(state,id,action){return {...state,items:changeEquipment(state.items,catalog,progression(state.totalXp).level,id,action).items};}
export function huntDemo(state,index,random=Math.random){const result=resolveHunt(state,enemyIds[index],0,undefined,demoInventory(state).bonuses);const templateId=rollHuntLoot({victory:result.victory,level:result.level,bagCount:state.items.filter(i=>!i.equipped).length},random);const serial=state.serial+(templateId?1:0),lootItemId=templateId?"demo-"+serial:null;return {...result,lootItemId,state:{...result.state,serial,items:templateId?[...state.items,{id:lootItemId,templateId,equipped:false}]:state.items}};}
export {progression};
