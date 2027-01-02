import {PALACE,zone,isCell,strikeWalk,COUNTER,counterAt,counterFull,shareOf} from "./map-world.mjs";
import {isBanner} from "./clan-world.mjs";
// The palace in the middle of the map, shared by the server and the page. It is the
// one stronghold of the district and brings what four of them brought before.
// A clan holds it as long as a squad of its wolves stands inside. Nothing here is luck:
// the squads of a clan that arrive together attack as one army, all squads inside defend
// as one army, and the stronger side wins.
const HOUR=3600000;
export const FORT=Object.freeze({den:3,energy:20,waves:3,guards:150,truce:24*HOUR,gold:80,wood:120,bonus:25,
 // What a look at the defenders of another clan costs, in crystals. The page sends the price it showed.
 scout:25,
 // The first squad at the walls waits so long for the others of its clan.
 join:5*60000,
 // What a lost assault leaves of the guards nobody sent, and the least of them.
 tired:.9,least:.4,
 // Per cent of a squad: wounded in the beaten army; in the winning one at an equal fight
 // (against half its strength half as many); and the most. The wounded do not fight.
 hurt:{lost:35,won:20,most:60}});
// Who strikes together: the arrivals of one clan as [[...], ...], each group at its last arrival.
export function gatherings(list){
 const out=[];
 for(const s of [...list].sort((a,b)=>a.there-b.there)){const g=out.at(-1);if(g&&s.there<=g[0].there+FORT.join)g.push(s);else out.push([s]);}
 return out;
}
// Per cent of the winners who are wounded.
export const siegeHurt=(mine,other)=>Math.round(FORT.hurt.won*Math.min(1,other/Math.max(1,mine)));
// For every wolf of a clan that has taken the palace, once in a lifetime; it waits a week.
export const FORT_PRIZE=Object.freeze({crystals:15,gold:1000,wood:100,wait:7*24*HOUR});
export const FORTS=Object.freeze([Object.freeze({id:1,cell:PALACE.cell})]);
export const fortOf=id=>FORTS.find(f=>f.id===id)??null;
// The whole middle belongs to it.
export const landOf=cell=>zone(cell)==="green"?0:1;
export const fortWalk=strikeWalk;
export const FORT_WHY=Object.freeze(["lost","driven","recall","truce","left"]);
const count=n=>Number.isSafeInteger(n)&&n>=0,plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const trip=m=>plain(m)&&[m.start,m.there,m.leave,m.end].every(count);
const isReport=r=>plain(r)&&["atk","def"].includes(r.side)&&(r.foe===null||typeof r.foe==="string")&&[r.n,r.a,r.left,r.hurt??0,r.dead??0,r.edge??0,r.held??0].every(count)&&Array.isArray(r.duels)&&
 r.duels.every(d=>plain(d)&&(d.name===undefined||typeof d.name==="string")&&[d.d,d.n??0,d.hurt??0].every(count)&&typeof d.won==="boolean")&&
 // Battles of whole armies also name every squad of the attack; older ones do not.
 [r.d??0,r.more??0,r.rest??0].every(count)&&(r.force===undefined||Array.isArray(r.force)&&r.force.every(x=>plain(x)&&typeof x.name==="string"&&[x.n,x.a,x.hurt,x.dead??0].every(count)));
// What the map may answer about the palace.
// What raiders add to a battle for the palace, as the server will count it. units: the own squad, attack: its strength, pack: the
// squads of clanmates that fight beside it, scout: what the scouts saw inside.
export function siegeForecast(units,attack,pack,scout){
 const all=k=>pack.reduce((n,s)=>n+(s[k]??0),0),n=units.reduce((s,u)=>s+u.n,0);
 return {edge:counterAt(counterFull(units,"attack",attack)+all("more"),scout?.fangs??0),held:counterAt(scout?.more??0,shareOf((units.find(u=>u.id===COUNTER.foe)?.n??0)+all("fangs"),n+all("n")))};
}
// What the scouts saw in the palace of another clan.
export const isScout=s=>plain(s)&&typeof s.clan==="string"&&[s.at,s.n,s.wolves,s.defense,s.fangs??0,s.more??0].every(count);
export function isForts(p){
 return plain(p)&&count(p.prize??0)&&Array.isArray(p.list)&&p.list.length===FORTS.length&&p.list.every((f,i)=>plain(f)&&f.id===i+1&&(f.owner===null||isBanner(f.owner))&&[f.truce,f.guards].every(count)&&
   Array.isArray(f.squads)&&f.squads.every(s=>plain(s)&&typeof s.name==="string"&&count(s.defense)&&count(s.n)&&(s.me===undefined||s.me===true))&&
   Array.isArray(f.coming)&&f.coming.every(s=>plain(s)&&typeof s.name==="string"&&[s.there,s.till??0,s.attack??0,s.n??0,s.fangs??0,s.more??0].every(count)&&(s.clan===null||isBanner(s.clan)))&&
   Array.isArray(f.log)&&f.log.every(e=>plain(e)&&count(e.at)&&typeof e.name==="string"&&typeof e.clan==="string"&&typeof e.won==="boolean"&&(e.with===undefined||Array.isArray(e.with)&&e.with.every(n=>typeof n==="string"))&&(e.report===undefined||isReport(e.report))))&&
  (p.mine===undefined||Array.isArray(p.mine)&&p.mine.length<=FORT.waves&&p.mine.every(m=>plain(m)&&[m.w,m.at,m.till??0].every(count)&&["going","in","back"].includes(m.phase)&&(m.why===undefined||FORT_WHY.includes(m.why))))&&
  Array.isArray(p.moving)&&p.moving.every(m=>trip(m)&&isCell(m.home)&&!!fortOf(m.f))&&
  (p.me===null||plain(p.me)&&!!fortOf(p.me.f)&&["going","in","back"].includes(p.me.phase)&&count(p.me.at)&&(p.me.why===undefined||FORT_WHY.includes(p.me.why)));
}
