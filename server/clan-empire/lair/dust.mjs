import {DUST,DUST_DAY,DUST_IDS,DUST_MAP,DUST_MAX,isDust,mapDust} from "../../../release/clan-empire-preview/dust-world.mjs";
// Moon dust inside the lair state: {q,h,e, day: last gift, d: day of the map count, n: found on the map that day}.
const DAY=86400000,none={q:0,h:0,e:0,day:0,d:0,n:0},whole=n=>Number.isSafeInteger(n)&&n>=0;
export function cleanDust(d){if(d!==undefined&&(!isDust(d)||![d.day,d.d,d.n].every(whole)))throw Error("invalid_lair_state");}
const today=now=>Math.floor(now/DAY);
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
