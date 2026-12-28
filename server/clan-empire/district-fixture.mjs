// Test helpers only: the shared part of a district, kept in memory exactly as
// render-alpha-district.sql keeps it, for tests that run many players at once.
import {createDistrictMemory} from "./lair/map.mjs";
import {SIZE,canLive,sectorOf} from "../../release/clan-empire-preview/map-world.mjs";
// Free cells far enough from each other for every lair of a test.
export const freeCells=(step=5)=>{const l=[];for(let y=1;y<49&&l.length<500;y+=step)for(let x=1;x<SIZE&&l.length<500;x+=step)if(canLive(y*SIZE+x))l.push(y*SIZE+x);return l;};
export const rowOf=(o,i=0)=>({key:o.key??"k"+i,subject:o.subject??String(100+i),name:o.name??"P"+i,den:o.lair.levels.den,build:o.lair.build,home:o.lair.map.home,shield:o.lair.map.shield??null,struck:o.lair.map.struck??null,
 march:o.lair.army.march??null,strike:o.lair.army.strike??null,squad:o.lair.army.boss??null,boss:o.lair.map.boss??null,clan:o.clan??null,role:o.role??null});
export function districtTx(w,p){
 const others=()=>w.players.filter(o=>o!==p&&o.lair?.map),taken=w.taken??=new Map();
 return {
  lockHomes:async()=>others().map(o=>o.lair.map.home),
  countHomes:async(_,sector)=>{const all=[...others(),p].filter(o=>o.lair?.map);return {here:all.filter(o=>sectorOf(o.lair.map.home)===sector).length,all:all.length};},
  takePlace:async(_,place,until)=>{if(taken.has(place))return false;taken.set(place,until);return true;},
  lockTarget:async(_,home)=>{const o=others().find(o=>o.lair.map.home===home);return o?structuredClone({row:rowOf(o,w.players.indexOf(o)),strikes:w.players.filter(q=>q!==p&&q.lair?.army?.strike?.v===o.key).map(q=>q.lair.army.strike)}):null;}
 };
}
export const NO_FORTS={me:null,clan:null,forts:[1,2,3,4].map(id=>({id,state:{}})),clans:[],members:[]};
export const districtRows=(w,extra={})=>({now:w.now,players:w.players.filter(o=>o.lair?.map).map(rowOf),clans:{},forts:NO_FORTS,taken:[...(w.taken??[])],...extra});
export const memoryOf=answer=>createDistrictMemory({ttl:0,query:async()=>({rows:[{world:await answer()}]})});
