// Moves every place of loot off the roads, the bridges and the way to the palace, and writes the list into map-world.mjs:
//   node docs/clan-empire/roads.mjs [--check]
// The whole picture of a place counts, not only its foot.
// A place goes to the nearest cell of its own sector with the same level, away from water, rocks, roads and other places.
import {readFileSync,writeFileSync} from "node:fs";
const file=new URL("../../release/clan-empire-preview/map-world.mjs",import.meta.url),text=readFileSync(file,"utf8"),mark=/\/\*aside\*\/"[^"]*"\/\*end\*\//,bare=text.replace(mark,'/*aside*/""/*end*/');
if(!mark.test(text))throw Error("no mark");
writeFileSync(file,bare);
try{
 const {BOSS_SPOTS,GREEN,PALACE,SECTOR,SECTORS,SIZE,at,groundOf,inYard,near,sectorOf}=await import("../../release/clan-empire-preview/map-world.mjs");
 const {castle,middle}=await import("../../release/clan-empire-preview/map-ground.mjs"),{onRoad}=await import("../../release/clan-empire-preview/map-land.mjs");
 const {depthAt}=await import("../../release/clan-empire-preview/map-water.mjs"),{peaks,tall}=await import("../../release/clan-empire-preview/map-peaks.mjs"),{onCourt}=await import("../../release/clan-empire-preview/map-palace.mjs");
 const ring=c=>{const {x,y}=at(c);return Math.min(x,y,SIZE-1-x,SIZE-1-y);},road=(c,w)=>{const p=middle(c);return onRoad(p.x,p.y-28,w,w*.64)||onCourt(p.x,p.y,w*.6);};
 const dry=(c,wet)=>{const p=middle(c);return [[0,0],[-118,0],[118,0],[-86,-46],[86,-46],[-70,40],[70,40]].every(([x,y])=>depthAt(p.x+x,p.y+y)<(x?wet:-40))&&!peaks.some(o=>Math.abs(o.x-p.x)<o.w*.46+52&&p.y>o.y-tall(o)-46&&p.y<o.y+o.w*.12+60);};
 const moves=[],tight=[];let far=0;
 for(let s=0;s<SECTORS;s++){
  const {sites,rocks,solid}=groundOf(s),stand=sites.flat(),taken=[...stand,...rocks.map(r=>r.cell)],x0=s%(SIZE/SECTOR)*SECTOR,y0=Math.floor(s/(SIZE/SECTOR))*SECTOR;
  for(const from of stand.filter(c=>road(c,98))){
   const a=at(from),list=[];for(let y=1;y<SECTOR-1;y++)for(let x=1;x<SECTOR-1;x++)list.push((y0+y)*SIZE+x0+x);
   const d=c=>{const p=at(c);return (p.x-a.x)**2+(p.y-a.y)**2;};
   list.sort((p,q)=>d(p)-d(q)||p-q);
   const fits=c=>!solid.has(c)&&![-1,0,1].some(y=>[-1,0,1].some(x=>inYard(c+y*SIZE+x)))&&ring(c)<GREEN/2===ring(from)<GREEN/2&&taken.every(t=>t===from||near(t,c)>1)&&[...PALACE.cells,...BOSS_SPOTS].every(t=>near(t,c)>2);
   // Around the palace there is little room: there a picture may come a little nearer to a road or to the water.
   let to;for(const [w,wet] of [[102,-4],[102,40],[80,40],[60,40]]){to=list.find(c=>fits(c)&&!road(c,w)&&dry(c,wet));if(to!==undefined){if(w<102)tight.push(from);break;}}
   if(to===undefined)throw Error("no room "+from);
   taken[taken.indexOf(from)]=to;moves.push([from,to]);far=Math.max(far,Math.sqrt(d(to)));
  }
 }
 const line=moves.map(m=>m.map(n=>n.toString(36)).join(".")).join(" "),next=text.replace(mark,'/*aside*/"'+line+'"/*end*/');
 console.log(moves.length+" places aside, the farthest by "+far.toFixed(1)+" cells, on average "+(moves.reduce((n,[a,b])=>n+Math.hypot(at(a).x-at(b).x,at(a).y-at(b).y),0)/moves.length).toFixed(2)+", "+line.length+" letters, "+tight.length+" nearer than they should");
 if(process.argv.includes("--check")&&next!==text)throw Error("the list is old");
 writeFileSync(file,next);
}catch(e){writeFileSync(file,text);throw e;}
