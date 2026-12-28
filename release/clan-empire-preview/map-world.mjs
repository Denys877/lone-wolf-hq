// The world map, shared by the server and the page: the same numbers decide a
// march and draw it. Mountains and homes never move: changing the seed or the
// counts of the land would put them under each other.
import {moonRoad} from "./moon.mjs";
export const SIZE=30,CELL_MS=30000,DAY=86400000,HOUR=3600000,ENERGY=10,MIN_MARCH=3;
export const DAILY=Object.freeze({gold:500,wood:800,items:20});
const minute=60000;
// work = time on the spot, rest = how long a place of the first map stays closed.
// Loot: a fixed find plus a share per carried load; head = gold for every warrior sent; materials: one piece per that many loads.
export const KINDS=Object.freeze({
 mine:{work:40*minute,rest:HOUR,head:3,gold:[0,0],wood:[0,0],materials:{ore:25},fight:false},
 wood:{work:40*minute,rest:HOUR,gold:[0,0],wood:[15,.5],materials:{},fight:false},
 beast:{work:5*minute,rest:HOUR,gold:[5,.1],wood:[0,0],materials:{meat:10,hide:15,claw:25},fight:true,energy:ENERGY},
 ruins:{work:20*minute,rest:3*HOUR,gold:[10,.2],wood:[0,0],materials:{hide:25,bone:25},fight:true},
 vault:{work:2*HOUR,rest:6*HOUR,gold:[25,.4],wood:[0,0],materials:{fang:30,essence:120},fight:true}
});
export const NEED=Object.freeze([0,25,60,140,320]),RICH=Object.freeze([0,1,1.25,1.6,2]);
export const at=cell=>({x:cell%SIZE,y:Math.floor(cell/SIZE)});
const ring=cell=>{const {x,y}=at(cell);return Math.min(x,y,SIZE-1-x,SIZE-1-y);};
// Quiet edge where players live, wild belt, and the red heart of the map.
export const zone=cell=>{const r=ring(cell);return r<8?"green":r<12?"yellow":"red";};
export const isCell=n=>Number.isInteger(n)&&n>=0&&n<SIZE*SIZE;
const near=(a,b)=>{const p=at(a),q=at(b);return Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y));};
// The four middle cells belong to the world boss.
export const BOSS_CELLS=Object.freeze([434,435,464,465]);
// Four strongholds around it, one for every quarter of the middle.
export const FORT_CELLS=Object.freeze([12*SIZE+11,11*SIZE+18,19*SIZE+12,19*SIZE+18]);
const land=(()=>{
 let seed=20261227;const pick=n=>(seed=seed*48271%2147483647)%n;
 const taken=[...BOSS_CELLS],points=[],rocks=[];
 const place=(where,gap)=>{for(let i=0;i<4000;i++){const c=pick(SIZE*SIZE);if(zone(c)===where&&ring(c)>0&&taken.every(t=>near(t,c)>gap)){taken.push(c);return c;}}throw Error("map_full");};
 const plan=[["red",4,{beast:2,vault:2},1],["yellow",3,{vault:4,mine:3,wood:3,beast:4,ruins:3},1],["green",0,{ruins:6,mine:12,wood:12,beast:14},1]];
 for(const [where,level,kinds,gap] of plan)for(const [kind,n] of Object.entries(kinds))for(let i=0;i<n;i++)points.push({cell:place(where,gap),kind,level:level||1+i%2});
 for(const [where,n] of [["red",1],["yellow",6],["green",26]])for(let i=0;i<n;i++)rocks.push({cell:place(where,1),kind:i%3===1?"lake":"mount"});
 return {points:points.map((p,i)=>Object.freeze({id:"p"+i,...p})),rocks};
})();
// The first map had its places fixed for ever. They only matter for squads
// that left before the places began to move, and nobody may live on them.
const OLD=Object.freeze(land.points);
export const ROCKS=Object.freeze(land.rocks);
const byId=new Map(OLD.map(p=>[p.id,p])),solid=new Set([...BOSS_CELLS,...OLD.map(p=>p.cell),...ROCKS.map(r=>r.cell)]);
// Places come in waves: every place lives for WAVE and then stands somewhere
// else. A taken place is gone until the next wave of its group. The time alone
// decides where everything stands, so all players see the same without a table.
// Most places are drawn to the middle, the rest stay near the homes. An id is
// "w<slot>.<wave>": changing anything here moves places under squads on the road.
export const WAVE=3*HOUR;
const EPOCH=Date.UTC(2026,11,28),GROUPS=4,LAST=999999;
const spread=(...kinds)=>kinds.flatMap(([kind,n])=>Array(n).fill(kind));
const SLOTS=[...spread(["vault",4],["beast",9],["mine",8],["wood",8],["ruins",3]).map(kind=>({kind,mid:true})),
 ...spread(["beast",6],["mine",6],["wood",6],["ruins",2]).map((kind,i)=>({kind,level:1+(i>>2)%2}))].map((s,i)=>({...s,i,group:i%GROUPS}));
