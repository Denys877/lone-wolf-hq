import {createHash} from "node:crypto";
import {DAY,KINDS,pointOf,isCell} from "../../../release/clan-empire-preview/map-world.mjs";
// The player's own part of the world map, kept inside the lair state:
// {home, moved, day:{d,gold,wood,items}, used:[[point, open again at]]}.
// Everything shared (who lives where, which place is taken) is read from the
// homes and marches of all players, so there is no second copy to disagree.
const whole=n=>Number.isSafeInteger(n)&&n>=0;
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
export function cleanMap(m){
 if(m===undefined||m===null)return null;
 const d=m?.day;
 if(!plain(m)||!isCell(m.home)||typeof m.moved!=="boolean"||d!==null&&(!plain(d)||![d.d,d.gold,d.wood,d.items].every(whole))||
  !Array.isArray(m.used)||m.used.length>20||!m.used.every(u=>Array.isArray(u)&&u.length===2&&pointOf(u[0])&&whole(u[1])))throw Error("invalid_lair_state");
 return m;
}
export const newHome=home=>({home,moved:false,day:null,used:[]});
export const reopens=m=>m.leave+KINDS[pointOf(m.p).kind].rest;
export function spendDay(day,loot,now){
 const d=Math.floor(now/DAY),old=day?.d===d?day:{gold:0,wood:0,items:0};
 return {d,gold:old.gold+loot.gold,wood:old.wood+loot.wood,items:old.items+Object.values(loot.materials).reduce((a,n)=>a+n,0)};
}
export const remember=(used,entry,now)=>[...used,entry].filter(u=>u[1]>now).slice(-20);
const isMarch=m=>plain(m)&&pointOf(m.p)&&[m.start,m.there,m.leave,m.end].every(whole);
// One damaged player must not close the map for everybody.
export function worldRows(raw){
 if(!Array.isArray(raw))throw Error("invalid_database_response");
 return raw.flatMap(r=>{
  try{const map=cleanMap({moved:false,day:null,home:r.home,used:r.used??[]});return [{...r,home:map.home,used:map.used,march:isMarch(r.march)?r.march:null}];}
  catch{console.error("MAP_ROW_INVALID");return [];}
 });
}
// Which places are taken, and until when. A place is reserved at departure.
export function closedPoints(rows,now){
 const closed=new Map(),add=(id,until)=>{if(until>now&&until>(closed.get(id)??0))closed.set(id,until);};
 for(const r of rows){for(const [id,until] of r.used)add(id,until);if(r.march)add(r.march.p,reopens(r.march));}
 return closed;
}
export const WORLD_SQL="select clan_empire.read_world_v1($1::text,$2::text) as world";
// Shows names, den levels, homes and moving squads. Strength, loot and account
// identifiers of other players never leave the server.
export function createMapService({verifySession,query}){
 if(typeof verifySession!=="function"||typeof query!=="function")throw Error("invalid_configuration");
 return async({proof})=>{
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string")throw Error("invalid_credentials");
  const result=await query(WORLD_SQL,[createHash("sha256").update(proof).digest("hex"),identity.subject]);
  if(result?.rows?.length!==1)throw Error("invalid_database_response");
  const world=result.rows[0].world;
  if(world===null)throw Error("invalid_credentials");
  const now=world.now,rows=worldRows(world.players);
  if(!whole(now))throw Error("invalid_database_response");
  return {now,closed:[...closedPoints(rows,now)],players:rows.map(r=>{
   const b=r.build,level=Number.isInteger(r.den)&&r.den>=1&&r.den<=10?r.den:1,m=r.march;
   return {name:String(r.name),home:r.home,level:b?.id==="den"&&b.end<=now?b.to:level,...(r.me===true?{me:true}:{}),
    ...(m&&m.end>now?{march:{p:m.p,start:m.start,there:m.there,leave:m.leave,end:m.end}}:{})};
  })};
 };
}
