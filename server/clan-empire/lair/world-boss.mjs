import {createHash} from "node:crypto";
import {BOSS,BOSS_HEALTH,bossRound,bossStage,isCell} from "../../../release/clan-empire-preview/map-world.mjs";
// Nobody owns the health of the boss: it is what the blows of all players
// leave of it. Everybody keeps only their own blows, {n, hits:[[at, damage]],
// paid, prev}, where prev is the round before, still open for its reward.
export const BOSS_SQL="select clan_empire.read_boss_v1($1::text,$2::text) as boss";
const whole=n=>Number.isSafeInteger(n)&&n>=0;
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const isRound=r=>plain(r)&&whole(r.n)&&typeof r.paid==="boolean"&&Array.isArray(r.hits)&&r.hits.length<=BOSS.tries&&r.hits.every(h=>Array.isArray(h)&&h.length===2&&h.every(whole));
export const isBossRecord=r=>isRound(r)&&(r.prev===undefined||r.prev===null||isRound(r.prev));
export const roundOf=(r,n)=>r?.n===n?r:r?.prev?.n===n?r.prev:null;
const sum=(r,now)=>(r?.hits??[]).filter(h=>h[0]<=now).reduce((a,h)=>a+h[1],0);
export function addBlow(r,n,at,dmg){
 if(r?.n===n)return {...r,hits:[...r.hits,[at,dmg]]};
 const old=r?.n===n-1?{n:r.n,hits:r.hits,paid:r.paid}:null;
 return {n,hits:[[at,dmg]],paid:false,prev:old};
}
export const pay=(r,n)=>r.n===n?{...r,paid:true}:{...r,prev:{...r.prev,paid:true}};
export function bossState(records,n,now){
 const damage=records.reduce((a,r)=>a+sum(roundOf(r,n),now),0);
 return {damage,stage:bossStage(damage),dead:damage>=BOSS_HEALTH};
}
// The reward opens once the boss has fallen or left, and closes with the next round.
export function rewardFor(own,records,n,now){
 const round=bossRound(now),r=roundOf(own,n);
 if(!r||r.paid||!r.hits.length||n!==round.n&&n!==round.n-1||r.hits.some(h=>h[0]>now))return null;
 const state=bossState([own,...records],n,now);
 return n<round.n||now>=round.until||state.dead?{stage:state.stage,own:sum(r,now)}:null;
}
export const bossRecords=raw=>{if(!Array.isArray(raw))throw Error("invalid_database_response");return raw.filter(isBossRecord);};
// Names and damage are public; squads show only their road.
export function bossView(raw,now){
 if(!Array.isArray(raw))throw Error("invalid_database_response");
 const rows=raw.filter(r=>plain(r)).map(r=>({...r,boss:isBossRecord(r.boss)?r.boss:null})),{n,from,until,next}=bossRound(now),all=rows.map(r=>r.boss);
 const me=rows.find(r=>r.me===true)?.boss??null,others=rows.filter(r=>r.me!==true).map(r=>r.boss),{damage,stage,dead}=bossState(all,n,now);
 const list=rows.map(r=>({name:String(r.name),dmg:sum(roundOf(r.boss,n),now),...(r.me===true?{me:true}:{})})).filter(r=>r.dmg).sort((a,b)=>b.dmg-a.dmg);
 const reward=[n,n-1].map(k=>{const w=rewardFor(me,others,k,now);return w&&{n:k,...w};}).find(Boolean)??null;
 return {boss:{n,from,until,next,damage:Math.min(damage,BOSS_HEALTH),stage,dead,hunters:list.length,top:list.slice(0,5),tries:roundOf(me,n)?.hits.length??0,mine:sum(roundOf(me,n),now),reward},
  squads:new Map(rows.filter(r=>isCell(r.home)&&plain(r.squad)&&[r.squad.start,r.squad.there,r.squad.leave,r.squad.end].every(whole)&&r.squad.end>now).map(r=>[r.home,{start:r.squad.start,there:r.squad.there,leave:r.squad.leave,end:r.squad.end}]))};
}
export async function readBoss(query,proof,subject,now){
 const result=await query(BOSS_SQL,[createHash("sha256").update(proof).digest("hex"),subject]);
 if(result?.rows?.length!==1)throw Error("invalid_database_response");
 if(result.rows[0].boss===null)throw Error("invalid_credentials");
 return bossView(result.rows[0].boss,now);
}
