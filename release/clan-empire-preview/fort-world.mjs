import {PALACE,zone,isCell,strikeWalk} from "./map-world.mjs";
import {isBanner} from "./clan-world.mjs";
// The palace in the middle of the map, shared by the server and the page. It is the
// one stronghold of the district and brings what four of them brought before.
// A clan holds it as long as a squad of its wolves stands inside. Squads fight
// one after another, so a siege is the work of a whole pack.
const HOUR=3600000;
export const FORT=Object.freeze({den:3,energy:20,guards:150,truce:24*HOUR,gold:80,wood:120,bonus:25,
 // A squad that has won is tired: what is left of its strength after a fight.
 tired:{attack:.75,defense:.9},least:.4,hurt:{lost:35,fight:5,most:60}});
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
// What the map may answer about the palace.
export function isForts(p){
 return plain(p)&&count(p.prize??0)&&Array.isArray(p.list)&&p.list.length===FORTS.length&&p.list.every((f,i)=>plain(f)&&f.id===i+1&&(f.owner===null||isBanner(f.owner))&&[f.truce,f.guards].every(count)&&
   Array.isArray(f.squads)&&f.squads.every(s=>plain(s)&&typeof s.name==="string"&&count(s.defense)&&count(s.n)&&(s.me===undefined||s.me===true))&&
   Array.isArray(f.coming)&&f.coming.every(s=>plain(s)&&typeof s.name==="string"&&count(s.there)&&(s.clan===null||isBanner(s.clan)))&&
   Array.isArray(f.log)&&f.log.every(e=>plain(e)&&count(e.at)&&typeof e.name==="string"&&typeof e.clan==="string"&&typeof e.won==="boolean"))&&
  Array.isArray(p.moving)&&p.moving.every(m=>trip(m)&&isCell(m.home)&&!!fortOf(m.f))&&
  (p.me===null||plain(p.me)&&!!fortOf(p.me.f)&&["going","in","back"].includes(p.me.phase)&&count(p.me.at)&&(p.me.why===undefined||FORT_WHY.includes(p.me.why)));
}
