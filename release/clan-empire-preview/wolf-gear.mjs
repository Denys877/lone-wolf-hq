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
export function campLayers(items){
 const on=Object.fromEntries(equipped(items).map(({slot,name})=>[slot,name])),armed=on.weapon!==bare.weapon,worn=(on.boots?"b":"")+(on.gloves?armed?"h":"g":"");
 return [{slot:"armor",name:on.armor+(worn&&"-"+worn)},{slot:"amulet",name:on.amulet},{slot:"boots",name:on.boots},{slot:"lap",name:armed?"lap-"+on.armor+(on.gloves?"-g":""):null},{slot:"weapon",name:armed?on.weapon:null},{slot:"gloves",name:on.gloves?on.gloves+(armed?"-h":""):armed?"hand":null},{slot:"top",name:on.gloves&&armed?"top-"+on.armor:null}];
}
// What stands on the head and beside the log in the camp. at: left, top, width and
// height on the 720 x 960 sheet of the seated wolf, for a wolf and for a she-wolf.
// cut: along this line, just inside the helmet, the head under it ends, so its own
// ears and muzzle never look out. A crown and a circlet leave the head whole.
// The she-wolf's mane extends behind the closed visor. Keep the braid and collar
// beneath the helmet, but cut the exposed nape and muzzle off both headed layers.
const FEMALE_CLOSED="235,232 250,239 266,240 280,229 294,205 308,181 326,164 343,162 371,179 397,195 410,215 424,230 444,232 458,204";
const HOOD="315,45 354,43 388,47 425,27 429,87 447,108 448,153 480,202 480,204";
const HATS=Object.freeze({
 fenrir:{at:[[262,34,202,234],[274,30,202,234]],cut:["300,106 305,80 308,80 316,54 348,82 367,84 410,85 436,66 438,114 445,121 448,140 437,171 434,204",FEMALE_CLOSED]},
 north:{at:[[266,38,195,222],[278,35,195,222]],cut:["300,71 307,57 336,86 367,85 382,91 399,91 431,64 443,204",FEMALE_CLOSED]},
 moon:{at:[[206,7,300,320],[206,7,300,320]],cut:["300,36 "+HOOD,"300,36 "+HOOD],lined:true},
 shade:{at:[[210,13,300,320],[210,13,300,320]],cut:["300,40 317,49 350,45 368,51 390,51 424,34 427,88 437,111 446,121 447,152 479,194 474,204","300,40 317,49 350,45 368,51 390,51 424,34 427,88 437,111 446,121 447,152 479,194 474,204"],lined:true},
 lord:{at:[[308,96,131,55],[314,92,131,55]]},
 emperor:{at:[[305,90,126,50],[312,86,126,50]]}
});
// The five ordinary helmets are the pictures of the hall, 512 x 768, a little larger.
const PLAIN={at:[[-72,16,849.92,1274.88],[-91,12,860,1290]],cut:["300,156 312,141 313,118 330,63 356,98 378,96 399,99 416,74 423,111 424,141 432,156 433,167 430,189 423,204",FEMALE_CLOSED]};
// Alpha bounds (x, y, width, height, contact centre) measured on each shield
// image, not its transparent 512 × 768 portrait canvas. All shield tips
// meet the same ground plane as the paws and the sword; the buckler stays small.
const SHIELDS=Object.freeze({
 common:[246,159,227,296,400],uncommon:[240,160,238,296,396],rare:[237,158,244,298,396],
 epic:[244,157,228,300,398],legendary:[245,156,228,301,398],
 moon:[308,271,161,163,388],north:[300,182,176,338,389],
 shade:[4,3,348,606,207],fenrir:[293,203,192,299,389],
 lord:[294,212,189,281,387],emperor:[287,200,203,305,389]
});
const FLOOR=936;
function campShield(form,name){
 const look=name.split("_")[1],[x,y,w,h,tip]=SHIELDS[look],shade=look==="shade",small=look==="moon";
 const scale=Math.min((small?230:340)/h,255/w),left=shade?25:look==="north"?24:12;
 const at=place([left-x*scale,FLOOR-(y+h)*scale,(shade?356:512)*scale,(shade?612:768)*scale]);
 return {path:shade?"./assets/scenes/wolf/shield_shade.webp":portraitWolf(form,name),at,
  ground:{left:(left+(tip-x)*scale)/7.2+"%",top:FLOOR/9.6+"%",width:Math.max(58,Math.min(110,w*scale*.36))/7.2+"%"}};
}
const LINING=[303,91,171,152];
const place=([x,y,w,h])=>({left:x/7.2+"%",top:y/9.6+"%",width:w/7.2+"%",height:h/9.6+"%"});
const outline=cut=>"polygon(0 -10%,"+(Number(cut.split(",")[0])/7.2).toFixed(2)+"% -10%,"+cut.split(" ").map(p=>{const [x,y]=p.split(",");return (x/7.2).toFixed(2)+"% "+(y/9.6).toFixed(2)+"%";}).join(",")+",100% 21.35%,100% 100%,0 100%)";
// Everything the head and the log carry: pictures with their places, and the line for the head.
export function campCrest(form,items){
 const on=Object.fromEntries(equipped(items).map(({slot,name})=>[slot,name])),her=["silver","shadow"].includes(form)?1:0,look=on.helmet?.split("_")[1],hat=look?HATS[look]??PLAIN:null;
 return {helmet:hat?{path:hat===PLAIN?portraitWolf(form,on.helmet):"./assets/scenes/wolf/"+on.helmet+".webp",at:place(hat.at[her])}:null,
  lining:hat?.lined?{path:"./assets/scenes/wolf/lining.webp",at:place(LINING)}:null,cut:hat?.cut?outline(hat.cut[her]):"",
  shield:on.shield?campShield(form,on.shield):null};
}
// The layers the head is painted on; only they end at the line.
export const HEADED=Object.freeze(["armor","top"]);
// A helmet or a shield can be put out of sight. Only the pictures change: the thing stays
// worn, and what is worn is what the server counts. The choice is kept on this device.
export const HIDEABLE=Object.freeze(["helmet","shield"]);
// At the camp, whether it is ours or another wolf\'s, every face stays open.
// This is only a drawing filter: the inventory, hall and battles keep all equipment.
export const campVisibleGear=items=>Array.isArray(items)?items.filter(i=>!HIDEABLE.includes(i?.slot)):items;
const HIDDEN="clan-empire.hidden-gear",memory=new WeakMap();
export function hiddenGear(win){
 if(!win)return [];
 if(!memory.has(win)){let kept="";try{kept=win.localStorage.getItem(HIDDEN)??"";}catch{/* A private window shows everything. */}memory.set(win,HIDEABLE.filter(s=>kept.split(",").includes(s)));}
 return memory.get(win);
}
export function hideGear(win,slot,away){
 const now=HIDEABLE.filter(s=>s===slot?away:hiddenGear(win).includes(s));memory.set(win,now);
 try{if(now.length)win.localStorage.setItem(HIDDEN,now.join());else win.localStorage.removeItem(HIDDEN);}catch{/* Only for this visit then. */}
}
export const shownGear=(items,win)=>{const away=hiddenGear(win);return away.length&&Array.isArray(items)?items.filter(i=>!(i?.equipped&&away.includes(i.slot))):items;};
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