const shuffle=(list,seed)=>{let s=seed%2147483646+1;s=s*48271%2147483647;const l=[...list];for(let i=l.length-1;i>0;i--){s=s*48271%2147483647;const j=s%(i+1);[l[i],l[j]]=[l[j],l[i]];}return l;};
// In the middle no two sites share a side, and none touches a rock or the boss.
const beside=(a,b)=>{const p=at(a),q=at(b);return Math.abs(p.x-q.x)+Math.abs(p.y-q.y)<2;};
const middle=[...Array(SIZE*SIZE).keys()].filter(c=>zone(c)!=="green"&&(at(c).x+at(c).y)%2===1&&!FORT_CELLS.includes(c)&&![...BOSS_CELLS,...ROCKS.map(r=>r.cell)].some(b=>beside(b,c)));
const quiet=OLD.map(p=>p.cell).filter(c=>zone(c)==="green");
export const SITES=Object.freeze([...middle,...quiet]);
const share=(list,seed)=>{const l=shuffle(list,seed);return Array.from({length:GROUPS},(_,g)=>l.filter((_,i)=>i%GROUPS===g));};
const sites=[share(middle,5),share(quiet,11)],waves=Array.from({length:GROUPS},()=>[]);
const depth=(c,kind)=>{const r=ring(c),level=r>=12?4:r>=10?3:2;return kind==="vault"?Math.max(3,level):level;};
function waveOf(group,n){
 const known=waves[group];
 while(known.length<=n){
  // Never the same site twice in a row, or a taken place would seem to return.
  const k=known.length,before=new Set((known[k-1]??[]).map(p=>p.cell)),[mid,edge]=sites.map((s,j)=>shuffle(s[group].filter(c=>!before.has(c)),(k*GROUPS+group)*2+j+77));
  known.push(SLOTS.filter(s=>s.group===group).map(s=>{const cell=(s.mid?mid:edge).pop();return Object.freeze({id:"w"+s.i+"."+k,cell,kind:s.kind,level:s.level??depth(cell,s.kind)});}));
 }
 return known[n];
}
const start=(group,n)=>EPOCH+group*WAVE/GROUPS+n*WAVE,current=(group,now)=>Math.max(0,Math.floor((now-start(group,0))/WAVE));
export const placesAt=now=>waves.flatMap((_,g)=>waveOf(g,current(g,now)));
const parse=id=>{const m=typeof id==="string"&&/^w(\d|[1-9]\d)\.(0|[1-9]\d{0,5})$/.exec(id),slot=m&&SLOTS[m[1]],n=m&&Number(m[2]);return slot&&n<=LAST?{slot,n}:null;};
// Cheap, for orders that nobody has checked yet: pointOf counts every wave before.
export const isPlace=id=>!!parse(id);
export const pointOf=id=>{const p=parse(id);return p?waveOf(p.slot.group,p.n).find(x=>x.id===id):byId.get(id)??null;};
export const isLive=(id,now)=>{const p=parse(id);return !!p&&current(p.slot.group,now)===p.n;};
// When a place of this wave gives way to the next one; 0 for the first map.
export const goneAt=id=>{const p=parse(id);return p?start(p.slot.group,p.n+1):0;};
// A home may stand on any open cell of the quiet edge.
export const canLive=cell=>isCell(cell)&&zone(cell)==="green"&&!solid.has(cell);
export function pickHome(homes,random){
 const open=[];for(let c=0;c<SIZE*SIZE;c++)if(canLive(c)&&!homes.includes(c))open.push(c);
 // First choice: air on every side, off the rim, three places close by. Each step gives up the least important.
 const roomy=open.filter(c=>homes.every(h=>near(h,c)>1)),clear=roomy.filter(c=>ring(c)>0&&[...solid].every(s=>near(s,c)>1));
 const good=clear.filter(c=>SITES.filter(s=>near(s,c)<=4).length>=3);
 const list=[good,clear,roomy,open].find(l=>l.length)??[];
 return list.length?list[Math.min(list.length-1,Math.floor(random()*list.length))]:null;
}
export function walk(a,b){const p=at(a),q=at(b);return Math.ceil(Math.hypot(p.x-q.x,p.y-q.y)*CELL_MS/1000)*1000;}
// The weaker side counts twice, so a mixed squad beats a one-sided one.
export function odds(power,need){
 const a=Math.min(1.5,power.attack/need),d=Math.min(1.5,power.defense/need);
 return Math.max(5,Math.min(95,Math.round((Math.min(a,d)*2+Math.max(a,d))/3*80)));
}
// The same sums as the server keeps for raids, for the warriors on the page.
export function squadOf(units,bonus){
 const sum=key=>units.reduce((n,u)=>n+u.n*u[key],0);
 return {attack:Math.floor(sum("attack")*(100+bonus.attack)/100),defense:Math.floor(sum("defense")*(100+bonus.defense)/100),carry:Math.floor(sum("carry")*(100+(bonus.carry??0))/100)};
}
// What is left of the daily limit of the map; raids have none of it.
export function leftToday(day,now){
 const same=day&&day.d===Math.floor(now/DAY);
 return Object.fromEntries(Object.keys(DAILY).map(k=>[k,Math.max(0,DAILY[k]-(same?day[k]:0))]));
}
// What one warrior brings from a mine: 3 gold at level 1, 4 at level 2, 5 at level 3.
export const headGold=point=>Math.round((KINDS[point.kind].head??0)*RICH[point.level]);
// bonus: per cent more on the land of a stronghold of the own clan, within the same daily limit.
export function marchOffer(point,home,power,left,count,now,bonus=0){
 const k=KINDS[point.kind],rich=RICH[point.level]*(100+bonus)/100,find=([base,share],max)=>Math.min(max,Math.floor((base+power.carry*share)*rich));
 let items=left.items;const materials={};
 for(const [id,n] of Object.entries(k.materials)){const got=Math.min(items,Math.floor(power.carry*rich/n));if(got){materials[id]=got;items-=got;}}
 return {walk:moonRoad(walk(home,point.cell),now),work:k.work,energy:k.energy??0,chance:k.fight?odds(power,NEED[point.level]):100,
  loot:{gold:k.head?Math.min(left.gold,Math.floor(count*headGold(point)*(100+bonus)/100)):find(k.gold,left.gold),wood:find(k.wood,left.wood),materials}};
}
// Raids on neighbours. Only grown lairs take part, nobody may be hit twice in
// a row, and the storehouse keeps most of the wood. Gold and items of the
// neighbour are never touched: the gold prize comes from the game itself.
export const STRIKE=Object.freeze({den:3,gap:2,energy:20,shield:8*HOUR,muster:10*minute,fight:minute,spy:50});
// A raid first gathers at the border, so even a close neighbour is warned in time.
export const strikeWalk=(a,b)=>STRIKE.muster+walk(a,b);
export function strikeBlock(own,target,now){
 return own<STRIKE.den?"own":target.level<STRIKE.den?"young":own-target.level>STRIKE.gap?"weak":target.shield>now?"shield":target.busy?"busy":null;
}
// Walls strengthen the warriors at home, and even an empty lair has a watch.
export const homeDefense=(level,sum)=>Math.floor(sum*(100+10*level)/100)+15*level;
export const strikeChance=(attack,defense)=>Math.max(5,Math.min(95,Math.round(100*attack*attack/(attack*attack+defense*defense))));
export const strikeGold=(level,left)=>Math.min(left,15*level);
// A quarter of the storehouse is always safe, and a raid takes three tenths of the rest.
export const exposedWood=(wood,cap)=>Math.floor(Math.max(0,wood-Math.floor(cap/4))*.3);
export const strikeLoad=carry=>carry*4;
// What the scouts saw: warriors at home, defense and wood within reach.
export const isSpy=s=>s!==null&&typeof s==="object"&&isCell(s.home)&&Array.isArray(s.units)&&s.units.length===3&&[s.at,s.level,s.defense,s.wood,s.wall??0,s.traps??0,...s.units].every(n=>Number.isSafeInteger(n)&&n>=0);
// The world boss: one shared health for everybody, on a timetable of its own.
// It wakes every second day at 06:00 UTC, stays for 36 hours and rests a night.
// Health falls through five stages, so few hunters earn a part and many earn all.
export const BOSS=Object.freeze({epoch:Date.UTC(2026,11,1,6),period:48*HOUR,awake:36*HOUR,fight:10*minute,energy:20,tries:5,
 stages:Object.freeze([1000,3000,7000,15000,30000]),gold:Object.freeze([0,50,100,150,250,400]),essence:Object.freeze([0,1,2,3,4,6])});
