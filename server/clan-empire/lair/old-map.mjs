// The 30 by 30 map of the first weeks, kept only to move its lairs, squads and
// places to the big district, and back if that must be undone.
import {HOUR,SIZE,at,canLive,formerId} from "../../../release/clan-empire-preview/map-world.mjs";
export const OLD_SIZE=30;
const old=cell=>({x:cell%OLD_SIZE,y:Math.floor(cell/OLD_SIZE)}),N=OLD_SIZE*OLD_SIZE;
export const isOldCell=n=>Number.isInteger(n)&&n>=0&&n<N;
const ring=cell=>{const {x,y}=old(cell);return Math.min(x,y,OLD_SIZE-1-x,OLD_SIZE-1-y);},zone=cell=>{const r=ring(cell);return r<8?"green":r<12?"yellow":"red";};
const near=(a,b)=>{const p=old(a),q=old(b);return Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y));};
const BOSS=[434,435,464,465],FORTS=[371,348,582,588];
const land=(()=>{
 let seed=20261227;const pick=n=>(seed=seed*48271%2147483647)%n,taken=[...BOSS],points=[],rocks=[];
 const place=(where,gap)=>{for(;;){const c=pick(N);if(zone(c)===where&&ring(c)>0&&taken.every(t=>near(t,c)>gap)){taken.push(c);return c;}}};
 for(const [where,level,kinds] of [["red",4,{beast:2,vault:2}],["yellow",3,{vault:4,mine:3,wood:3,beast:4,ruins:3}],["green",0,{ruins:6,mine:12,wood:12,beast:14}]])
  for(const [kind,n] of Object.entries(kinds))for(let i=0;i<n;i++)points.push({id:"p"+points.length,cell:place(where,1),kind,level:level||1+i%2});
 for(const [where,n] of [["red",1],["yellow",6],["green",26]])for(let i=0;i<n;i++)rocks.push(place(where,1));
 return {points,rocks};
})();
const WAVE=3*HOUR,GROUPS=4,spread=(...kinds)=>kinds.flatMap(([kind,n])=>Array(n).fill(kind));
const SLOTS=[...spread(["vault",4],["beast",9],["mine",8],["wood",8],["ruins",3]).map(kind=>({kind,mid:true})),
 ...spread(["beast",6],["mine",6],["wood",6],["ruins",2]).map((kind,i)=>({kind,level:1+(i>>2)%2}))].map((s,i)=>({...s,i,group:i%GROUPS}));
const shuffle=(list,seed)=>{let s=seed%2147483646+1;s=s*48271%2147483647;const l=[...list];for(let i=l.length-1;i>0;i--){s=s*48271%2147483647;const j=s%(i+1);[l[i],l[j]]=[l[j],l[i]];}return l;};
const beside=(a,b)=>{const p=old(a),q=old(b);return Math.abs(p.x-q.x)+Math.abs(p.y-q.y)<2;};
const middle=[...Array(N).keys()].filter(c=>zone(c)!=="green"&&(old(c).x+old(c).y)%2===1&&!FORTS.includes(c)&&![...BOSS,...land.rocks].some(b=>beside(b,c)));
const quiet=land.points.map(p=>p.cell).filter(c=>zone(c)==="green"),share=(list,seed)=>{const l=shuffle(list,seed);return Array.from({length:GROUPS},(_,g)=>l.filter((_,i)=>i%GROUPS===g));};
const sites=[share(middle,5),share(quiet,11)],waves=Array.from({length:GROUPS},()=>[]);
const depth=(c,kind)=>{const r=ring(c),level=r>=12?4:r>=10?3:2;return kind==="vault"?Math.max(3,level):level;};
export function oldPoint(id){
 const m=typeof id==="string"&&/^w(\d|[1-4]\d|5[01])\.(0|[1-9]\d{0,3})$/.exec(id);
 if(!m)return land.points.find(p=>p.id===id)??null;
 const slot=SLOTS[m[1]],known=waves[slot.group];
 while(known.length<=Number(m[2])){
  const k=known.length,before=new Set((known[k-1]??[]).map(p=>p.cell)),[mid,edge]=sites.map((s,j)=>shuffle(s[slot.group].filter(c=>!before.has(c)),(k*GROUPS+slot.group)*2+j+77));
  known.push(SLOTS.filter(s=>s.group===slot.group).map(s=>{const cell=(s.mid?mid:edge).pop();return {id:"w"+s.i+"."+k,cell,kind:s.kind,level:s.level??depth(cell,s.kind)};}));
 }
 return known[Number(m[2])].find(p=>p.id===id);
}
// The same corner of the world, drawn wider: neighbours stay neighbours.
const wide=n=>n<OLD_SIZE/2?Math.floor(n*SIZE/OLD_SIZE)+2:SIZE-1-wide(OLD_SIZE-1-n);
export const movedCell=cell=>{const {x,y}=old(cell);return wide(y)*SIZE+wide(x);};
// Lairs never stand on a mountain or a place, so the next free cell may be meant.
// One step at most, therefore any two lairs keep at least four cells between them.
export function movedHome(cell){
 const c=movedCell(cell);
 if(zone(cell)!=="green")return c;
 for(const step of [0,-1,1,-SIZE,SIZE,-SIZE-1,-SIZE+1,SIZE-1,SIZE+1])if(canLive(c+step))return c+step;
 throw Error("district_no_room");
}
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const cellOf=(cell,where)=>{if(!isOldCell(cell))throw Error("district_bad_cell");return where(cell);};
// Nothing but coordinates changes: levels, squads, their times and loot stay.
export function movedLair(state){
 if(!plain(state))return state;
 const s=structuredClone(state),{map,army}=s;
 if(plain(map)){map.home=cellOf(map.home,movedHome);map.used=[];if(plain(map.spy))map.spy.home=cellOf(map.spy.home,movedHome);}
 if(plain(army?.strike))army.strike.home=cellOf(army.strike.home,movedHome);
 if(plain(army?.march)){const p=oldPoint(army.march.p);if(!p)throw Error("district_bad_place");army.march.p=formerId(p,movedCell(p.cell));}
 return s;
}
export function movedFort(state){
 const s=structuredClone(state);
 for(const list of [s.squads,s.coming,s.gone])for(const squad of list??[])squad.h=cellOf(squad.h,movedHome);
 return s;
}
// Undoing the move: the saved lair gives back its cell, whoever settled or moved
// later gets the nearest free cell of the small map.
export function formerHome(cell,taken){
 const {x,y}=at(cell),aim={x:Math.min(OLD_SIZE-1,Math.floor(x*OLD_SIZE/SIZE)),y:Math.min(OLD_SIZE-1,Math.floor(y*OLD_SIZE/SIZE))};
 const solid=new Set([...land.points.map(p=>p.cell),...land.rocks]),far=c=>Math.hypot(old(c).x-aim.x,old(c).y-aim.y);
 const free=[...Array(N).keys()].filter(c=>zone(c)==="green"&&!solid.has(c)&&!taken.has(c)).sort((a,b)=>far(a)-far(b));
 if(!free.length)throw Error("district_no_room");
 return free[0];
}
