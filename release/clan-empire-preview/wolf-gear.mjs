// The wolf wears what the player has equipped. Every piece is its own picture on
// the same canvas, so they are simply laid over each other from the skin outwards.
// Armour already contains the body under it; a weapon already contains the fist.
export const GEAR=Object.freeze(["armor","amulet","boots","gloves","weapon","helmet","shield"]);
const rarities=["common","uncommon","rare","epic","legendary"],bare={armor:"body",weapon:"hand"};
// The sword goes through the hand: the palm behind the hilt, the fingers and the thumb
// in front of it. In gloves (g) both hands wear steel, else both are bare paws.
// Under a helmet the body has no head of its own (h), so the helmet can be the size
// of the head and no ears or cheeks look out from behind it.
// items: the inventory as the server sent it. Slots without a picture are ignored.
const equipped=items=>GEAR.map(slot=>{
  const item=Array.isArray(items)?items.find(i=>i?.equipped===true&&i.slot===slot&&rarities.includes(i.rarity)):null;
  return {slot,name:item?slot+"_"+item.rarity:bare[slot]??null};
 });
export function wolfLayers(items){
 const layers=equipped(items),on=slot=>{const n=layers.find(l=>l.slot===slot).name;return !!n&&n!==bare[slot];},steel=on("gloves");
 return layers.map(l=>l.slot==="armor"&&on("helmet")?{...l,name:l.name+"-h"}:l.slot==="weapon"&&steel?{...l,name:l.name+"-g"}:l);
}
// The black she-wolf has the figure of the silver one and the marked wolf that of
// the black one, so whatever shows no fur is shared.
const figure={shadow:"silver",marked:"black"};
const coat=(form,shared)=>figure[form]?(shared?figure[form]:form):form==="silver"?"silver":"black";
// In the camp the wolf sits. The picture of the body has a version for worn boots
// (b) and gloves (g), so bare paws never show from under them. An unarmed wolf rests
// both arms on its knees. With a weapon it holds the sword upright, the tip on the
// ground: the lap covers the lowered arm, then come the sword and the hand around it
// (h). With a sword the gloves are whole armoured arms with pauldrons, whatever armour
// is under them (its version h), so head, braid and clasps come once more on top (top).
// Helmet and shield are shown only on the hero screen: here the face stays open
// and a shield of true size has no room.
export function campLayers(items){
 const on=Object.fromEntries(equipped(items).map(({slot,name})=>[slot,name])),armed=on.weapon!==bare.weapon,worn=(on.boots?"b":"")+(on.gloves?armed?"h":"g":"");
 return [{slot:"armor",name:on.armor+(worn&&"-"+worn)},{slot:"amulet",name:on.amulet},{slot:"boots",name:on.boots},{slot:"lap",name:armed?"lap-"+on.armor+(on.gloves?"-g":""):null},{slot:"weapon",name:armed?on.weapon:null},{slot:"gloves",name:on.gloves?on.gloves+(armed?"-h":""):armed?"hand":null},{slot:"top",name:on.gloves&&armed?"top-"+on.armor:null}];
}
export const campBag="./assets/scenes/wolf/bag.webp";
// The log is a picture of its own under the wolf: only the wolf lights up.
export const campSeat=(form,items)=>"./assets/scenes/wolf/"+coat(form,true)+"-log-"+equipped(items)[0].name+".webp";
export const campWolf=(form,name)=>"./assets/scenes/wolf/"+(name.startsWith("weapon")?"":coat(form,(form==="marked"?/^(?:amulet|gloves|boots|lap)/:/^(?:amulet|gloves|lap)/).test(name))+"-")+name+".webp";
export const portraitWolf=(form,name)=>"./assets/characters/wolf/gear/"+(/^(?:weapon|hand).*-g$/.test(name)?"black":coat(form,(form==="marked"?/^(?:amulet|boots|gloves|shield|helmet)/:/^(?:amulet|boots|gloves|shield)/).test(name)))+"/"+name+".webp";
// In a fight the wolf stands ready to strike, a painting taken apart by slots. The
// stance is painted in full plate, so an empty slot of armour, boots or gloves shows
// the plain steel one; without a helmet the face is open, without a weapon the
// right hand is empty. A he-wolf without a shield has an arm of his own, bent before the chest: the painted one is cut away under it.
export function fightLayers(form,items){
 const on=Object.fromEntries((items??[]).filter(i=>i.equipped&&rarities.includes(i.rarity)).map(i=>[i.slot,i.rarity])),gloves=on.gloves??"common",own=!on.shield;
 // A she-wolf without a shield is a painting of her own, taken apart the same way.
 if(!on.shield&&["silver","shadow"].includes(form))return [["armor",on.armor??"common"],["paws",form],["boots",on.boots??"common"],...(on.helmet?[["neck",form],["helmet",on.helmet]]:[["head",form]]),["fist",gloves],["weapon",on.weapon],["gloves",gloves]].filter(l=>l[1]).map(([slot,name])=>({slot,name:"she_"+slot+"_"+name}));
 return [["armor","armor_"+(on.armor??"common")],...(own?[["cut","arm_cut"],["arm","arm_"+(on.armor??"common")],["fist","fist_"+gloves]]:[]),["boots","boots_"+(on.boots??"common")],["helmet",on.helmet?"helmet_"+on.helmet:"head_"+(["silver","shadow","marked"].includes(form)?form:"black")],["shield",on.shield&&"shield_"+on.shield],["weapon",on.weapon&&"weapon_"+on.weapon],["gloves","gloves_"+gloves]].filter(l=>l[1]).map(([slot,name])=>({slot,name}));
}
export const fightWolf=name=>"./assets/battle/hero/"+name+".webp";
