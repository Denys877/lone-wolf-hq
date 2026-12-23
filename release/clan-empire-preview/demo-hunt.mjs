import {materialDrop,addMaterials} from "./materials.mjs";
import {upgradedBonuses} from "./forge.mjs";
import {restoreHealth} from "./demo-rules/health.mjs";
import {restoreEnergy} from "./demo-rules/rules.mjs";
import {resolveHuntCycle} from "./demo-rules/hunt-cycle.mjs";
import {huntReward,changeBalance} from "./demo-rules/economy.mjs";
import {QUESTS,questStatus,questWindow} from "./demo-rules/quests.mjs";
import {catalog as prices} from "./preview-catalog.mjs";
import {ENEMIES} from "./demo-rules/hunt.mjs";
import {progression,xpThreshold} from "./demo-rules/rules.mjs";
import {ITEM_CATALOG} from "./demo-rules/item-catalog.mjs";
import {rollHuntLoot} from "./demo-rules/loot.mjs";
import {equipmentBonuses} from "./demo-rules/inventory.mjs";
import {changeEquipment} from "./demo-rules/equipment.mjs";
const catalog=new Map(ITEM_CATALOG.map(t=>[t.id,t]));
export const enemyIds=Object.keys(ENEMIES);
export function resetDemo(level=1,now=0){return {totalXp:xpThreshold(level),health:progression(xpThreshold(level)).stats.health,energy:100,energyAt:now,healthAt:now,items:[],serial:0,wallet:{gold:10,crystals:0},hunts:0,wins:0,bossAttempts:0,bossWins:{},materials:{},everEquipped:false,everClaimed:false,claimed:[],questNow:now,questCounts:{daily:{hunts:0,wins:0},weekly:{hunts:0,wins:0}}};}
export function demoInventory(state){const items=state.items.map(i=>({...catalog.get(i.templateId),...i,bonuses:upgradedBonuses(catalog.get(i.templateId).bonuses,i.upgrade??0)}));const bonuses=equipmentBonuses(state.items,catalog,progression(state.totalXp).level);for(const i of items.filter(i=>i.equipped))for(const k of Object.keys(bonuses))bonuses[k]+=(i.bonuses[k]??0)-(catalog.get(i.templateId).bonuses[k]??0);return {items,bonuses};}
export function equipDemo(state,id,action){return {...state,everEquipped:state.everEquipped||action==='equip',items:changeEquipment(state.items,catalog,progression(state.totalXp).level,id,action).items};}
export function huntDemo(state,index,random=Math.random,now=state.energyAt){state=advanceQuests(state,now);const result=resolveHuntCycle(state,enemyIds[index],now,undefined,demoInventory(state).bonuses);const templateId=rollHuntLoot({victory:result.victory,level:result.level,bagCount:state.items.filter(i=>!i.equipped).length},random);const serial=state.serial+(templateId?1:0),lootItemId=templateId?"demo-"+serial:null;const reward=huntReward(result),materials=materialDrop(index,result.victory);return {...result,reward,materials,lootItemId,loot:templateId?catalog.get(templateId):null,state:{...state,...result.state,wallet:changeBalance(state.wallet,reward),materials:addMaterials(state.materials,materials),hunts:state.hunts+1,wins:state.wins+Number(result.victory),questCounts:Object.fromEntries(['daily','weekly'].map(period=>[period,{hunts:state.questCounts[period].hunts+1,wins:state.questCounts[period].wins+Number(result.victory)}])),serial,items:templateId?[...state.items,{id:lootItemId,templateId,equipped:false}]:state.items}};}
export {progression};

export function advanceQuests(state,now){now=Math.max(now,state.questNow);const questCounts={...state.questCounts};let claimed=state.claimed;for(const period of ["daily","weekly"]){if(questWindow(period,now).startMs!==questWindow(period,state.questNow).startMs){questCounts[period]={hunts:0,wins:0};claimed=claimed.filter(id=>!id.startsWith(period+"_"));}}return {...state,questNow:now,questCounts,claimed};}
export function demoQuests(state){return QUESTS.map(q=>({...questStatus(q.id,state.questCounts[q.period],state.questNow),claimed:state.claimed.includes(q.id)}));}
export function claimDemo(state,id){const q=demoQuests(state).find(q=>q.id===id);if(!q||!q.complete||q.claimed)throw Error("quest_unavailable");return {...state,totalXp:state.totalXp+q.reward.xp,wallet:changeBalance(state.wallet,q.reward),everClaimed:true,claimed:[...state.claimed,id]};}
export function buyDemo(state,id){const p=prices.find(p=>p.templateId===id);if(!p||!catalog.has(id)||progression(state.totalXp).level<p.minLevel||state.items.filter(i=>!i.equipped).length>=20)throw Error("purchase_unavailable");const wallet=changeBalance(state.wallet,{gold:-p.gold,crystals:0});const serial=state.serial+1;return {...state,wallet,serial,items:[...state.items,{id:"demo-"+serial,templateId:id,equipped:false}]};}

export function recoverDemo(state,now){return {...advanceQuests(state,now),...restoreHealth(state,now),...restoreEnergy(state,now)};}
