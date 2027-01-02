import {FIRE} from "./camp-fire.mjs";
import {WIND} from "./camp-wind.mjs";
import {SKY} from "./camp-moon.mjs";
import {TRAIL} from "./camp-guest.mjs";
import {PITS,RAISE} from "./camp-pits.mjs";
import {campTime} from "./camp-time.mjs";
// The camp: a painting per stage of the lair and the player's own wolf by the
// fire. There are no signs: a tapped object lights up and opens its section.
// Numbers are pixels of the 1024 x 1536 paintings, in which every object keeps
// its place: box = [left, top, right, bottom] is where a tap counts, at = the
// centre of its mark ("!" or a gift), always on the 32-pixel grid (see SIZES.md).
// over = the sky that goes on above the painting, for a screen taller than it is.
export const SCENE=Object.freeze({width:1024,height:1536,top:285,visible:1110,over:400});
// The wolf sits on a log between the board and the fire, its backpack leans on the stump.
export const WOLF={left:16,top:664,width:480,height:640},BAG={left:832,top:1056,width:184,height:206};
// Light in the shape of an object, laid over the painting: [left, top, right, bottom].
export const GLOWS=Object.freeze({guide:[108,360,324,588],map:[12,564,256,756],quests:[8,692,260,928],daily:[508,828,880,988],fire:[412,908,688,1140],"craft-0":[608,952,944,1256],"craft-2":[576,956,968,1264],"craft-3":[580,956,980,1260],hunt:[220,512,392,716],"shop-0":[768,528,1316,976],"shop-2":[768,512,1320,988],"shop-3":[760,500,1336,988],"lair-0":[376,448,772,780],"lair-2":[304,316,788,756],"lair-3":[256,160,992,736],"hunt-3":[198,573,298,693],"eyes-3":[214,596,282,667],"clan-0":[768,376,988,688],"clan-2":[776,384,976,692],"clan-3":[772,380,992,692]});
export const EYES=[248,552,364,672];
// Later objects lie over earlier ones. shape cuts a box down to the object itself.
export const SPOTS=[
 {id:"lair",box:[400,300,790,784],at:[608,672]},
 {id:"clan",box:[784,384,976,680],at:[864,384]},
 {id:"guide",box:[8,380,284,580],at:[288,384]},
 // One board, two buttons: the map above its middle beam, the notes below it.
 {id:"map",box:[8,556,264,724],at:[224,608]},
 {id:"quests",box:[8,724,264,908],at:[96,800]},
 {id:"hunt",box:[228,532,404,704],at:[352,576]},
 {id:"shop",box:[744,540,1024,968],shape:[[84,0],[100,0],[100,100],[42,100],[0,82],[36,38]],
  // With the land beside the painting the whole tent is there to tap.
  wide:{box:[744,540,1320,968],shape:[[42,0],[48,0],[82,35],[100,78],[86,100],[20,100],[0,82],[17,38]]}},
 {id:"daily",box:[532,824,864,992],at:[768,864]},
 {id:"fire",box:[432,912,664,1116],at:[480,960]},
 {id:"craft",box:[640,964,928,1220]},
 {id:"hero",box:[56,680,488,1304],at:[352,768],shape:[[30,0],[64,0],[66,28],[86,40],[90,66],[100,100],[0,100],[0,52],[12,30],[30,24]]},
 {id:"bag",box:[840,1064,1008,1264]}
];
export const campGlow=name=>"./assets/scenes/glow/"+name+".webp";
// The painting of a level of the lair: an empty clearing (0-3), a hall with a palisade (4-9), a fortress (10).
export const stageOf=level=>level<4?0:level<10?2:3;
// What stands on the clearing is a picture of its own over it, always in the same
// place: nothing until the lair is founded, a tent (1), then a wooden hut (2-3).
export const homeOf=level=>level<1?null:level<2?"tent":level<4?"hut":null;
// The hut has smoke over its chimney, a cell of its own in the sheet of the wind.
export const airOf=(home,stage)=>home==="hut"?1:stage;
// Fills the screen and cuts only sky first. A very wide or low screen gets the
// whole camp with the land on both sides of it instead of a slice, a tall one the
// whole camp with more sky over it; top is then the height of that sky.
export function campFrame(width,height){
 const s=Math.min(Math.max(width/SCENE.width,height/(SCENE.height+SCENE.over)),height/SCENE.visible),extra=SCENE.height*s-height;
 return {scale:s,left:(width-SCENE.width*s)/2,top:-Math.min(extra,SCENE.top*s)};
}

