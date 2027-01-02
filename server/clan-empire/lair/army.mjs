import {cleanLeaders,leadership,leadersView} from "./leaders.mjs";
import {COUNTER,counterFull,odds,pointOf,isCell} from "../../../release/clan-empire-preview/map-world.mjs";
// Pure rules of the barracks. The squad lives inside the lair state, so no
// migration is needed. Time comes from the server and is settled when read.
// The raiders came later and only the archery range trains them. A squad without them is saved
// as it always was, three numbers long, so every lair from before reads the same.
export const UNITS=Object.freeze(["scout","guard","fang","raider"]),RANGE="raider";
const minute=60000,hour=60*minute,HEAL=leadership().heal;
export const UNIT=Object.freeze({
 scout:{attack:4,defense:4,carry:3,gold:30,wood:5,materials:{meat:1},ms:2*minute,opens:1},
 guard:{attack:4,defense:10,carry:1,gold:45,wood:10,materials:{hide:1},ms:4*minute,opens:1},
 fang:{attack:10,defense:4,carry:1,gold:60,wood:10,materials:{fang:1},ms:5*minute,opens:2},
 // Archers against the fangs (COUNTER in map-world.mjs); against everybody else weaker than they are.
 raider:{attack:8,defense:3,carry:1,gold:50,wood:15,materials:{bone:1},ms:4*minute,opens:COUNTER.opens}
});
// Index 0 is an unbuilt barracks.
export const CAPACITY=Object.freeze([0,14,24,39,64,104]);
export const MIN_SQUAD=3,MAX_ORDER=200;
// A fixed find keeps small squads worthwhile; then gold and wood per carried load; materials: one piece for that many loads.
export const RAIDS=Object.freeze({
 grove:{ms:hour,need:40,base:{gold:5,wood:10},gold:.2,wood:.4,materials:{hide:25,bone:30}},
 pass:{ms:4*hour,need:150,base:{gold:10,wood:20},gold:.45,wood:1,materials:{hide:20,bone:20,ore:40}},
 ruins:{ms:8*hour,need:400,base:{gold:20,wood:40},gold:.8,wood:1.5,materials:{fang:25,ore:25,essence:200}}
});
const whole=n=>Number.isSafeInteger(n)&&n>=0;
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const each=fn=>Object.fromEntries(UNITS.map(id=>[id,fn(id)]).filter(([id,n])=>id!==RANGE||n));
export const countOf=(u,id)=>u[id]??0;
export const isSquad=u=>plain(u)&&Object.keys(u).every(id=>UNITS.includes(id))&&UNITS.every(id=>whole(id===RANGE?countOf(u,id):u[id]));
const isLoot=l=>plain(l)&&whole(l.gold)&&whole(l.wood)&&plain(l.materials)&&Object.values(l.materials).every(whole);
export const total=u=>UNITS.reduce((n,id)=>n+countOf(u,id),0);
const join=(a,b)=>each(id=>countOf(a,id)+countOf(b,id));
// "12.0.3" or "12.0.3.5" of a command; who is left when some of them leave; whether they are there at all.
export const SQUAD="(0|[1-9]\\d{0,2})(\\.(0|[1-9]\\d{0,2})){2,3}";
export const squadFrom=text=>{const n=text.split(".").map(Number);return each(id=>n[UNITS.indexOf(id)]??0);};
export const without=(a,b)=>each(id=>countOf(a,id)-countOf(b,id));
export const holds=(a,b)=>UNITS.every(id=>countOf(b,id)<=countOf(a,id));
export const nobody=()=>each(()=>0);
// Saved lists stay three numbers long as well while there are no raiders.
export const unitList=u=>UNITS.map(id=>countOf(u,id)).slice(0,countOf(u,RANGE)?undefined:-1);
// What the raiders of a squad add against fangs only, see counterFull.
export const counterIn=(units,key,power)=>counterFull(UNITS.map(id=>({id,n:countOf(units,id),[key]:UNIT[id][key]})),key,power);
export const emptyArmy=()=>({units:each(()=>0),train:null,raid:null,march:null,strike:null,boss:null,fort:null,hurt:[],leaders:{}});
// roll and attack are fixed at departure; v is the account of the neighbour.
export const isStrike=k=>plain(k)&&typeof k.v==="string"&&/^[0-9a-f-]{36}$/.test(k.v)&&typeof k.name==="string"&&isCell(k.home)&&isSquad(k.units)&&total(k.units)>0&&
 [k.level,k.start,k.there,k.leave,k.end,k.attack,k.carry,k.roll,k.gold].every(whole)&&k.start<=k.there&&k.there<=k.leave&&k.leave<=k.end&&k.roll<10000;
