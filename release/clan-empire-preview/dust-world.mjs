// Moon dust shortens construction and training.
const minute=60000;
export const DUST=Object.freeze({q:15*minute,m:30*minute,h:60*minute}),DUST_IDS=Object.freeze(Object.keys(DUST)),DUST_MAX=99;
// The gift of the day, the most the map gives in a day, and the den the second construction needs.
export const DUST_DAY=2,DUST_MAP=6,SECOND_DEN=4;
export const mapDust=level=>level>=4?2:level>=3?1:0;
// The better the pack did against the world boss, the more there is.
export const bossDust=stage=>stage>=5?{h:11}:stage>=3?{h:2}:stage>=1?{h:1}:{q:1};
export const isDustOrder=c=>/^dust:((den|sawmill|store|barracks|wall|market)\.([1-9]|10)|train):[qmh]$/.test(c);
// Gifts for coming often: a chest every few hours, the last one of a day is the best,
// and a thing for each day of the check-in week on top of its gold.
export const CHEST=Object.freeze({ms:4*60*minute,day:4});
export const WEEK=Object.freeze([{dust:{q:2}},{materials:{hide:5,bone:5}},{haste:"horn"},{materials:{ore:8}},{dust:{h:2}},{haste:"feather"},{dust:{h:8},materials:{essence:1}}]);
export const isGiftOrder=c=>/^(chest|week):(0|[1-9]\d{0,15})$/.test(c);
export const isGifts=g=>g!==null&&typeof g==="object"&&[g.at,g.next,g.n].every(int)&&typeof g.week==="boolean";
export const isGift=g=>g!==null&&typeof g==="object"&&[g.gold??0,g.wood??0,...Object.values(g.materials??{}),...Object.values(g.dust??{})].every(int)&&(g.haste===undefined||HASTE_IDS.includes(g.haste));
// One horn shortens one travelling leg, never time spent fighting or gathering.
export const FEATHER=DUST.h,HORN=DUST.h,HORN_DAY=3;
export const HORNS=Object.freeze(["hornq","hornm","horn"]),FEATHERS=Object.freeze(["featherq","featherm","feather"]);
export const HASTE_IDS=Object.freeze([...HORNS,...FEATHERS,"rain"]);
export const HASTE_SIGN=Object.freeze({horn:"📯",feather:"🪶",rain:"🌧️"});
export const hasteKind=id=>HORNS.includes(id)?"horn":FEATHERS.includes(id)?"feather":id;
export const hasteMs=id=>id.endsWith("q")?DUST.q:id.endsWith("m")?DUST.m:DUST.h;
export const dustSize=Object.freeze({dustquarter:"q",dustm:"m",dusth:"h"});
export const stockedSizes=(ids,h)=>{const have=ids.filter(id=>h?.[id]);return have.length?have:[ids.at(-1)];};
// Pin a map order to a direction and the deadline shown when it was drawn.
export const isHasteOrder=c=>/^haste:(?:rain|feather[qm]?|horn[qm]?(?::(?:take|raid|boss|aid|fort[012]?|part[0-4])-(?:out|back))?):(?:0|[1-9]\d{0,15})$/.test(c);
export function hornOrder(key,m,now){
 if(!m||now>=m.end)return null;
 if(now<m.there)return "haste:horn:"+key+"-out:"+m.there;
 if(now>=m.leave&&Number.isSafeInteger(m.end))return "haste:horn:"+key+"-back:"+m.end;
 return null;
}
export const isHaste=h=>h!==null&&typeof h==="object"&&[h.horn,h.feather,h.rain,h.left].every(int)&&HASTE_IDS.every(id=>h[id]===undefined||int(h[id]));
const int=n=>Number.isSafeInteger(n)&&n>=0;
export const isDust=d=>d!==null&&typeof d==="object"&&!Array.isArray(d)&&DUST_IDS.every(id=>(id==="m"&&d.m===undefined||int(d[id])&&d[id]<=(id==="h"?9*DUST_MAX:DUST_MAX)));
export const dustDuration=(id,t)=>DUST[id]<DUST.h?DUST[id]/minute+" "+t.m:DUST[id]/DUST.h+" "+t.h;
export const dustText=(gain,t)=>DUST_IDS.filter(id=>gain?.[id]).map(id=>"🌙 "+dustDuration(id,t)+" ×"+gain[id]).join(" · ");