// The looks of the camp. One line decides which is shown: "day" or "night".
// By day a tall screen gets the tall painting and a wide one the panorama, each
// with its own places; both are whole pictures, so nothing is stretched or joined.
// Every look names: its size, its pictures (a path without the folder and the
// ending), and where things lie in it. frame(width, height, pads) fills a screen;
// pads = what menus cover at its left and right.
export const scenePath=name=>"./assets/scenes/"+name+".webp";
const box=({left,top,width,height})=>[left,top,left+width,top+height],byId=list=>Object.fromEntries(list.map(({id,...s})=>[id,s]));
const pits=Object.fromEntries(Object.entries(PITS).filter(([,p])=>p.art).map(([id,p])=>[id,p.art]));
const NIGHT=Object.freeze({id:"night",day:false,width:SCENE.width,height:SCENE.height,frame:campFrame,
 scene:stage=>"camp-"+stage,over:stage=>"camp-"+stage+"-over",side:(stage,side)=>"camp-"+stage+"-"+side,seat:true,
 wolf:box(WOLF),bag:box(BAG),eyes:EYES,spots:byId(SPOTS),glows:GLOWS,glow:name=>"glow/"+name,
 spots3:Object.freeze({lair:{box:[288,200,976,716],at:[608,672]},hunt:{box:[196,532,364,704],at:[288,544]}}),
 home:Object.freeze({box:[340,420,800,800],picture:id=>"home/"+id+"-night"}),
 fire:FIRE,cell:stage=>stage+1,pits,raise:RAISE,wind:WIND,sky:SKY,trail:TRAIL,light:[553,1029]});
// The tall day painting keeps the objects where the night has them, and there is
// no land beside it: a wide screen has its own.
const sunny=id=>"home/"+id+"-day";
const TALL=Object.freeze({...NIGHT,id:"tall",day:true,seat:false,side:null,scene:stage=>"day/tall-"+stage,over:()=>"day/tall-over",
 frame(width,height){
  const s=Math.max(width/SCENE.width,height/(SCENE.height+SCENE.over)),extra=SCENE.height*s-height;
  return {scale:s,left:(width-SCENE.width*s)/2,top:-Math.min(extra,SCENE.top*s)};
 },
 glows:Object.freeze({...GLOWS,"lair-0":[377,416,773,748]}),home:Object.freeze({...NIGHT.home,picture:sunny}),
 fire:Object.freeze({box:FIRE.box,sheet:"day/fire",cells:3}),cell:()=>1,
 wind:Object.freeze({...WIND,sheet:"day/wind-tall",haze:Object.freeze([.8,.84,.91])}),
 sky:Object.freeze({...SKY,sheet:"day/sky-tall",bare:true})});
// The panorama. key = from the pole of the sign to the far edge of the tent: this
// stays in sight; spare = rows of sky that may go first on a very low screen.
const PAN=Object.freeze({width:3000,height:1000,key:[1018,2310],spare:[40,85]});
const WIDE=Object.freeze({id:"wide",day:true,width:PAN.width,height:PAN.height,seat:false,side:null,scene:stage=>"day/wide-"+stage,over:()=>null,
 frame(width,height,[before,after]=[0,0]){
  const s=Math.max(width/PAN.width,height/PAN.height),[a,b]=PAN.key,free=(width-before-after)/s,extra=PAN.height-height/s;
  const from=free<b-a?a:(a+b-free)/2,left=Math.min(0,Math.max(width-PAN.width*s,before-from*s));
  return {scale:s,left,top:-(Math.min(extra,PAN.spare[0])+Math.max(0,extra-PAN.spare[0]-PAN.spare[1])/2)*s};
 },
 wolf:[1054,374,1472,931],bag:[1806,711,1974,899],eyes:[1238,271,1342,379],
 spots:Object.freeze({
  lair:{box:[1320,40,1745,446],at:[1640,392]},
  clan:{box:[1764,128,1930,384],at:[1840,128]},
  guide:{box:[1032,40,1300,286],at:[1296,104]},
  map:{box:[1030,256,1250,414],at:[1216,344]},
  quests:{box:[1030,414,1250,600],at:[1072,448]},
  hunt:{box:[1222,250,1382,414],at:[1336,296]},
  shop:{box:[1735,236,2315,642],shape:[[41,0],[63,28],[83,43],[100,84],[73,91],[53,90],[52,98],[43,100],[31,97],[29,90],[1,79],[12,42],[25,31],[34,17]]},
  daily:{box:[1504,504,1832,664],at:[1736,560]},
  fire:{box:[1421,590,1645,768],at:[1464,640]},
  craft:{box:[1620,648,1850,880]},
  hero:{box:[1088,388,1466,931],at:[1352,464],shape:[[30,0],[64,0],[66,28],[86,40],[90,66],[100,100],[0,100],[0,52],[12,30],[30,24]]},
  bag:{box:[1814,716,1970,896]}
 }),
 glows:Object.freeze({guide:[1120,96,1312,304],map:[1024,272,1264,432],quests:[1024,400,1264,608],daily:[1488,512,1856,656],fire:[1408,576,1664,784],craft:[1552,640,1872,896],hunt:[1213,235,1368,419],shop:[1728,224,2336,656],clan:[1744,112,1952,400],"lair-0":[1360,144,1744,464],"lair-2":[1296,32,1792,464],"lair-3":[1264,16,1840,464],"hunt-3":[1217,275,1296,370],"eyes-3":[1230,293,1284,349]}),
 spots3:Object.freeze({lair:{box:[1288,40,1838,446],at:[1640,392]},hunt:{box:[1206,250,1366,414],at:[1288,264]}}),
 glow:name=>/^(?:hunt|pit|eyes)\b/.test(name)?"glow/"+name:"day/glow/"+name,home:Object.freeze({box:[1306,136,1733.8,489.4],picture:sunny}),
 fire:Object.freeze({box:Object.freeze([1453,515,1634.5,726.7]),sheet:"day/fire",cells:3}),cell:()=>2,
 pits:Object.freeze({elders:[1402,564,1663,779],moon:[1402,582,1663,779]}),raise:15,
 wind:Object.freeze({box:Object.freeze([600,0,2640,460]),size:[3000,1000],sheet:"day/wind-wide",grid:[2,2],flag:[1449,70,121],haze:TALL.wind.haze}),
 sky:Object.freeze({box:[1560,0,1910,240],size:[3000,1000],moon:220,low:150,air:34,at:[[1692,42],[1692,42],[1692,42],[1692,42]],sink:[1692,1692,1692,1692],face:".86",sheet:"day/sky-wide",bare:true}),
 trail:Object.freeze({box:[1470,790,1618,996],art:[1440,795,1728,993],at:[1540,816]}),light:[1543,686]});
