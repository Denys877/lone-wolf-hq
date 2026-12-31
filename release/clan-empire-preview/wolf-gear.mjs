// The wolf wears what the player has equipped. Every piece is its own picture on
// the same canvas, so they are simply laid over each other from the skin outwards.
// Armour already contains the body under it; a weapon already contains the fist.
export const GEAR=Object.freeze(["armor","amulet","boots","gloves","weapon","helmet","shield"]);
import {SETS,SET_IDS,artOf,isLook,lookOf} from "./set-world.mjs";
const bare={armor:"body",weapon:"hand"};
// The sword goes through the hand: the palm behind the hilt, the fingers and the thumb
// in front of it. In gloves (g) both hands wear steel, else both are bare paws.
// Under a helmet the body has no head of its own (h), so the helmet can be the size
// of the head and no ears or cheeks look out from behind it.
// items: the inventory as the server sent it. Slots without a picture are ignored.
// The portrait and the camp have pictures of every set; the fight borrows a painted look.
// What a set hangs on the shoulders or behind the back is part of the picture of its armour.
const equipped=items=>GEAR.map(slot=>{
  const item=Array.isArray(items)?items.find(i=>i?.equipped===true&&i.slot===slot&&isLook(lookOf(i))):null;
  return {slot,name:item?slot+"_"+lookOf(item):bare[slot]??null};
 });
export function wolfLayers(items){
 const layers=equipped(items),on=slot=>{const n=layers.find(l=>l.slot===slot).name;return !!n&&n!==bare[slot];},steel=on("gloves"),hat=layers.find(l=>l.slot==="helmet").name;
 // A hood or a crown leaves the face open.
 return layers.map(l=>l.slot==="armor"&&hat&&!SETS[hat.split("_")[1]]?.head?{...l,name:l.name+"-h"}:l.slot==="weapon"&&steel?{...l,name:l.name+"-g"}:l);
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
// The helmets and shields of the sets fit all four.
const shared=new RegExp("^(?:(?:weapon|hand).*-g|(?:helmet|shield)_(?:"+SET_IDS.join("|")+"))$");
export const portraitWolf=(form,name)=>"./assets/characters/wolf/gear/"+(shared.test(name)?"black":coat(form,(form==="marked"?/^(?:amulet|boots|gloves|shield|helmet)/:/^(?:amulet|boots|gloves|shield)/).test(name)))+"/"+name+".webp";
// In a fight the wolf stands ready to strike, a painting in full plate taken apart by
// slots: an empty slot of armour, boots or gloves shows the plain steel one. A he-wolf
// without a shield has an arm of his own over the one cut away; a she-wolf is another
// painting then, and her helmets, with the ears of her coat, are hers alone.
export function fightLayers(form,items){
 const on=Object.fromEntries((items??[]).filter(i=>i.equipped&&isLook(lookOf(i))).map(i=>[i.slot,artOf(i.slot,lookOf(i))])),{armor="common",boots="common",gloves="common",helmet,shield,weapon}=on;
 const she=["silver","shadow"].includes(form),own=!shield,alone=she&&own,her=alone?"she_":"her_",all=alone?her:"";
 return [["armor",armor],...(alone?[["paws",form]]:own?[["cut","","arm_cut"],["arm",armor],["fist",gloves]]:[]),["boots",boots],
  ...(!helmet?[["helmet",form,all+"head_"+(she||form==="marked"?form:"black")]]:she?[["nape",form,her+"nape_"+form],["helmet",helmet,her+"helmet_"+helmet],["ears",form,her+"ears_"+form]]:[["helmet",helmet]]),
  ...(alone?[["fist",gloves]]:[]),["shield",shield],["weapon",weapon],["gloves",gloves]].filter(l=>l[1]!==undefined).map(([slot,kind,name=all+slot+"_"+kind])=>({slot,name}));
}
export const fightWolf=name=>"./assets/battle/hero/"+name+".webp";
