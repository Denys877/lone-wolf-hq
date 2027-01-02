// What may stand where on the map. One rule for everything that is not ground itself: loot, lairs, stones and trees.
// The server asks it before a lair is settled or moved, the page before it offers a cell, docs/clan-empire/roads.mjs
// when it looks for places of loot, and map-rules.test.mjs walks with it over the whole land.
import {at,blockOf} from "./map-world.mjs";
import {middle} from "./map-ground.mjs";
import {onRoad,trail} from "./map-land.mjs";
import {beside,depthAt} from "./map-water.mjs";
import {peaks,tall} from "./map-peaks.mjs";
// How many points of an oval meet a condition: w and h are half of its width and depth.
const OVAL=[];for(let j=-3;j<=3;j++)for(let i=-4;i<=4;i++)if((i/4)**2+(j/3)**2<=1.1)OVAL.push([i/4,j/3]);
const count=(x,y,w,h,f)=>OVAL.reduce((n,[i,j])=>n+(f(x+i*w,y+j*h)?1:0),0);
export const wet=(x,y,w,h,deep=-4)=>count(x,y,w,h,(a,b)=>depthAt(a,b)>deep)>0;
// A mountain whose picture would meet something w wide on both sides, from `up` above its foot to `down` below it.
const ROW=512;let rows=null;
export function behindPeak(x,y,w,up,down){
 if(!rows){rows=new Map();for(const p of peaks)for(let j=Math.floor((p.y-tall(p)-200)/ROW);j<=Math.floor((p.y+300)/ROW);j++){if(!rows.has(j))rows.set(j,[]);rows.get(j).push(p);}}
 return (rows.get(Math.floor(y/ROW))??[]).some(p=>Math.abs(p.x-x)<p.w*.44+w&&y>p.y-tall(p)-down&&y<p.y+p.w*.06+up);
}
// court(x,y,r) knows the square and the road of the palace; the picture of the palace is not loaded for a rule.
// Loot: why it cannot stand in the middle of this cell, or "". The whole picture counts, not only its foot.
export function placeClash(cell,court,ease=1){
 const {x,y}=middle(cell);
 return court(x,y,60)?"palace":beside(x,y-10,70*ease)?"bridge":onRoad(x,y-28,98*ease,63*ease)?"road":wet(x,y-4,104*ease,58*ease)||depthAt(x,y)>-20?"water":behindPeak(x,y,94*ease,80*ease,36)?"rock":"";
}
// A lair: its walls may not stand in water, on a bridge or on a road. A rock beside it gives way by itself, see room().
const known=new Map();
export function homeClash(cell){
 const c=blockOf(cell).cells[0];if(known.has(c))return known.get(c);
 const p=at(c),x=(p.x+1)*128,y=(p.y+1)*128+4;
 const why=beside(x,y,84)?"bridge":count(x,y,110,76,(a,b)=>depthAt(a,b)>0)>1?"water":count(x,y,106,70,(a,b)=>trail(a,b)>.4)>1?"road":"";
 known.set(c,why);return why;
}
const SIDES=[[-1.4,-.2],[1.4,-.2],[0,-1],[0,.6]];
// A stone, a log or a tree with its foot at x, y and r around it.
export function natureClash({k,x,y,r}){
 const stone=k==="rock"||k==="stones";
 if(stone?onRoad(x,y-r*.5,r*1.35,r):onRoad(x,y,r))return "road";
 return (stone||k==="log")&&SIDES.some(([i,j])=>depthAt(x+i*r,y+j*r)>-10)?"water":"";
}
