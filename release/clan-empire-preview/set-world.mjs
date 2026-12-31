import {ITEM_CATALOG} from "./demo-rules/item-catalog.mjs";
// The six sets, one copy for the server and the screen. A piece is a thing of its own,
// "place_set": it asks for the level of its rarity and gives as much as that rarity gives.
// art: which of the painted looks a place without pictures of its own borrows.
// head: a hood or a crown in place of the helmet, so the face stays in sight.
export const SETS=Object.freeze({
 moon:{rarity:"rare",art:"uncommon",head:"hood"},
 north:{rarity:"epic",art:"rare",armor:"common"},
 shade:{rarity:"epic",art:"epic",head:"hood"},
 fenrir:{rarity:"legendary",art:"epic"},
 lord:{rarity:"legendary",art:"legendary",armor:"epic",head:"crown"},
 emperor:{rarity:"mythic",art:"legendary",head:"crown"}
});
export const SET_IDS=Object.freeze(Object.keys(SETS));
// The eight places around the wolf; the artifact stands apart.
export const SET_SLOTS=Object.freeze(["weapon","shield","gloves","ring","helmet","armor","boots","amulet"]);
export const ALL_RARITIES=Object.freeze(["common","uncommon","rare","epic","legendary","mythic"]);
const LEVEL={rare:25,epic:50,legendary:100,mythic:100},POWER={rare:15,epic:30,legendary:60,mythic:75};
const stat=Object.fromEntries(ITEM_CATALOG.map(i=>[i.slot,Object.keys(i.bonuses)[0]]));
export const SET_CATALOG=Object.freeze(SET_IDS.flatMap(set=>SET_SLOTS.map(slot=>{
 const {rarity}=SETS[set];
 return Object.freeze({id:slot+"_"+set,slot,rarity,set,minLevel:LEVEL[rarity],bonuses:Object.freeze({[stat[slot]]:POWER[rarity]})});
})));
export const ALL_ITEMS=Object.freeze([...ITEM_CATALOG,...SET_CATALOG]);
const byId=new Map(ALL_ITEMS.map(i=>[i.id,i]));
// What a thing is, or null for a name the game does not know.
export const kindOf=id=>byId.get(id)??null;
// The look of a worn thing: its set, or else its rarity.
export const lookOf=i=>typeof i?.templateId==="string"?i.templateId.split("_")[1]:i?.rarity;
export const isLook=look=>Object.hasOwn(SETS,look)||look!=="mythic"&&ALL_RARITIES.includes(look);
export const artOf=(slot,look)=>Object.hasOwn(SETS,look)?SETS[look][slot]??SETS[look].art:look;
