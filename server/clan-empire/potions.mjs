import {progression,restoreEnergy,DEFAULT_RULES} from "./rules.mjs";
import {restoreHealth} from "./health.mjs";
import {changeBalance} from "./economy.mjs";
export const POTIONS=Object.freeze({health:Object.freeze({gold:100,percent:50}),energy:Object.freeze({gold:200,percent:50})});
function stock(state,id){
 if(!Object.hasOwn(POTIONS,id))throw Error("invalid_potion");
 const n=state.potions?.[id]??0;
 if(!Number.isSafeInteger(n)||n<0||n>10)throw Error("invalid_stock");
 return n;
}
// Trusted pure transitions; caller must lock account state and persist atomically.
export function buyPotion(state,id){
 const n=stock(state,id);if(n===10)throw Error("potion_limit");
 const gold=state.wallet?.gold;
 if(Number.isSafeInteger(gold)&&gold>=0&&gold<POTIONS[id].gold)throw Error("insufficient_gold");
 return {...state,wallet:changeBalance(state.wallet,{gold:-POTIONS[id].gold,crystals:0}),potions:{...state.potions,[id]:n+1}};
}
export function usePotion(state,id,now,rules=DEFAULT_RULES){
 const n=stock(state,id);if(n===0)throw Error("potion_unavailable");
 const s={...state,...restoreHealth(state,now,rules),...restoreEnergy(state,now,rules)};
 const max=id==="health"?progression(s.totalXp,rules).stats.health:rules.maxEnergy;
 if(s[id]>=max)throw Error("already_full");
 return {...s,[id]:Math.min(max,s[id]+Math.ceil(max*POTIONS[id].percent/100)),[id+"At"]:now,potions:{...s.potions,[id]:n-1}};
}
