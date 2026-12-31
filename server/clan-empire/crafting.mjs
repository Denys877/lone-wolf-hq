import {ITEM_CATALOG} from "./item-catalog.mjs";
import {recipeOf} from "../../release/clan-empire-preview/forge-world.mjs";
import {BAG_CAPACITY} from "./inventory.mjs";
import {progression,DEFAULT_RULES} from "./rules.mjs";
import {changeMaterials} from "./materials.mjs";
export const RECIPES=Object.freeze(ITEM_CATALOG.map(t=>Object.freeze({id:t.id,minLevel:t.minLevel,rarity:t.rarity,cost:Object.freeze(recipeOf(t.id))})));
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
