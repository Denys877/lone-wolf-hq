import {cleanLeaders,leadership,leadersView} from "./leaders.mjs";
// Pure rules of the barracks. The squad lives inside the lair state, so no
// migration is needed. Time comes from the server and is settled when read.
export const UNITS=Object.freeze(["scout","guard","fang"]);
const minute=60000,hour=60*minute;
export const UNIT=Object.freeze({
 scout:{attack:4,defense:4,carry:3,gold:30,wood:5,materials:{meat:1},ms:2*minute,opens:1},
 guard:{attack:4,defense:10,carry:1,gold:45,wood:10,materials:{hide:1},ms:4*minute,opens:1},
 fang:{attack:10,defense:4,carry:1,gold:60,wood:10,materials:{fang:1},ms:5*minute,opens:2}
});
// Index 0 is an unbuilt barracks.
export const CAPACITY=Object.freeze([0,10,20,35,60,100]);
export const MIN_SQUAD=3,MAX_ORDER=200;
// A fixed find keeps small squads worthwhile; then gold and wood per carried load; materials: one piece for that many loads.
export const RAIDS=Object.freeze({
 grove:{ms:hour,need:40,base:{gold:5,wood:10},gold:.2,wood:.4,materials:{hide:25,bone:30}},
 pass:{ms:4*hour,need:150,base:{gold:10,wood:20},gold:.45,wood:1,materials:{hide:20,bone:20,ore:40}},
 ruins:{ms:8*hour,need:400,base:{gold:20,wood:40},gold:.8,wood:1.5,materials:{fang:25,ore:25,essence:200}}
});
const whole=n=>Number.isSafeInteger(n)&&n>=0;
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const each=fn=>Object.fromEntries(UNITS.map(id=>[id,fn(id)]));
const isSquad=u=>plain(u)&&Object.keys(u).length===UNITS.length&&UNITS.every(id=>whole(u[id]));
export const total=u=>UNITS.reduce((n,id)=>n+u[id],0);
const join=(a,b)=>each(id=>a[id]+b[id]);
export const emptyArmy=()=>({units:each(()=>0),train:null,raid:null,hurt:[],leaders:{}});
export function cleanArmy(a){
 if(a===undefined)return emptyArmy();
 const leaders=cleanLeaders(a?.leaders);
 const span=x=>whole(x.start)&&whole(x.end)&&x.end>=x.start;
 if(!plain(a)||!isSquad(a.units)||!Array.isArray(a.hurt)||a.hurt.length>20||!a.hurt.every(h=>plain(h)&&isSquad(h.units)&&whole(h.until))||
  a.train!==null&&(!plain(a.train)||!UNITS.includes(a.train.unit)||!whole(a.train.n)||!span(a.train))||
  a.raid!==null&&(!plain(a.raid)||!Object.hasOwn(RAIDS,a.raid.id)||!isSquad(a.raid.units)||!span(a.raid)||!whole(a.raid.chance)||a.raid.chance>95||
   !plain(a.raid.loot)||!whole(a.raid.loot.gold)||!whole(a.raid.loot.wood)||!plain(a.raid.loot.materials)||!Object.values(a.raid.loot.materials).every(whole)||a.raid.lead!==undefined&&!Object.hasOwn(leaders,a.raid.lead)))throw Error("invalid_lair_state");
 return {...a,leaders};
}
export function settleArmy(a,now){
 let units=a.units,train=a.train;
 if(train&&train.end<=now){units={...units,[train.unit]:units[train.unit]+train.n};train=null;}
 for(const h of a.hurt)if(h.until<=now)units=join(units,h.units);
 return {...a,units,train,hurt:a.hurt.filter(h=>h.until>now)};
}
// The hero leads the squad: strength, defense and endurance, gear included.
export const heroBonus=s=>({attack:Math.floor((s?.strength??0)/2),defense:s?.defense??0,places:Math.floor((s?.endurance??0)/5)});
export const headcount=a=>total(a.units)+(a.train?.n??0)+(a.raid?total(a.raid.units):0)+a.hurt.reduce((n,h)=>n+total(h.units),0);
export const capacity=(level,bonus)=>level?CAPACITY[level]+bonus.places:0;
export function squadPower(units,bonus){
 const sum=key=>UNITS.reduce((n,id)=>n+units[id]*UNIT[id][key],0);
 return {attack:Math.floor(sum("attack")*(100+bonus.attack)/100),defense:Math.floor(sum("defense")*(100+bonus.defense)/100),carry:sum("carry")};
}
// The weaker side counts twice, so a mixed squad beats a one-sided one.
export function raidOffer(id,units,bonus,lead=leadership()){
 const r=RAIDS[id],p=squadPower(units,{attack:bonus.attack+lead.attack,defense:bonus.defense+lead.defense}),a=Math.min(1.5,p.attack/r.need),d=Math.min(1.5,p.defense/r.need);
 const chance=Math.max(5,Math.min(95,Math.round((Math.min(a,d)*2+Math.max(a,d))/3*80)));
 const materials=Object.fromEntries(Object.entries(r.materials).map(([k,n])=>[k,Math.floor(p.carry/n)]).filter(([,n])=>n));
 return {ms:Math.round(r.ms*(100-lead.faster)/100),chance,loot:{gold:r.base.gold+Math.floor(p.carry*r.gold),wood:r.base.wood+Math.floor(p.carry*r.wood),materials}};
}
// Nobody dies: a defeat wounds two in five and leaves a quarter of the loot.
export function finishRaid(raid,roll,fewerHurt=0){
 const won=roll*100<raid.chance,count=total(raid.units);
 let left=Math.max(won?0:1,Math.floor(count*(won?.05:.4)*(100-fewerHurt)/100));
 const wounded=each(id=>Math.floor(left*raid.units[id]/count));
 left-=total(wounded);
 for(const id of UNITS){const n=Math.min(left,raid.units[id]-wounded[id]);wounded[id]+=n;left-=n;}
 const part=n=>won?n:Math.floor(n/4);
 return {won,wounded,healthy:each(id=>raid.units[id]-wounded[id]),
  loot:{gold:part(raid.loot.gold),wood:part(raid.loot.wood),materials:Object.fromEntries(Object.entries(raid.loot.materials).map(([k,n])=>[k,part(n)]).filter(([,n])=>n))}};
}
export function armyView(a,level,stats,wins){
 const bonus=heroBonus(stats),hurt=a.hurt.reduce((u,h)=>join(u,h.units),each(()=>0));
 return {capacity:capacity(level,bonus),used:headcount(a),bonus,power:squadPower(a.units,bonus),
  units:UNITS.map(id=>({id,ready:a.units[id],hurt:hurt[id],attack:UNIT[id].attack,defense:UNIT[id].defense,carry:UNIT[id].carry,
   gold:UNIT[id].gold,wood:UNIT[id].wood,materials:{...UNIT[id].materials},ms:UNIT[id].ms,opens:UNIT[id].opens})),
  train:a.train?{unit:a.train.unit,n:a.train.n,start:a.train.start,end:a.train.end}:null,
  healAt:a.hurt.length?Math.min(...a.hurt.map(h=>h.until)):0,
  raid:a.raid?{id:a.raid.id,n:total(a.raid.units),chance:a.raid.chance,start:a.raid.start,end:a.raid.end,...(a.raid.lead?{lead:a.raid.lead}:{})}:null,
  minSquad:MIN_SQUAD,raids:Object.keys(RAIDS).map(id=>({id,...raidOffer(id,a.units,bonus),
   led:Object.fromEntries(Object.keys(a.leaders).map(k=>{const o=raidOffer(id,a.units,bonus,leadership(k,a.leaders[k]));return [k,{ms:o.ms,chance:o.chance}];}))})),
  leaders:leadersView(a.leaders,level,wins)};
}
