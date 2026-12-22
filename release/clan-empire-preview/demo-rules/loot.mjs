import {ITEM_CATALOG} from "./item-catalog.mjs";
import {BAG_CAPACITY,RARITIES} from "./inventory.mjs";
// Draft balance. Random draws must originate on the trusted server.
export const DROP_CHANCE=0.20;
export const RARITY_WEIGHTS=Object.freeze([55,30,10,4,1]);
export function rollHuntLoot({victory,level,bagCount},random){
 if(typeof victory!=="boolean"||!Number.isSafeInteger(level)||level<1||level>100||!Number.isSafeInteger(bagCount)||bagCount<0||bagCount>BAG_CAPACITY||typeof random!=="function")throw Error("invalid_loot_context");
 if(!victory||bagCount===BAG_CAPACITY)return null;
 function draw(){const n=random();if(typeof n!=="number"||!Number.isFinite(n)||n<0||n>=1)throw Error("invalid_random");return n;}
 if(draw()>=DROP_CHANCE)return null;
 const eligible=RARITIES.map((rarity,i)=>({rarity,weight:RARITY_WEIGHTS[i],items:ITEM_CATALOG.filter(t=>t.rarity===rarity&&t.minLevel<=level)})).filter(r=>r.items.length);
 let target=draw()*eligible.reduce((sum,r)=>sum+r.weight,0);
 for(const tier of eligible){target-=tier.weight;if(target<0)return tier.items[Math.floor(draw()*tier.items.length)].id;}
 throw Error("invalid_loot_roll");
}
