import {ITEM_CATALOG} from "./demo-rules/item-catalog.mjs";
const slots=["helmet","armor","weapon","gloves","shield","boots","amulet","ring","artifact"];
const rarities=["common","uncommon","rare","epic","legendary"];
export const catalog=slots.flatMap(slot=>rarities.map((rarity,i)=>({templateId:slot+"_"+rarity,minLevel:[1,10,25,50,100][i],gold:[150,525,1800,6750,27000][i],base:[100,350,1200,4500,18000][i],...ITEM_CATALOG.find(t=>t.id===slot+"_"+rarity)})));
