// The world map, shared by the server and the page: the same numbers decide a
// march and draw it. One district is SIZE by SIZE cells.
import {moonRoad} from "./moon.mjs";
export const SIZE=200,CELL_MS=10000,DAY=86400000,HOUR=3600000,ENERGY=10,MIN_MARCH=3;
// A newcomer is settled GAP cells away from the others when there is room; players may move side by side; a district holds CAPACITY of them.
export const GAP=4,CAPACITY=1000;
export const DAILY=Object.freeze({gold:500,wood:800,items:20});
const minute=60000;
// work = time on the spot, rest = how long a place of the first map stays closed.
// Loot: a fixed find plus a share per carried load; head = gold for every warrior sent; materials: one piece per that many loads.
// The levels at which a lair gets its next look on the map; before the first of them it is a camp of tents.
export const LOOKS=Object.freeze([2,4,6,8,10]);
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
export const GREEN=SIZE/4,RED=SIZE*3/8,HALF=SIZE/2;
export const zone=cell=>{const r=ring(cell);return r<GREEN?"green":r<RED?"yellow":"red";};
export const isCell=n=>Number.isInteger(n)&&n>=0&&n<SIZE*SIZE;
export const near=(a,b)=>{const p=at(a),q=at(b);return Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y));};
// The palace stands exactly in the middle, on six by four cells; roads lead to PALACE.cell.
const MIDDLE=[HALF-1,HALF].flatMap(y=>[y*SIZE+HALF-1,y*SIZE+HALF]);
export const PALACE=Object.freeze({cell:MIDDLE[0],wide:6,deep:4,cells:Object.freeze(Array.from({length:24},(_,i)=>(HALF-2+Math.floor(i/6))*SIZE+HALF-3+i%6))});
// The land under its walls: ten by ten cells. Nobody settles and nothing is hunted there.
export const YARD=Object.freeze({x:HALF-5,y:HALF-5,size:10});
const atYard=(cell,more=0)=>{const {x,y}=at(cell);return x>=YARD.x-more&&y>=YARD.y-more&&x<YARD.x+YARD.size+more&&y<YARD.y+YARD.size+more;};
export const inYard=cell=>isCell(cell)&&atYard(cell);
// The world boss covers three by three cells and wakes on the next of these four spots every round.
export const BOSS_SPOTS=Object.freeze([[86,87],[113,85],[85,113],[114,114]].map(([x,y])=>y*SIZE+x));
export const bossCell=n=>BOSS_SPOTS[n%BOSS_SPOTS.length];
export const bossCells=cell=>[-SIZE,0,SIZE].flatMap(d=>[cell+d-1,cell+d,cell+d+1]);
// The land is made of square sectors, and every sector lies in one belt only.
// Each is drawn from its own number when it is needed, so nobody has to keep or
// send forty thousand cells. Changing a seed or a count moves mountains under homes.
export const SECTOR=25,ACROSS=SIZE/SECTOR,SECTORS=ACROSS*ACROSS;
export const sectorOf=cell=>Math.floor(at(cell).y/SECTOR)*ACROSS+Math.floor(at(cell).x/SECTOR);
const corner=sector=>Math.floor(sector/ACROSS)*SECTOR*SIZE+sector%ACROSS*SECTOR;
const belt=sector=>zone(corner(sector)+12*SIZE+12);
// Kinds are mixed evenly, so the first few places of a sector are all different.
const mix=want=>{const kinds=Object.entries(want),all=kinds.reduce((n,k)=>n+k[1],0),used=kinds.map(()=>0);
 return Array.from({length:all},(_,i)=>{let best=0;kinds.forEach(([,n],k)=>{if(n*(i+1)/all-used[k]>kinds[best][1]*(i+1)/all-used[best]+1e-9)best=k;});used[best]++;return kinds[best][0];});};
