import {HASTE_IDS,hasteKind,hasteMs,dustSize,HORN_DAY,DUST,DUST_DAY,DUST_IDS,DUST_MAP,DUST_MAX,isDust,mapDust} from "../../../release/clan-empire-preview/dust-world.mjs";
// Moon dust inside the lair state: {q,m,h, day: last gift, d: day of the map count, n: found on the map that day}.
const DAY=86400000,none={q:0,m:0,h:0,day:0,d:0,n:0},whole=n=>Number.isSafeInteger(n)&&n>=0;
// Legacy eight-hour stacks can exceed the normal shop cap after conversion.
export function cleanDust(d){
 if(d===undefined)return d;
 if(!isDust(d)||![d.day,d.d,d.n,d.e??0].every(whole)||(d.e??0)>DUST_MAX||d.e&&d.h>DUST_MAX)throw Error("invalid_lair_state");
 const {e=0,...stock}=d;
 return {...stock,m:d.m??0,h:d.h+8*e};
}
const today=now=>Math.floor(now/DAY);
// Horns and feathers: how many there are, d and n count the horns blown today.
const bare={horn:0,feather:0,rain:0,d:0,n:0};
export function cleanHaste(h){if(h!==undefined&&(h===null||typeof h!=="object"||![h.horn,h.feather,h.rain,h.d,h.n].every(whole)||!HASTE_IDS.every(id=>h[id]===undefined||whole(h[id]))))throw Error("invalid_lair_state");}
export const addHaste=(s,id,n=1)=>{const h=s.haste??bare;return {...s,haste:{...h,[id]:Math.min(DUST_MAX,(h[id]??0)+n)}};};
// Buying never burns: what does not fit is not sold.
export function stockSpeed(s,id,n){
 if(HASTE_IDS.includes(id))return (s.haste?.[id]??0)+n>DUST_MAX?null:addHaste(s,id,n);
 const size=dustSize[id];return !size||(s.dust?.[size]??0)+n>DUST_MAX?null:addDust(s,{[size]:n});
}
const blown=(h,now)=>h.d===today(now)?h.n:0;
function shortenTrip(s,target,deadline,now,ms){
 const {army}=s;
 if(!target){
  const r=army.raid;
  if(!r||r.start!==deadline||r.end<=now)return null;
  const end=Math.max(now,r.end-ms);
  return {state:{...s,army:{...army,raid:{...r,end}}},end};
 }
 const [key,direction]=target.split("-"),back=direction==="back";
 if(key.startsWith("part")){
  const i=Number(key.slice(4)),part=army.parts?.[i];
  if(!back||!part||part.end!==deadline||deadline<=now)return null;
  const end=Math.max(now,deadline-ms),parts=army.parts.slice();
  parts[i]={...part,end,until:end+(part.until-deadline)};
  return {state:{...s,army:{...army,parts}},end};
 }
 const slot={take:"march",raid:"strike",boss:"boss",aid:"guard"}[key],m=army[slot];
 if(!m||deadline<=now||deadline!==(back?m.end:m.there))return null;
 const end=Math.max(now,deadline-ms),delta=deadline-end;
 let map=s.map,next;
 if(back){
  if(now<(slot==="guard"?m.gone:m.leave))return null;
  next={...m,end};
 }else if(slot==="guard"){
  if(m.gone!==undefined)return null;
  next={...m,there:end,road:m.road??m.there-m.start};
 }else{
  next={...m,there:end,leave:m.leave-delta,end:m.end-delta};
  if(slot==="boss"){
   // Damage was scheduled at departure. Move that hit instead of adding another.
   const i=map?.boss?.hits.findIndex(([at,dmg])=>at===deadline&&dmg===m.dmg);
   if(!(i>=0))return null;
   const hits=map.boss.hits.slice();hits[i]=[end,m.dmg];
   map={...map,boss:{...map.boss,hits}};
  }
 }
 return {state:{...s,map,army:{...army,[slot]:next}},end};
}
export function hasten(s,id,deadline,now,target,fort){
 const h=s.haste??bare;
 if(!h[id])return null;
 if(id==="rain")return s.map?.fire===deadline&&deadline>now?{state:{...s,haste:{...h,rain:h.rain-1},map:{...s.map,fire:0}},end:now}:null;
 const kind=hasteKind(id),ms=hasteMs(id);
 if(kind==="feather"){
  const {army}=s;
  if(deadline<=now||deadline!==Math.max(...army.hurt.map(group=>group.until)))return null;
  const hurt=army.hurt.map(group=>{
   const until=sooner(group.until,now,ms);
   return {...group,until,...(group.from===undefined?{}:{from:Math.min(group.from,until)})};
  });
  return {state:{...s,haste:{...h,[id]:h[id]-1},army:{...army,hurt}},end:sooner(deadline,now,ms)};
 }
 const n=blown(h,now);
 if(kind!=="horn"||n>=HORN_DAY)return null;
 const result=target?.startsWith("fort")?fort?.(ms):shortenTrip(s,target,deadline,now,ms);
 if(!result)return null;
 return {...result,state:{...result.state,haste:{...h,[id]:h[id]-1,d:today(now),n:n+1}}};
}
export const hasteView=(s,now)=>{const h=s.haste??bare;return {...Object.fromEntries(HASTE_IDS.filter(id=>h[id]!==undefined).map(id=>[id,h[id]])),left:HORN_DAY-blown(h,now)};};
export const addDust=(s,gain)=>{const d=s.dust??none;return {...s,dust:{...d,...Object.fromEntries(DUST_IDS.map(id=>[id,Math.max(d[id]??0,Math.min(DUST_MAX,(d[id]??0)+(gain[id]??0)))]))}};};
export function dailyDust(s,now){
 if((s.dust??none).day>=today(now))return null;
 const next=addDust(s,{q:DUST_DAY});return {...next,dust:{...next.dust,day:today(now)}};
}
export function foundDust(s,level,now){
 const d=s.dust??none,had=d.d===today(now)?d.n:0,q=Math.min(mapDust(level),DUST_MAP-had);
 if(q<=0)return {state:s,gain:null};
 const next=addDust(s,{q});return {state:{...next,dust:{...next.dust,d:today(now),n:had+q}},gain:{q}};
}
const sooner=(end,now,ms)=>Math.max(now,end-ms);
// target: "den.4" (a construction by name and level) or "train". null: nothing to hurry.
export function hurry(s,target,size,now){
 if(!DUST_IDS.includes(size)||!(s.dust?.[size]>0))return null;
 const ms=DUST[size],paid={...s,dust:{...s.dust,[size]:s.dust[size]-1}},{army}=s;
 if(target==="train")return army.train?{state:{...paid,army:{...army,train:{...army.train,end:sooner(army.train.end,now,ms)}}},end:sooner(army.train.end,now,ms)}:null;
 const slot=["build","second"].find(k=>s[k]&&s[k].id+"."+s[k].to===target);
 return slot?{state:{...paid,[slot]:{...s[slot],end:sooner(s[slot].end,now,ms)}},end:sooner(s[slot].end,now,ms)}:null;
}
export const dustView=(s,now)=>({...Object.fromEntries(DUST_IDS.map(id=>[id,s.dust?.[id]??0])),day:(s.dust??none).day<today(now),left:DUST_MAP-(s.dust?.d===today(now)?s.dust.n:0)});
