import {createHash} from "node:crypto";
import {isBossRecord,readBoss} from "./world-boss.mjs";
import {readBanners} from "./clan.mjs";
import {fortsView,readForts} from "./forts.mjs";
import {DAY,KINDS,STRIKE,goneAt,pointOf,isCell,isSpy} from "../../../release/clan-empire-preview/map-world.mjs";
// The player's own part of the world map, kept inside the lair state:
// {home, moved, calm (no raids by this player until then), day:{d,gold,wood,items}, used:[[point, open again at]]}. The world boss adds boss. Raids add shield (safe until),
// struck (the last raid already counted), log (recent battles) and spy.
// Everything shared (who lives where, which place is taken) is read from the
// homes and marches of all players, so there is no second copy to disagree.
const whole=n=>Number.isSafeInteger(n)&&n>=0;
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
export function cleanMap(m){
 if(m===undefined||m===null)return null;
 const d=m?.day;
 if(!plain(m)||!isCell(m.home)||typeof m.moved!=="boolean"||d!==null&&(!plain(d)||![d.d,d.gold,d.wood,d.items].every(whole))||
  ![m.shield??0,m.struck??0,m.calm??0].every(whole)||!Array.isArray(m.log??[])||(m.log??[]).length>8||!(m.log??[]).every(e=>plain(e)&&typeof e.name==="string"&&typeof e.won==="boolean"&&[e.at,e.wood,e.hurt,e.traps??0].every(whole))||
  m.boss!==undefined&&m.boss!==null&&!isBossRecord(m.boss)||m.spy!==undefined&&m.spy!==null&&!isSpy(m.spy)||
  !Array.isArray(m.used)||m.used.length>20||!m.used.every(u=>Array.isArray(u)&&u.length===2&&pointOf(u[0])&&whole(u[1])))throw Error("invalid_lair_state");
 return m;
}
export const newHome=home=>({home,moved:false,day:null,used:[]});
// A taken place is gone for the rest of its wave.
export const reopens=m=>goneAt(m.p)||m.leave+KINDS[pointOf(m.p).kind].rest;
export function spendDay(day,loot,now){
 const d=Math.floor(now/DAY),old=day?.d===d?day:{gold:0,wood:0,items:0};
 return {d,gold:old.gold+loot.gold,wood:old.wood+loot.wood,items:old.items+Object.values(loot.materials).reduce((a,n)=>a+n,0)};
}
export const remember=(used,entry,now)=>[...used,entry].filter(u=>u[1]>now).slice(-20);
const isMarch=m=>plain(m)&&pointOf(m.p)&&[m.start,m.there,m.leave,m.end].every(whole);
const isMove=k=>plain(k)&&typeof k.v==="string"&&isCell(k.home)&&[k.start,k.there,k.leave,k.end].every(whole);
export const levelOf=(r,now)=>{const b=r.build,level=Number.isInteger(r.den)&&r.den>=1&&r.den<=10?r.den:1;return b?.id==="den"&&b.end<=now?b.to:level;};
// A raid that has arrived protects its victim at once, counted or not.
export function guardOf(row,rows,now){
 const coming=rows.map(r=>r.strike).filter(k=>k&&k.v===row.key);
 return {shield:Math.max(row.shield,...coming.filter(k=>k.there<=now&&k.there>row.struck).map(k=>k.there+STRIKE.shield)),busy:coming.some(k=>k.there>now)};
}
// One damaged player must not close the map for everybody.
export function worldRows(raw){
 if(!Array.isArray(raw))throw Error("invalid_database_response");
 return raw.flatMap(r=>{
  try{const map=cleanMap({moved:false,day:null,home:r.home,used:r.used??[]});return [{...r,home:map.home,used:map.used,march:isMarch(r.march)?r.march:null,strike:isMove(r.strike)?r.strike:null,shield:whole(r.shield)?r.shield:0,struck:whole(r.struck)?r.struck:0}];}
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
export const WORLD_V2_SQL="select clan_empire.read_world_v2($1::text,$2::text) as world";
// Shows names, den levels, homes and moving squads. Strength, loot and account
// identifiers of other players never leave the server.
export function createMapService({verifySession,query,strikes=false,bosses=false,clans=false,forts=false}){
 if(typeof verifySession!=="function"||typeof query!=="function")throw Error("invalid_configuration");
 return async({proof})=>{
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string")throw Error("invalid_credentials");
  const result=await query(strikes?WORLD_V2_SQL:WORLD_SQL,[createHash("sha256").update(proof).digest("hex"),identity.subject]);
  if(result?.rows?.length!==1)throw Error("invalid_database_response");
  const world=result.rows[0].world;
  if(world===null)throw Error("invalid_credentials");
  const now=world.now,rows=worldRows(world.players);
  if(!whole(now))throw Error("invalid_database_response");
  const hunt=bosses?await readBoss(query,proof,identity.subject,now):null;
  const banners=clans?await readBanners(query,proof,identity.subject):null;
  const holds=forts?fortsView(await readForts(query,proof,identity.subject),now):null;
  return {now,...(hunt?{boss:hunt.boss}:{}),...(banners?{clan:{role:banners.role}}:{}),...(holds?{forts:holds}:{}),closed:[...closedPoints(rows,now)],players:rows.map(r=>{
   const m=r.march,k=r.strike,guard=strikes?guardOf(r,rows,now):null;
   return {name:String(r.name),home:r.home,level:levelOf(r,now),...(guard?.shield>now?{shield:guard.shield}:{}),...(guard?.busy?{busy:true}:{}),...(banners?.homes.has(r.home)?{clan:banners.homes.get(r.home)}:{}),...(hunt?.squads.has(r.home)?{hunt:hunt.squads.get(r.home)}:{}),
    ...(k&&k.end>now?{strike:{home:k.home,start:k.start,there:k.there,leave:k.leave,end:k.end}}:{}),...(r.me===true?{me:true}:{}),
    ...(m&&m.end>now?{march:{p:m.p,start:m.start,there:m.there,leave:m.leave,end:m.end}}:{})};
  })};
 };
}
