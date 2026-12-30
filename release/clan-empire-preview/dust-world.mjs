// Moon dust shortens a construction, a training or the healing of everybody in
// the infirmary. The same numbers for the server and the page.
const minute=60000;
export const DUST=Object.freeze({q:15*minute,h:60*minute,e:480*minute}),DUST_IDS=Object.freeze(Object.keys(DUST)),DUST_MAX=99;
// The gift of the day, the most the map gives in a day, and the den the second construction needs.
export const DUST_DAY=2,DUST_MAP=6,SECOND_DEN=4;
export const mapDust=level=>level>=4?2:level>=3?1:0;
// The better the pack did against the world boss, the more there is.
export const bossDust=stage=>stage>=5?{h:3,e:1}:stage>=3?{h:2}:stage>=1?{h:1}:{q:1};
export const isDustOrder=c=>/^dust:((den|sawmill|store|barracks|wall|market)\.([1-9]|10)|train|heal):[qhe]$/.test(c);
// Gifts for coming often: a chest every few hours, the last one of a day is the best,
// and a thing for each day of the check-in week on top of its gold.
export const CHEST=Object.freeze({ms:4*60*minute,day:4});
export const WEEK=Object.freeze([{dust:{q:2}},{materials:{hide:5,bone:5}},{haste:"horn"},{materials:{ore:8}},{dust:{h:2}},{haste:"feather"},{dust:{e:1},materials:{essence:1}}]);
export const isGiftOrder=c=>/^(chest|week):(0|[1-9]\d{0,15})$/.test(c);
export const isGifts=g=>g!==null&&typeof g==="object"&&[g.at,g.next,g.n].every(int)&&typeof g.week==="boolean";
export const isGift=g=>g!==null&&typeof g==="object"&&[g.gold??0,g.wood??0,...Object.values(g.materials??{}),...Object.values(g.dust??{})].every(int)&&(g.haste===undefined||HASTE_IDS.includes(g.haste));
// The horn calls an expedition home an hour earlier, a few times a day; the feather
// brings a squad that already walks home from a raid back at once. The road to a
// neighbour is never shortened: whoever is attacked keeps the time to call for help.
// The rain puts out the fire of a robbed lair, which only looks bad and takes nothing.
export const HORN=60*minute,HORN_DAY=3,HASTE_IDS=Object.freeze(["horn","feather","rain"]),HASTE_SIGN=Object.freeze({horn:"📯",feather:"🪶",rain:"🌧️"});
export const isHasteOrder=c=>/^haste:(horn|feather|rain):(0|[1-9]\d{0,15})$/.test(c);
export const isHaste=h=>h!==null&&typeof h==="object"&&[h.horn,h.feather,h.rain,h.left].every(int);
const int=n=>Number.isSafeInteger(n)&&n>=0;
export const isDust=d=>d!==null&&typeof d==="object"&&!Array.isArray(d)&&DUST_IDS.every(id=>int(d[id])&&d[id]<=DUST_MAX);
export const dustText=(gain,t)=>DUST_IDS.filter(id=>gain?.[id]).map(id=>"🌙 "+(id==="q"?"15 "+t.m:(id==="h"?1:8)+" "+t.h)+" ×"+gain[id]).join(" · ");
