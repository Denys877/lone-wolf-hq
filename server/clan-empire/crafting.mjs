import {ITEM_CATALOG} from "./item-catalog.mjs";
import {RARITIES,BAG_CAPACITY} from "./inventory.mjs";
import {progression,DEFAULT_RULES} from "./rules.mjs";
import {changeMaterials} from "./materials.mjs";
const base={helmet:{hide:3,bone:2},armor:{hide:5,bone:2},weapon:{bone:4,hide:1},gloves:{hide:3,bone:1},shield:{hide:4,bone:3},boots:{hide:4,bone:1},amulet:{bone:3,fang:2},ring:{bone:2,fang:2},artifact:{bone:5,fang:3}};
export const RECIPES=Object.freeze(ITEM_CATALOG.map(t=>{
 const rank=RARITIES.indexOf(t.rarity),cost=Object.fromEntries(Object.entries(base[t.slot]).map(([k,v])=>[k,v*(rank+1)]));
 if(rank>=1)cost.ore=rank*3;if(rank>=3)cost.essence=rank-2;
 return Object.freeze({id:t.id,minLevel:t.minLevel,rarity:t.rarity,cost:Object.freeze(cost)});
}));
// Caller supplies locked authoritative state and a server-generated unique item ID.
export function craftItem(state,templateId,itemId,rules=DEFAULT_RULES){
 const recipe=RECIPES.find(r=>r.id===templateId);
 if(!recipe||progression(state.totalXp,rules).level<recipe.minLevel)throw Error("craft_unavailable");
 if(!Array.isArray(state.items)||state.items.filter(i=>!i.equipped).length>=BAG_CAPACITY)throw Error("bag_full");
 if(typeof itemId!=="string"||!itemId||state.items.some(i=>i.id===itemId))throw Error("invalid_item_id");
 const stock=changeMaterials(state.materials,{});
 if(Object.entries(recipe.cost).some(([id,cost])=>(stock[id]??0)<cost))throw Error("craft_unavailable");
 const materials=changeMaterials(stock,Object.fromEntries(Object.entries(recipe.cost).map(([k,v])=>[k,-v])));
 return {...state,materials,items:[...state.items,{id:itemId,templateId,equipped:false,upgrade:0}]};
}