// The squad at the world boss: damage and wounds are fixed at departure.
const isHunt=k=>plain(k)&&isSquad(k.units)&&total(k.units)>0&&[k.start,k.there,k.leave,k.end,k.dmg,k.hurt].every(whole)&&k.start<=k.there&&k.there<=k.leave&&k.leave<=k.end;
// A squad in the lair of a clanmate: id names the squad, v is the account of the host, defense is
// fixed at departure, gone and end appear when the squad is called back.
export const isGuard=k=>plain(k)&&/^[0-9a-f]{8}$/.test(k.id)&&typeof k.v==="string"&&/^[0-9a-f-]{36}$/.test(k.v)&&typeof k.name==="string"&&isCell(k.home)&&isSquad(k.units)&&total(k.units)>0&&
 [k.start,k.there,k.defense,k.road??0].every(whole)&&k.start<=k.there&&(k.gone===undefined&&k.end===undefined||whole(k.gone)&&whole(k.end)&&k.start<=k.gone&&k.gone<=k.end);
// A part of the squad called home from the palace: the healthy walk in at end, the wounded lie down then.
export const MAX_PARTS=5;
const isPart=k=>plain(k)&&isSquad(k.units)&&isSquad(k.hurt)&&total(k.units)+total(k.hurt)>0&&[k.start,k.end,k.until].every(whole)&&k.start<=k.end&&k.end<=k.until;
const isPost=k=>plain(k)&&[1,2,3,4].includes(k.f)&&isSquad(k.units)&&whole(k.start)&&whole(k.there)&&k.there>=k.start&&[0,1,2].includes(k.w??0);
// The squads sent to the palace: the first in "fort", the others in "more".
export const postsOf=a=>a.fort?[a.fort,...(a.more??[])]:[];
export const withPosts=({more:_,...a},list)=>({...a,fort:list[0]??null,...(list.length>1?{more:list.slice(1)}:{})});
export function cleanArmy(a){
 if(a===undefined)return emptyArmy();
 const leaders=cleanLeaders(a?.leaders);
 const span=x=>whole(x.start)&&whole(x.end)&&x.end>=x.start;
 if(!plain(a)||!isSquad(a.units)||!Array.isArray(a.hurt)||a.hurt.length>20||!a.hurt.every(h=>plain(h)&&isSquad(h.units)&&whole(h.until)&&(h.from===undefined||whole(h.from)))||
  a.march!==undefined&&a.march!==null&&(!plain(a.march)||!pointOf(a.march.p)||!isSquad(a.march.units)||!whole(a.march.there)||!whole(a.march.leave)||!span(a.march)||!whole(a.march.chance)||a.march.chance>100||!isLoot(a.march.loot))||
  a.strike!==undefined&&a.strike!==null&&!isStrike(a.strike)||
  a.guard!==undefined&&a.guard!==null&&!isGuard(a.guard)||
  a.boss!==undefined&&a.boss!==null&&!isHunt(a.boss)||
  a.fort!==undefined&&a.fort!==null&&!isPost(a.fort)||a.more!==undefined&&(!a.fort||!Array.isArray(a.more)||a.more.length>2||!a.more.every(isPost))||
  a.parts!==undefined&&(!Array.isArray(a.parts)||a.parts.length>MAX_PARTS||!a.parts.every(isPart))||
  a.train!==null&&(!plain(a.train)||!UNITS.includes(a.train.unit)||!whole(a.train.n)||!span(a.train))||
  a.raid!==null&&(!plain(a.raid)||!Object.hasOwn(RAIDS,a.raid.id)||!isSquad(a.raid.units)||!span(a.raid)||!whole(a.raid.chance)||a.raid.chance>95||
   !isLoot(a.raid.loot)||a.raid.lead!==undefined&&!Object.hasOwn(leaders,a.raid.lead)))throw Error("invalid_lair_state");
 return {...a,march:a.march??null,strike:a.strike??null,boss:a.boss??null,fort:a.fort?{...a.fort,f:1}:null,guard:a.guard??null,leaders};
}
export function settleArmy({parts=[],...a},now){
 let units=a.units,train=a.train;
 const walking=parts.filter(k=>k.end>now);
 for(const k of parts)if(k.end<=now){units=join(units,k.units);if(total(k.hurt))a={...a,hurt:addHurt(a.hurt,{units:k.hurt,from:k.end,until:k.until})};}
 if(train&&train.end<=now){units={...units,[train.unit]:countOf(units,train.unit)+train.n};train=null;}
 for(const h of a.hurt)if(h.until<=now)units=join(units,h.units);
 return {...a,units,train,hurt:a.hurt.filter(h=>h.until>now),...(walking.length?{parts:walking}:{})};
}
// The hero leads the squad: strength, defense and endurance, gear included.
export const heroBonus=s=>({attack:Math.floor((s?.strength??0)/2),defense:s?.defense??0,places:Math.floor((s?.endurance??0)/5)});
// Many short marches may bring wounded home; old entries join the latest one.
export function addHurt(hurt,entry){
 if(hurt.length<8)return [...hurt,entry];
 const [a,b,...rest]=hurt;return [{units:join(a.units,b.units),from:Math.min(a.from??a.until,b.from??b.until),until:Math.max(a.until,b.until)},...rest,entry];
}
const postView=k=>({f:k.f,...(k.w?{w:k.w}:{}),n:total(k.units),units:unitList(k.units),start:k.start,there:k.there});
export const headcount=a=>total(a.units)+(a.train?.n??0)+(a.raid?total(a.raid.units):0)+(a.march?total(a.march.units):0)+(a.strike?total(a.strike.units):0)+(a.boss?total(a.boss.units):0)+postsOf(a).reduce((n,k)=>n+total(k.units),0)+(a.guard?total(a.guard.units):0)+(a.parts??[]).reduce((n,k)=>n+total(k.units)+total(k.hurt),0)+a.hurt.reduce((n,h)=>n+total(h.units),0);
export const capacity=(level,bonus)=>level?CAPACITY[level]+bonus.places:0;
export function squadPower(units,bonus){
 const sum=key=>UNITS.reduce((n,id)=>n+countOf(units,id)*UNIT[id][key],0);
 return {attack:Math.floor(sum("attack")*(100+bonus.attack)/100),defense:Math.floor(sum("defense")*(100+bonus.defense)/100),carry:Math.floor(sum("carry")*(100+(bonus.carry??0))/100)};
}
export function raidOffer(id,units,bonus,lead=leadership()){
 const r=RAIDS[id],p=squadPower(units,{...bonus,attack:bonus.attack+lead.attack,defense:bonus.defense+lead.defense}),chance=odds(p,r.need);
 const materials=Object.fromEntries(Object.entries(r.materials).map(([k,n])=>[k,Math.floor(p.carry/n)]).filter(([,n])=>n));
 return {ms:Math.round(r.ms*(100-lead.faster)/100),chance,loot:{gold:r.base.gold+Math.floor(p.carry*r.gold),wood:r.base.wood+Math.floor(p.carry*r.wood),materials}};
}
// Spreads n wounded over a squad.
export function wound(units,n){
 const count=total(units);let left=Math.min(n,count);
 const wounded=each(id=>count?Math.floor(left*countOf(units,id)/count):0);
 left-=total(wounded);
 for(const id of UNITS){const k=Math.min(left,countOf(units,id)-countOf(wounded,id));if(k)wounded[id]=countOf(wounded,id)+k;left-=k;}
 return {wounded,healthy:without(units,wounded)};
}
// Some of the wounded of an attack never get up again.
export function bury(out,n){const {wounded,healthy}=wound(out.wounded,n);return {...out,wounded:healthy,...(total(wounded)?{dead:total(wounded)}:{})};}
export const joinUnits=join;
// Nobody dies: a defeat wounds two in five and leaves a quarter of the loot.
export function finishRaid(raid,roll,fewerHurt=0){
 const won=roll*100<raid.chance,count=total(raid.units);
 // Gathering is safe: nobody can be hurt where there is no fight.
 const {wounded,healthy}=wound(raid.units,raid.chance===100?0:Math.max(won?0:1,Math.floor(count*(won?.05:.4)*(100-fewerHurt)/100)));
 const part=n=>won?n:Math.floor(n/4);
 return {won,wounded,healthy,
  loot:{gold:part(raid.loot.gold),wood:part(raid.loot.wood),materials:Object.fromEntries(Object.entries(raid.loot.materials).map(([k,n])=>[k,part(n)]).filter(([,n])=>n))}};
}
export function armyView(a,level,lead,teach,stats,wins){
 const bonus=lead(heroBonus(stats)),hurt=a.hurt.reduce((u,h)=>join(u,h.units),each(()=>0));
 const card=id=>({id,ready:countOf(a.units,id),hurt:countOf(hurt,id),attack:UNIT[id].attack,defense:UNIT[id].defense,carry:UNIT[id].carry,
  gold:UNIT[id].gold,wood:UNIT[id].wood,materials:{...UNIT[id].materials},ms:teach(UNIT[id].ms),opens:UNIT[id].opens});
 return {capacity:capacity(level,bonus),used:headcount(a),bonus,power:squadPower(a.units,bonus),
  units:UNITS.filter(id=>id!==RANGE).map(card),range:card(RANGE),
  train:a.train?{unit:a.train.unit,n:a.train.n,start:a.train.start,end:a.train.end}:null,
  healAt:a.hurt.length?Math.min(...a.hurt.map(h=>h.until)):0,
  // The infirmary: who gets up when. Squads hurt before it opened have no beginning.
  ward:[...a.hurt].sort((x,y)=>x.until-y.until).map(h=>({units:unitList(h.units),from:Math.min(h.until,h.from??h.until-HEAL),until:h.until})),
  raid:a.raid?{id:a.raid.id,n:total(a.raid.units),chance:a.raid.chance,start:a.raid.start,end:a.raid.end,...(a.raid.lead?{lead:a.raid.lead}:{})}:null,
  ...(a.march?{march:{p:a.march.p,n:total(a.march.units),units:unitList(a.march.units),chance:a.march.chance,start:a.march.start,there:a.march.there,leave:a.march.leave,end:a.march.end}}:{}),
  ...(a.strike?{strike:{home:a.strike.home,name:a.strike.name,n:total(a.strike.units),units:unitList(a.strike.units),start:a.strike.start,there:a.strike.there,leave:a.strike.leave,end:a.strike.end}}:{}),
  ...(a.boss?{boss:{n:total(a.boss.units),units:unitList(a.boss.units),dmg:a.boss.dmg,start:a.boss.start,there:a.boss.there,leave:a.boss.leave,end:a.boss.end}}:{}),
  ...(a.fort?{fort:postView(a.fort),...(a.more?.length?{more:a.more.map(postView)}:{})}:{}),
  ...(a.parts?.length?{parts:a.parts.map(k=>({n:total(k.units)+total(k.hurt),start:k.start,end:k.end}))}:{}),
  ...(a.guard?{guard:{home:a.guard.home,name:a.guard.name,n:total(a.guard.units),units:unitList(a.guard.units),start:a.guard.start,there:a.guard.there,...(a.guard.end===undefined?{}:{gone:a.guard.gone,end:a.guard.end})}}:{}),
  minSquad:MIN_SQUAD,raids:Object.keys(RAIDS).map(id=>({id,...raidOffer(id,a.units,bonus),
   led:Object.fromEntries(Object.keys(a.leaders).map(k=>{const o=raidOffer(id,a.units,bonus,leadership(k,a.leaders[k]));return [k,{ms:o.ms,chance:o.chance}];}))})),
  leaders:leadersView(a.leaders,level,wins)};
}