export const SLOTS=Object.freeze({
 green:mix({beast:9,mine:7,wood:7,ruins:4}),yellow:mix({beast:9,vault:8,mine:5,wood:5,ruins:3}),red:mix({vault:12,beast:10,mine:6,wood:4,ruins:4})});
const HILLS={green:8,yellow:8,red:5},GROUPS=4,share=(all,g)=>Math.ceil((all-g)/GROUPS);
const grounds=[];
// {rocks, sites: four lists where places may stand, solid: cells nobody lives on}
export function groundOf(sector){
 if(grounds[sector])return grounds[sector];
 let seed=(20261227+sector*7919)%2147483647;const pick=n=>(seed=seed*48271%2147483647)%n;for(let i=0;i<9;i++)pick(9);
 const own=belt(sector),big=[...MIDDLE,...BOSS_SPOTS],taken=[],solid=new Set([...PALACE.cells,...BOSS_SPOTS.flatMap(bossCells)].filter(c=>sectorOf(c)===sector));
 const place=()=>{for(let i=0;i<20000;i++){const c=corner(sector)+(1+pick(SECTOR-2))*SIZE+1+pick(SECTOR-2);if(taken.every(t=>near(t,c)>1)&&big.every(t=>near(t,c)>2)){taken.push(c);solid.add(c);return c;}}throw Error("map_full");};
 const rocks=Array.from({length:HILLS[own]},(_,i)=>Object.freeze({cell:place(),kind:i%3===1?"lake":"mount"}));
 // Twice the places and one more: a wave never stands where the last one stood.
 const sites=Array.from({length:GROUPS},(_,g)=>Array.from({length:2*share(SLOTS[own].length,g)+1},place));
 // The yard came later. Only what stood in it or right at the fence moves to the
 // nearest free cell of the sector; everything else keeps its place.
 const move=c=>{
  if(!atYard(c,1))return c;
  let best=null,least=Infinity;for(let i=0;i<SECTOR*SECTOR;i++){const x=i%SECTOR,y=Math.floor(i/SECTOR),n=corner(sector)+y*SIZE+x;if(x<1||y<1||x>SECTOR-2||y>SECTOR-2||atYard(n,1))continue;
   const p=at(n),q=at(c),v=Math.hypot(p.x-q.x,p.y-q.y);if(v<least&&taken.every(t=>near(t,n)>1)&&big.every(t=>near(t,n)>2)){least=v;best=n;}}
  taken[taken.indexOf(c)]=best;solid.delete(c);solid.add(best);return best;
 };
 for(const [i,r] of rocks.entries())rocks[i]=Object.freeze({...r,cell:move(r.cell)});
 for(const l of sites)for(const [i,c] of l.entries())l[i]=move(c);
 if(own==="red")for(let y=0;y<YARD.size;y++)for(let x=0;x<YARD.size;x++){const c=(YARD.y+y)*SIZE+YARD.x+x;if(sectorOf(c)===sector)solid.add(c);}
 return grounds[sector]=Object.freeze({belt:own,rocks,sites,solid});
}
// Places come in waves: every place lives for WAVE and then stands somewhere
// else. A taken place is gone until the next wave of its group. The time alone
// decides where everything stands, so all players see the same without a table.
// An id is "s<sector>.<slot>.<wave>": changing anything here moves places under
// squads on the road.
export const WAVE=3*HOUR;
const EPOCH=Date.UTC(2026,11,28),LAST=999999;
const start=(group,n)=>EPOCH+group*WAVE/GROUPS+n*WAVE,current=(group,now)=>Math.max(0,Math.floor((now-start(group,0))/WAVE));
function standing(sector,slot,wave){
 const {belt:own,sites}=groundOf(sector),g=slot%GROUPS,m=share(SLOTS[own].length,g),list=sites[g],cell=list[(wave*m+((slot>>2)+wave)%m)%list.length],kind=SLOTS[own][slot];
 const level=own==="red"?4:own==="yellow"?3:ring(cell)<GREEN/2?(slot%3===2?2:1):slot%3===0?1:2;
 return {id:"s"+sector+"."+slot+"."+wave,cell,kind,level};
}
// How many places of a sector are open. The quiet edge grows with its own
// lairs, the middle with the whole district; both start with enough for a few.
export function openIn(sector,here,all){
 const own=belt(sector),most=SLOTS[own].length;
 return Math.min(most,own==="green"?8+here:own==="yellow"?10+Math.floor(all*20/CAPACITY):12+Math.floor(all*24/CAPACITY));
}
export const placesIn=(sector,now,open)=>Array.from({length:open},(_,slot)=>standing(sector,slot,current(slot%GROUPS,now)));
// crowd: the number of lairs in every sector.
export const crowdOf=homes=>{const l=Array(SECTORS).fill(0);for(const h of homes)l[sectorOf(h)]++;return l;};
export const placesAt=(now,crowd=Array(SECTORS).fill(0))=>{const all=crowd.reduce((a,n)=>a+n,0);return crowd.flatMap((here,s)=>placesIn(s,now,openIn(s,here,all)));};
const parse=id=>{const m=typeof id==="string"&&/^s(0|[1-9]\d?)\.(0|[1-9]\d?)\.(0|[1-9]\d{0,5})$/.exec(id);if(!m)return null;const [sector,slot,n]=m.slice(1).map(Number);return sector<SECTORS&&slot<SLOTS[belt(sector)].length&&n<=LAST?{sector,slot,n}:null;};
// A squad that was on the road while the map grew keeps its place as "x<kind>.<level>.<cell>".
const former=id=>{const m=typeof id==="string"&&/^x([0-4])\.([1-4])\.(0|[1-9]\d{0,4})$/.exec(id);return m&&isCell(Number(m[3]))?{id,cell:Number(m[3]),kind:Object.keys(KINDS)[m[1]],level:Number(m[2])}:null;};
export const formerId=({kind,level},cell)=>"x"+Object.keys(KINDS).indexOf(kind)+"."+level+"."+cell;
export const isPlace=id=>!!parse(id);
export const pointOf=id=>{const p=parse(id);return p?standing(p.sector,p.slot,p.n):former(id);};
export const isLive=(id,now,open=99)=>{const p=parse(id);return !!p&&p.slot<open&&current(p.slot%GROUPS,now)===p.n;};
// When a place of this wave gives way to the next one; 0 for a place of the first map.
export const goneAt=id=>{const p=parse(id);return p?start(p.slot%GROUPS,p.n+1):0;};
const openInZone=(cell,belt)=>isCell(cell)&&zone(cell)===belt&&belt!=="red"&&!groundOf(sectorOf(cell)).solid.has(cell);
export const isOpen=cell=>openInZone(cell,"green");
export const moveZone=(cell,holder)=>isCell(cell)&&(zone(cell)==="green"||holder===true&&zone(cell)==="yellow");
// A lair covers two by two cells: its own one and three more on the side with the most
// room, best with nothing right behind its towers. Only the own cell is ever kept.
export function blockOf(cell){
 // Keep the footprint stable even after a change of palace ownership.
 const belt=zone(cell),{x,y}=at(cell);let cells=null,least=Infinity;
 for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]]){
  const X=x-i,Y=y-j,c=Y*SIZE+X;if(X<0||Y<0||X>SIZE-2||Y>SIZE-2)continue;
  const four=[c,c+1,c+SIZE,c+SIZE+1],shut=four.filter(n=>!openInZone(n,belt)).length,v=9*shut+[c-SIZE,c+1-SIZE].filter(n=>!openInZone(n,belt)).length;
  if(v<least){least=v;cells=four;}
 }
 // Keep every existing legal home stable. A formerly unusable anchor can
 // also represent a clan plot crossing a seasonal resource spawn.
 if(least>=9&&x<SIZE-1&&y<SIZE-1&&belt!=="red"){
  const plot=[cell,cell+1,cell+SIZE,cell+SIZE+1];
  if(plot.every(n=>zone(n)===belt&&(openInZone(n,belt)||groundOf(sectorOf(n)).sites.some(group=>group.includes(n)))))
   return {cells:plot,free:false,seasonal:true};
 }
 return {cells,free:least<9};
}
// Newcomers settle on the quiet edge. Two lairs may touch, but never share a cell.
export const canLive=(cell,holder=false)=>moveZone(cell,holder)&&blockOf(cell).free;
export const tooClose=(cell,homes)=>{const close=homes.filter(h=>near(h,cell)<3);if(!close.length)return false;const own=blockOf(cell).cells;return close.some(h=>blockOf(h).cells.some(c=>own.includes(c)));};
// The home whose square covers this cell and touches nobody, the cell itself first.
export const fitHome=(cell,homes,holder=false)=>[cell,cell-1,cell-SIZE,cell-SIZE-1,cell+1,cell+SIZE,cell+SIZE+1,cell+1-SIZE,cell-1+SIZE].find(c=>isCell(c)&&near(c,cell)<2&&canLive(c,holder)&&blockOf(c).cells.includes(cell)&&!tooClose(c,homes))??null;
// Positions are measured from the occupied square, not the saved cell inside it.
const cornerOfHome=h=>blockOf(h).cells[0];
export const homeGap=(a,b)=>near(cornerOfHome(a),cornerOfHome(b));
export function sideBySide(a,b){
 const p=at(cornerOfHome(a)),q=at(cornerOfHome(b));
 return p.x===q.x&&Math.abs(p.y-q.y)===2||p.y===q.y&&Math.abs(p.x-q.x)===2;
}
export function sideHomes(home,others,holder=false,blocked=new Set()){
 const {x,y}=at(cornerOfHome(home));
 return [[0,-2],[0,2],[-2,0],[2,0]].map(([dx,dy])=>{
  const X=x+dx,Y=y+dy;if(X<0||Y<0||X+1>=SIZE||Y+1>=SIZE)return null;
  const start=Y*SIZE+X;
  const cells=[start,start+1,start+SIZE,start+SIZE+1];
  if(cells.some(c=>blocked.has(c)))return null;
  const ordinary=cells.find(c=>canLive(c,holder)&&cornerOfHome(c)===start&&!tooClose(c,others));
  if(ordinary!==undefined)return ordinary;
  return moveZone(start,holder)&&blockOf(start).seasonal&&!tooClose(start,others)?start:null;
 });
}
// A full shared edge also permits diagonal neighbours in the next row.
export const staggered=(home,mates)=>mates.some(h=>homeGap(home,h)===2)&&!mates.some(h=>sideBySide(home,h));
export function alignedHome(home,mates,others,holder=false,blocked=new Set()){
 if(!staggered(home,mates))return home;
 const from=at(cornerOfHome(home)),distance=c=>{const p=at(cornerOfHome(c));return (p.x-from.x)**2+(p.y-from.y)**2;};
 const options=mates.filter(h=>homeGap(home,h)===2).flatMap(h=>sideHomes(h,others,holder,blocked));
 return options.filter(c=>c!==null&&zone(c)===zone(home)&&homeGap(home,c)<=2).sort((a,b)=>distance(a)-distance(b)||a-b)[0]??null;
}
// A newcomer goes to one of the emptiest sectors, so nobody is crowded into a
// corner. Inside it the lair stands where it leaves the most room for the next.
export function pickHome(homes,random){
 if(homes.length>=CAPACITY)return null;
 const crowd=crowdOf(homes),roll=n=>Math.min(n-1,Math.floor(random()*n)),order=crowd.map((n,s)=>({n,s,r:random()})).filter(o=>belt(o.s)==="green").sort((a,b)=>a.n-b.n||a.r-b.r);
 for(const tight of [false,true])for(const {n,s} of order){
  const from=at(corner(s)),around=homes.filter(h=>{const p=at(h);return p.x>=from.x-8&&p.x<from.x+SECTOR+8&&p.y>=from.y-8&&p.y<from.y+SECTOR+8;}),open=[];
  for(let y=0;y<SECTOR;y++)for(let x=0;x<SECTOR;x++){const c=corner(s)+y*SIZE+x;if(ring(c)>0&&canLive(c)&&!(tight?tooClose(c,around):around.some(h=>near(h,c)<GAP)))open.push(c);}
  if(!open.length)continue;
  const free=new Set(open),{rocks,sites}=groundOf(s),stands=sites.flat();
  const cost=c=>30*rocks.filter(r=>near(r.cell,c)<2).length+4*stands.filter(t=>near(t,c)<2).length+(n?open.filter(o=>near(o,c)<GAP).length:0);
  let best=null,least=Infinity;for(let i=0;i<Math.min(48,free.size*2);i++){const c=open[roll(open.length)],v=cost(c);if(v<least){least=v;best=c;}}
  return best;
 }
 return null;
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
export const STRIKE=Object.freeze({den:3,gap:2,energy:20,shield:8*HOUR,first:48*HOUR,fire:HOUR,muster:10*minute,fight:minute,spy:50});
// A raid first gathers at the border, so even a close neighbour is warned in time.
export const strikeWalk=(a,b)=>STRIKE.muster+walk(a,b);
export function strikeBlock(own,target,now){
 return own<STRIKE.den?"own":target.level<STRIKE.den?"young":own-target.level>STRIKE.gap?"weak":target.shield>now?"shield":target.busy?"busy":null;
}
// Walls strengthen the warriors at home, and even an empty lair has a watch.
export const homeDefense=(level,sum)=>Math.floor(sum*(100+10*level)/100)+15*level;
// Squads of clanmates in a lair: they count for no more than the lair itself, so help doubles a defense at most.
export const GUARD=Object.freeze({most:3});
export const helpedDefense=(own,help)=>own+Math.min(own,help);
export const strikeChance=(attack,defense)=>Math.max(5,Math.min(95,Math.round(100*attack*attack/(attack*attack+defense*defense))));
// Share of an attacking squad that is wounded, and share of those wounded that die.
// Only an attack the player has started kills: never a defence, a hunt or a raid in the woods.
export const HURT=Object.freeze({won:.15,lost:.4}),DEATH=Object.freeze({won:.25,lost:.5});
export const strikeHurt=(n,won,traps=0)=>traps+Math.max(won?0:1,Math.floor((n-traps)*(won?HURT.won:HURT.lost)));
export const fallen=(hurt,won)=>Math.floor(hurt*(won?DEATH.won:DEATH.lost));
export const strikeGold=(level,left)=>Math.min(left,15*level);
// A quarter of the storehouse is always safe, and a raid takes three tenths of the rest.
export const exposedWood=(wood,cap)=>Math.floor(Math.max(0,wood-Math.floor(cap/4))*.3);
export const strikeLoad=carry=>carry*4;
// What the scouts saw: warriors at home, defense and wood within reach.
export const isSpy=s=>s!==null&&typeof s==="object"&&isCell(s.home)&&Array.isArray(s.units)&&s.units.length===3&&[s.at,s.level,s.defense,s.wood,s.wall??0,s.traps??0,s.help??0,...s.units].every(n=>Number.isSafeInteger(n)&&n>=0);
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

// "NPC " is reserved by the server. Keep raw names for identity, alarms and battle matching.
export const worldWolf=name=>typeof name==="string"&&name.startsWith("NPC ");
export const wolfName=name=>worldWolf(name)?name.slice(4):name;
const worldLabels={ru:"Персонаж мира",uk:"Персонаж світу",en:"World character",fr:"Personnage du monde",ar:"شخصية من عالم اللعبة",zh:"世界角色"};
export const worldLabel=language=>worldLabels[language]??worldLabels.ru;
