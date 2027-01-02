import {createHash} from "node:crypto";
import {bossView,isBossRecord} from "./world-boss.mjs";
import {fortsView} from "./forts.mjs";
import {PALACE,bossCell,bossRound,DAY,KINDS,SIZE,STRIKE,at,crowdOf,goneAt,pointOf,isCell,isSpy,sectorOf} from "../../../release/clan-empire-preview/map-world.mjs";
import {ROLES,isBanner} from "../../../release/clan-empire-preview/clan-world.mjs";
import {isScout} from "../../../release/clan-empire-preview/fort-world.mjs";
import {DISTRICTS,FIRST} from "../../../release/clan-empire-preview/district-world.mjs";
// The player's own part of the world map, kept inside the lair state:
// {home, moved, calm (no raids by this player until then), day:{d,gold,wood,items,ore (absent before the ore had its own count)}, used, d (the district, the first one when absent)}. The world boss adds boss. Raids add shield (safe until),
// fire (a robbed lair burns until then), struck (the last raid already counted), helped (wounded of the squads that guard this lair, see strikes.mjs), log (recent battles), spy and scout (the palace of another clan, paid with crystals).
// Who lives where is read from the homes of all players; a place that somebody
// has set out for is a row of map_taken. "used" belongs to the first small map.
const whole=n=>Number.isSafeInteger(n)&&n>=0;
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
export function cleanMap(m){
 if(m===undefined||m===null)return null;
 const d=m?.day;
 if(!plain(m)||!isCell(m.home)||typeof m.moved!=="boolean"||m.d!==undefined&&!DISTRICTS.some(x=>x.id===m.d)||d!==null&&(!plain(d)||![d.d,d.gold,d.wood,d.items,d.ore??0].every(whole))||
  ![m.shield??0,m.struck??0,m.calm??0,m.fire??0].every(whole)||!Array.isArray(m.log??[])||(m.log??[]).length>8||!(m.log??[]).every(e=>plain(e)&&typeof e.name==="string"&&typeof e.won==="boolean"&&[e.at,e.wood,e.hurt,e.traps??0,e.help??0].every(whole))||m.helped!==undefined&&(!plain(m.helped)||!Object.values(m.helped).every(whole))||
  m.boss!==undefined&&m.boss!==null&&!isBossRecord(m.boss)||m.spy!==undefined&&m.spy!==null&&!isSpy(m.spy)||m.scout!==undefined&&!isScout(m.scout)||
  !Array.isArray(m.used)||m.used.length>20||!m.used.every(u=>Array.isArray(u)&&u.length===2&&pointOf(u[0])&&whole(u[1])))throw Error("invalid_lair_state");
 return m;
}
export const districtOf=map=>map?.d??FIRST;
export const newHome=home=>({home,moved:false,day:null,used:[]});
// A taken place is gone for the rest of its wave.
export const reopens=m=>goneAt(m.p)||m.leave+KINDS[pointOf(m.p).kind].rest;
export function spendDay(day,loot,now){
 const d=Math.floor(now/DAY),old=day?.d===d?day:{gold:0,wood:0,items:0},{ore=0,...rest}=loot.materials;
 return {d,gold:old.gold+loot.gold,wood:old.wood+loot.wood,items:old.items+Object.values(rest).reduce((a,n)=>a+n,0),ore:(old.ore??0)+ore};
}
const isMarch=m=>plain(m)&&pointOf(m.p)&&[m.start,m.there,m.leave,m.end].every(whole);
const isMove=k=>plain(k)&&typeof k.v==="string"&&isCell(k.home)&&[k.start,k.there,k.leave,k.end].every(whole);
export const levelOf=(r,now)=>{const b=r.build,level=Number.isInteger(r.den)&&r.den>=1&&r.den<=10?r.den:1;return b?.id==="den"&&b.end<=now?b.to:level;};
// A raid that has arrived protects its victim at once, counted or not.
export function guardOf(row,strikes,now){
 const coming=strikes.filter(k=>k&&k.v===row.key);
 return {shield:Math.max(row.shield,...coming.filter(k=>k.there<=now&&k.there>row.struck).map(k=>k.there+STRIKE.shield)),busy:coming.some(k=>k.there>now)};
}
// One damaged player must not close the map for everybody.
export function worldRow(r){
 if(!plain(r)||!isCell(r.home)){console.error("MAP_ROW_INVALID");return null;}
 return {...r,march:isMarch(r.march)?r.march:null,strike:isMove(r.strike)?r.strike:null,shield:whole(r.shield)?r.shield:0,struck:whole(r.struck)?r.struck:0,fire:whole(r.fire)?r.fire:0};
}
export const DISTRICT_SQL="select clan_empire.read_district_v1($1::text,$2::text,$3::integer) as world";
// Everything the readers of a district have in common, counted once.
function digest(world,burns){
 if(!plain(world)||!whole(world.now)||![world.players,world.taken].every(Array.isArray)||!plain(world.clans))throw Error("invalid_database_response");
 const rows=world.players.map(worldRow).filter(Boolean).map(({raid,...r})=>raid?{...r,fire:burns(raid,world.now)}:r),struck=new Map(),taken=new Map();
 for(const {strike:k} of rows)if(k)struck.set(k.v,[...(struck.get(k.v)??[]),k]);
 for(const [id,until] of world.taken)if(pointOf(id)&&whole(until)){const s=sectorOf(pointOf(id).cell);taken.set(s,[...(taken.get(s)??[]),[id,until]]);}
 return {raw:world,rows,struck,taken,crowd:crowdOf(rows.map(r=>r.home)),homes:rows.map(r=>r.home),
  banner:id=>{const c=world.clans[id],b=c&&{name:c.name,crest:c.crest};return b&&isBanner(b)?b:null;}};
}
// One reading of the database serves everybody for a few seconds, however many
// players look at the map. The clock of the answer keeps running meanwhile.
// Whoever has just given an order always sees what it did: that player waits for
// a reading that began after the order, at most one such reading in a pause.
export function createDistrictMemory({query,burns=()=>0,ttl=4000,pause=1000,clock=Date.now,wait=ms=>new Promise(r=>setTimeout(r,ms))}){
 const kept=new Map(),owed=new Map();
 const answer=(w,now)=>({...w.world,now:w.world.raw.now+Math.max(0,now-w.at)});
 async function load(proof,subject,district){
  const from=clock(),result=await query(DISTRICT_SQL,[createHash("sha256").update(proof).digest("hex"),subject,district],proof);
  if(result?.rows?.length!==1)throw Error("invalid_database_response");
  if(result.rows[0].world===null)throw Error("invalid_credentials");
  const fresh={world:digest(result.rows[0].world,burns),from,at:clock()};
  kept.set(district,{...kept.get(district),fresh});
  return fresh;
 }
 return {
  stale(proof){if(owed.size>5000)owed.clear();owed.set(proof,clock());},
  async read(proof,subject,district){
   for(;;){
    const {fresh,loading}=kept.get(district)??{},now=clock(),since=owed.get(proof)??-1;
    if(fresh&&now<fresh.at+ttl&&fresh.from>since){owed.delete(proof);return answer(fresh,now);}
    if(loading){try{const w=await loading;if(w.from>since)return answer(w,clock());}catch{/* that session may have ended: ask with the own one */}continue;}
    if(fresh&&now<fresh.at+ttl&&now<fresh.at+pause){await wait(fresh.at+pause-now);continue;}
    const own=load(proof,subject,district);own.catch(()=>{});kept.set(district,{fresh,loading:own});
    try{const w=await own;if(w.from>since)owed.delete(proof);if(w.from>=since)return answer(w,clock());}
    finally{const k=kept.get(district);if(k.loading===own)kept.set(district,{...k,loading:undefined});}
   }
  }
 };
}
// "X0.Y0.X1.Y1", the cells on the screen and a little around them, and ":all"
// when the page also wants every lair for its small map.
const MOST=100;
export function parseArea(text){
 const m=/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(:all)?$/.exec(text??"");
 if(!m)return null;
 const [x0,y0,x1,y1]=m.slice(1,5).map(Number);
 return x0<=x1&&y0<=y1&&x1<SIZE&&y1<SIZE&&x1-x0<MOST&&y1-y0<MOST?{x0,y0,x1,y1,all:!!m[5]}:null;
}
const inside=(a,cell)=>{const {x,y}=at(cell);return x>=a.x0&&x<=a.x1&&y>=a.y0&&y<=a.y1;};
const crosses=(a,from,to)=>{const p=at(from),q=at(to);return Math.max(p.x,q.x)>=a.x0&&Math.min(p.x,q.x)<=a.x1&&Math.max(p.y,q.y)>=a.y0&&Math.min(p.y,q.y)<=a.y1;};
const trip=m=>({start:m.start,there:m.there,leave:m.leave,end:m.end});
// Shows names, den levels, homes and moving squads. Strength, loot and account
// identifiers of other players never leave the server.
export function createMapService({verifySession,memory}){
 if(typeof verifySession!=="function"||typeof memory?.read!=="function")throw Error("invalid_configuration");
 return async({proof,area:text})=>{
  const area=parseArea(text);
  if(!area)throw Error("invalid_request");
  const identity=await verifySession(proof);
  if(identity?.provider!=="telegram"||typeof identity.subject!=="string")throw Error("invalid_credentials");
  const w=await memory.read(proof,identity.subject,FIRST),{now,rows}=w,me=rows.find(r=>r.subject===identity.subject)??null;
  const role=ROLES.includes(me?.role)?me.role:null,clan=role?me.clan:null;
  const hunt=bossView(rows.filter(r=>r.boss||r.squad).map(r=>({name:r.name,me:r===me,home:r.home,boss:r.boss,squad:r.squad})),now);
  const forts=fortsView({...w.raw.forts,me:me?.key??null,clan},now);
  const sieges=new Set(forts.moving.filter(m=>m.end>now).map(m=>m.home)),shown=rows.filter(r=>r===me||inside(area,r.home)||me&&r.strike?.v===me.key&&r.strike.end>now||
   r.march&&r.march.end>now&&crosses(area,r.home,pointOf(r.march.p).cell)||r.strike&&r.strike.end>now&&crosses(area,r.home,r.strike.home)||hunt.squads.has(r.home)&&crosses(area,r.home,bossCell(bossRound(r.squad.start).n))||sieges.has(r.home)&&crosses(area,r.home,PALACE.cell));
  const closed=[];for(let s=0;s<w.crowd.length;s++)for(const c of w.taken.get(s)??[])if(c[1]>now&&inside(area,pointOf(c[0]).cell))closed.push(c);
  return {now,district:FIRST,boss:hunt.boss,clan:{role},forts,closed,crowd:w.crowd,
   mates:clan?rows.filter(r=>r!==me&&r.clan===clan).map(r=>({name:String(r.name),home:r.home})):[],...(area.all?{homes:w.homes}:{}),
   players:shown.map(r=>{
    const m=r.march,k=r.strike,guard=guardOf(r,w.struck.get(r.key)??[],now),flag=r.clan&&w.banner(r.clan);
    return {name:String(r.name),home:r.home,level:levelOf(r,now),...(guard.shield>now?{shield:guard.shield}:{}),...(r.fire>now?{fire:r.fire}:{}),...(guard.busy?{busy:true}:{}),...(flag?{clan:{...flag,...(r.clan===clan?{mine:true}:{})}}:{}),
     ...(hunt.squads.has(r.home)?{hunt:hunt.squads.get(r.home)}:{}),...(k&&k.end>now?{strike:{home:k.home,...trip(k)}}:{}),...(r===me?{me:true}:{}),...(m&&m.end>now?{march:{p:m.p,...trip(m)}}:{})};
   })};
 };
}
