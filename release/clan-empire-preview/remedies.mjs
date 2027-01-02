// The healing potions: one table for the server and the screen. Each returns a
// fixed number of points, so the small ones stay useful on every level.
export const REMEDIES=Object.freeze(Object.fromEntries([["small",25,50,1],["medium",60,120,5],["large",120,240,10],["great",200,400,20],["imperial",300,600,25]].map(([id,heal,gold,level])=>["health_"+id,Object.freeze({heal,gold,level})])));
export const REMEDY_IDS=Object.freeze(Object.keys(REMEDIES));
export const POTION_IDS=Object.freeze(["health","energy",...REMEDY_IDS]);
export const POTION_STOCK=10;
export const isRemedyStock=v=>!!v&&typeof v==="object"&&Object.keys(v).length===REMEDY_IDS.length&&REMEDY_IDS.every(id=>Number.isInteger(v[id])&&v[id]>=0&&v[id]<=POTION_STOCK);
// A hundred minutes from nothing to full on any level; the server counts the same.
export const HEALTH_FULL_MS=6000000;
// What the wolf has now, counted from the last answer of the server and its clock.
// During a hunt the wounds belong to the fight, so nothing runs then.
export function healthNow(snapshot,now){
 const c=snapshot.character,mend=snapshot.wilds?.run?undefined:snapshot.wilds?.mend;
 if(!Number.isSafeInteger(mend)||c.health>=c.maxHealth)return {health:c.health,left:0};
 const left=Math.max(0,mend-Math.max(0,(now??c.serverTime)-c.serverTime));
 return {health:Math.max(c.health,c.maxHealth-Math.ceil(left*c.maxHealth/HEALTH_FULL_MS)),left};
}
export const perMinute=(max,language)=>(max*60000/HEALTH_FULL_MS).toLocaleString(language,{maximumFractionDigits:2});
export function countdownText(ms){
 const s=Math.max(0,Math.ceil(ms/1000)),pad=n=>String(n).padStart(2,"0");
 return Math.floor(s/3600)+":"+pad(Math.floor(s/60)%60)+":"+pad(s%60);
}
