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
// In the camp the wolf sits. Only the pieces drawn for that pose are shown there;
// the rest stay on the hero screen until their seated pictures exist.
const seated=new Set(["body"]);
export const campLayers=items=>wolfLayers(items).map(({slot,name})=>({slot,name:seated.has(name)?name:slot==="armor"?"body":null}));
export const campBag=stage=>"./assets/scenes/wolf/bag-"+stage+".webp";
export const campWolf=(form,name)=>"./assets/scenes/wolf/"+coat(form)+"-"+name+".webp";
export const portraitWolf=(form,name)=>"./assets/characters/wolf/gear/"+coat(form)+"/"+name+".webp";
