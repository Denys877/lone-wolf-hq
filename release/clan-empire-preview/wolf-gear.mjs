// The wolf wears what the player has equipped. Every piece is its own picture on
// the same canvas, so they are simply laid over each other from the skin outwards.
// Armour already contains the body under it; a weapon already contains the fist.
export const GEAR=Object.freeze(["armor","boots","gloves","weapon"]);
const rarities=["common","uncommon","rare","epic","legendary"],bare={armor:"body",weapon:"hand"};
// items: the inventory as the server sent it. Slots without a picture are ignored.
export function wolfLayers(items){
 return GEAR.map(slot=>{
  const item=Array.isArray(items)?items.find(i=>i?.equipped===true&&i.slot===slot&&rarities.includes(i.rarity)):null;
  return {slot,name:item?slot+"_"+item.rarity:bare[slot]??null};
 });
}
const coat=form=>form==="silver"?"silver":"black";
export const campWolf=(form,name)=>"./assets/scenes/wolf/"+coat(form)+"-"+name+".webp";
export const portraitWolf=(form,name)=>"./assets/characters/wolf/gear/"+coat(form)+"/"+name+".webp";
