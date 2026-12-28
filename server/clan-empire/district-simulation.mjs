// Fills a district with players exactly as the game does and reports what is left.
// Run: node server/clan-empire/district-simulation.mjs [share of settlers who move]
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {CAPACITY,GAP,SECTORS,SIZE,SLOTS,canLive,crowdOf,groundOf,isCell,near,pickHome,placesAt,tooClose,walk,at} from "../../release/clan-empire-preview/map-world.mjs";
const T=Date.UTC(2027,0,5,7);
export const randomOf=seed=>()=>(seed=seed*48271%2147483647)/2147483647;
const land=[...Array(SIZE*SIZE).keys()].filter(canLive);
export function freeCells(homes){
 const shut=new Uint8Array(SIZE*SIZE);
 for(const h of homes){const {x,y}=at(h);for(let j=Math.max(0,y-GAP+1);j<Math.min(SIZE,y+GAP);j++)for(let i=Math.max(0,x-GAP+1);i<Math.min(SIZE,x+GAP);i++)shut[j*SIZE+i]=1;}
 return land.filter(c=>!shut[c]);
}
// moves: the share of settlers who later use a move to a random free cell.
export function fill(count,{seed=1,moves=0}={}){
 const random=randomOf(seed),homes=[];
 for(let i=0;i<count;i++){
  const c=pickHome(homes,random);if(c===null)break;homes.push(c);
  if(random()<moves){const k=Math.floor(random()*homes.length),rest=homes.filter((_,j)=>j!==k),free=freeCells(rest);if(free.length)homes[k]=free[Math.floor(random()*free.length)];}
 }
 return homes;
}
export function report(homes,now=T){
 const crowd=crowdOf(homes),places=placesAt(now,crowd),open=freeCells(homes),kinds={};for(const p of places)kinds[p.kind]=(kinds[p.kind]??0)+1;
 // How many more would still fit one after another, wherever they like.
 const random=randomOf(77);let spare=0,l=open,all=[...homes];while(l.length){const c=l[Math.floor(random()*l.length)];spare++;l=l.filter(o=>near(o,c)>=GAP);all.push(c);}
 const near5=homes.map(h=>places.filter(p=>near(p.cell,h)<=12).length).sort((a,b)=>a-b);
 const nearest=homes.map(h=>places.reduce((m,p)=>Math.min(m,walk(h,p.cell)),Infinity)/1000).sort((a,b)=>a-b),neighbour=homes.map((h,i)=>homes.reduce((m,o,j)=>j===i?m:Math.min(m,near(o,h)),999)).sort((a,b)=>a-b);
 const used=crowd.filter((_,s)=>groundOf(s).belt==="green");
 return {lairs:homes.length,free:open.length,spare,places:places.length,kinds,sector:[Math.min(...used),Math.max(...used)],nearestPlaceSeconds:[nearest[nearest.length>>1],nearest.at(-1)],within12:near5[0],neighbourCells:[neighbour[0],neighbour[neighbour.length>>1]]};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 console.log(`district ${SIZE}x${SIZE}, ${SECTORS} sectors, ${land.length} cells to live on, capacity ${CAPACITY}`);
 for(const moves of process.argv[2]?[Number(process.argv[2])]:[0,.3,1])for(const n of [100,250,500,750,1000])for(const seed of [1,2,3])console.log(JSON.stringify({moves,seed,...report(fill(n,{seed,moves}))}));
}