export const CAMP_VIEWS=Object.freeze({night:NIGHT,tall:TALL,wide:WIDE});
// The painting for a screen of this size.
export const campView=(width,height,time=campTime())=>time==="night"?NIGHT:width>height?WIDE:TALL;
// Something of an object may have one picture for all stages of the lair.
export const glowName=(view,id,stage)=>view.glows[id+"-"+stage]?id+"-"+stage:id;
// The fortress is wider than what stood there before it: it is tapped as wide as it
// is, and the wolves look out from the smaller wood between it and the board.
export const spotOf=(view,id,stage)=>stage===3&&view.spots3[id]||view.spots[id];
// What menus cover at both sides of the camp: the padding of its box.
export function campPads(root){
 const s=root.ownerDocument?.defaultView?.getComputedStyle?.(root);
 return [s?.paddingLeft,s?.paddingRight].map(v=>parseFloat(v)||0);
}
// Follows the size of root and the choice of day or night. look() is called at each layout; the other painting
// takes over only when it has arrived, until then the old one fills the screen.
// home() names what stands on the clearing: its picture comes together with the painting.
export function followView({doc,root,time=campTime,stage,home=()=>null,turn}){
 const win=doc.defaultView,size=()=>root.clientWidth>0&&root.clientHeight>0?[root.clientWidth,root.clientHeight]:[win?.innerWidth??390,win?.innerHeight??844];
 const fit=()=>campView(...size(),typeof time==="function"?time():time);let view=fit(),coming=null;
 return Object.freeze({get view(){return view;},
  // true = nothing is on the screen yet, so the fitting view is taken at once.
  look(fresh=false){
   const next=fit();
   if(next===view){coming=null;return;}
   if(fresh){view=next;coming=null;turn(null);return;}
   if(coming===next)return;
   coming=next;const place=stage(),id=home(),paths=[next.scene(place),...id?[next.home.picture(id)]:[]].map(scenePath);let left=paths.length;
   const pictures=paths.map(()=>{const img=doc.createElement("img");img.alt="";img.draggable=false;img.onload=()=>{if(coming!==next||--left)return;coming=null;view=next;turn(pictures[0],place,pictures[1]&&{img:pictures[1],path:paths[1]});};img.onerror=()=>{if(coming===next)coming=null;};return img;});
   pictures.forEach((img,i)=>{img.src=new URL(paths[i],import.meta.url).href;});
  }
 });
}
// The panorama is wider than any phone: there its wind is drawn in the size of the
// screen, two dots to a point at most, and not in the full size of the painting.
export function windSize({day,width,height,wind:{box:[l,t,r,b]}},win){
 const a=win?.screen?.width,c=win?.screen?.height,k=day&&a>0&&c>0?Math.min(1,Math.max(Math.max(a,c)/Math.max(width,height),Math.min(a,c)/Math.min(width,height))*Math.min(2,win.devicePixelRatio||1)):1;
 return [Math.round((r-l)*k),Math.round((b-t)*k)];
}
