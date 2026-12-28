// Moon dust shortens a construction, a training or the healing of everybody in
// the infirmary. The same numbers for the server and the page.
const minute=60000;
export const DUST=Object.freeze({q:15*minute,h:60*minute,e:480*minute}),DUST_IDS=Object.freeze(Object.keys(DUST)),DUST_MAX=99;
// The gift of the day, the most the map gives in a day, and the den the second construction needs.
export const DUST_DAY=2,DUST_MAP=6,SECOND_DEN=4;
export const mapDust=level=>level>=4?2:level>=3?1:0;
// The better the pack did against the world boss, the more there is.
export const bossDust=stage=>stage>=5?{h:3,e:1}:stage>=3?{h:2}:stage>=1?{h:1}:{q:1};
export const isDustOrder=c=>/^dust:((den|sawmill|store|barracks|wall)\.([1-9]|10)|train|heal):[qhe]$/.test(c);
const int=n=>Number.isSafeInteger(n)&&n>=0;
export const isDust=d=>d!==null&&typeof d==="object"&&!Array.isArray(d)&&DUST_IDS.every(id=>int(d[id])&&d[id]<=DUST_MAX);
export const dustText=(gain,t)=>DUST_IDS.filter(id=>gain?.[id]).map(id=>"🌙 "+(id==="q"?"15 "+t.m:(id==="h"?1:8)+" "+t.h)+" ×"+gain[id]).join(" · ");
