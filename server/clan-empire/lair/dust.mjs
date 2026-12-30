import {HASTE_IDS,HORN,HORN_DAY,DUST,DUST_DAY,DUST_IDS,DUST_MAP,DUST_MAX,isDust,mapDust} from "../../../release/clan-empire-preview/dust-world.mjs";
// Moon dust inside the lair state: {q,h,e, day: last gift, d: day of the map count, n: found on the map that day}.
const DAY=86400000,none={q:0,h:0,e:0,day:0,d:0,n:0},whole=n=>Number.isSafeInteger(n)&&n>=0;
export function cleanDust(d){if(d!==undefined&&(!isDust(d)||![d.day,d.d,d.n].every(whole)))throw Error("invalid_lair_state");}
const today=now=>Math.floor(now/DAY);
// Horns and feathers: how many there are, d and n count the horns blown today.
const bare={horn:0,feather:0,rain:0,d:0,n:0};
export function cleanHaste(h){if(h!==undefined&&(h===null||typeof h!=="object"||![h.horn,h.feather,h.rain,h.d,h.n].every(whole)))throw Error("invalid_lair_state");}
export const addHaste=(s,id,n=1)=>{const h=s.haste??bare;return {...s,haste:{...h,[id]:Math.min(DUST_MAX,h[id]+n)}};};
// Buying never burns: what does not fit is not sold.
export function stockSpeed(s,id,n){
 if(HASTE_IDS.includes(id))return (s.haste??bare)[id]+n>DUST_MAX?null:addHaste(s,id,n);
 const size=id.slice(4);return (s.dust??none)[size]+n>DUST_MAX?null:addDust(s,{[size]:n});
}
const blown=(h,now)=>h.d===today(now)?h.n:0;
// start names the very trip the button was drawn for.
export function hasten(s,id,start,now){
 const h=s.haste??bare,{army}=s;if(!(h[id]>0))return null;
 if(id==="horn"){
  const r=army.raid,n=blown(h,now);if(!r||r.start!==start||r.end<=now||n>=HORN_DAY)return null;
  const end=Math.max(now,r.end-HORN);return {state:{...s,haste:{...h,horn:h.horn-1,d:today(now),n:n+1},army:{...army,raid:{...r,end}}},end};
 }
 // The fire is named by its end.
 if(id==="rain")return s.map?.fire===start&&start>now?{state:{...s,haste:{...h,rain:h.rain-1},map:{...s.map,fire:0}},end:now}:null;
 const k=army.strike;if(!k||k.start!==start||k.leave>now||k.end<=now)return null;
 return {state:{...s,haste:{...h,feather:h.feather-1},army:{...army,strike:{...k,end:now}}},end:now};
}
export const hasteView=(s,now)=>{const h=s.haste??bare;return {horn:h.horn,feather:h.feather,rain:h.rain,left:HORN_DAY-blown(h,now)};};
export const addDust=(s,gain)=>{const d=s.dust??none;return {...s,dust:{...d,...Object.fromEntries(DUST_IDS.map(id=>[id,Math.min(DUST_MAX,d[id]+(gain[id]??0))]))}};};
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
// target: "den.4" (a construction by name and level), "train" or "heal". null: nothing to hurry.
export function hurry(s,target,size,now){
 if(!(s.dust?.[size]>0))return null;
 const ms=DUST[size],paid={...s,dust:{...s.dust,[size]:s.dust[size]-1}},{army}=s;
 if(target==="train")return army.train?{state:{...paid,army:{...army,train:{...army.train,end:sooner(army.train.end,now,ms)}}},end:sooner(army.train.end,now,ms)}:null;
 if(target==="heal"){
  if(!army.hurt.length)return null;
  const hurt=army.hurt.map(h=>({...h,until:sooner(h.until,now,ms),...(h.from===undefined?{}:{from:Math.min(h.from,sooner(h.until,now,ms))})}));
  return {state:{...paid,army:{...army,hurt}},end:Math.max(...hurt.map(h=>h.until))};
 }
 const slot=["build","second"].find(k=>s[k]&&s[k].id+"."+s[k].to===target);
 return slot?{state:{...paid,[slot]:{...s[slot],end:sooner(s[slot].end,now,ms)}},end:sooner(s[slot].end,now,ms)}:null;
}
export const dustView=(s,now)=>({...Object.fromEntries(DUST_IDS.map(id=>[id,(s.dust??none)[id]])),day:(s.dust??none).day<today(now),left:DUST_MAP-(s.dust?.d===today(now)?s.dust.n:0)});