export const BOSS_HEALTH=BOSS.stages.at(-1);
export const bossRound=now=>{const n=Math.floor((now-BOSS.epoch)/BOSS.period),from=BOSS.epoch+n*BOSS.period;return {n,from,until:from+BOSS.awake,next:from+BOSS.period};};
export const bossStage=damage=>BOSS.stages.filter(s=>damage>=s).length;
export const bossDamage=power=>power.attack+Math.floor(power.defense/2);
// Guards take the blows: the more defense in a squad, the fewer wounded.
export const bossWounds=(power,count)=>Math.max(1,Math.floor(count*.4*power.attack/Math.max(1,power.attack+power.defense)));
// A share for the common success and a share for the own damage.
export const bossReward=(stage,own)=>({gold:BOSS.gold[stage]+Math.min(200,Math.floor(own/10)),wood:0,
 materials:Object.fromEntries(Object.entries({fang:Math.min(10,Math.floor(own/250)),ore:Math.min(10,Math.floor(own/250)),essence:BOSS.essence[stage]}).filter(([,n])=>n))});
export const isBoss=b=>{
 const ok=n=>Number.isSafeInteger(n)&&n>=0;
 return b!==null&&typeof b==="object"&&[b.n,b.from,b.until,b.next,b.damage,b.stage,b.hunters,b.tries,b.mine].every(ok)&&b.stage<=5&&typeof b.dead==="boolean"&&
  Array.isArray(b.top)&&b.top.every(t=>typeof t?.name==="string"&&ok(t.dmg))&&(b.reward===null||[b.reward?.n,b.reward?.stage,b.reward?.own].every(ok)&&b.reward.stage<=5);
};
