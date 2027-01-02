import {PRICES,MOVE_CALM,GOODS,SPEED,restorePrices} from "../prices.mjs";
import {cleanMap} from "./map.mjs";
import {cleanDust,cleanHaste,dustView,hasteView} from "./dust.mjs";
import {cleanGifts,giftsView} from "./gifts.mjs";
import {SECOND_DEN} from "../../../release/clan-empire-preview/dust-world.mjs";
import {TRAPS_PER,WALL_GUARD} from "../../../release/clan-empire-preview/wall-world.mjs";
import {MARKET} from "../../../release/clan-empire-preview/market-world.mjs";
import {GIVE,clanPerks} from "../../../release/clan-empire-preview/clan-world.mjs";
import {cleanPaths,leading,pathsView,quicker} from "./paths.mjs";
import {leftToday,BOSS,STRIKE,bossRound} from "../../../release/clan-empire-preview/map-world.mjs";
import {cleanArmy,settleArmy,armyView,CAPACITY} from "./army.mjs";
// Pure rules of the personal lair. Time always comes from the server; nothing
// here runs in the background: wood and buildings catch up when they are read.
export const BUILDINGS=Object.freeze(["den","sawmill","store"]);
// Barracks start unbuilt, so lairs saved before them simply read as level zero.
export const ALL_BUILDINGS=Object.freeze([...BUILDINGS,"barracks","wall","market"]);
// Buildings that start from nothing: index 0 of their price is the first level.
export const LATER=Object.freeze(["barracks","wall","market"]);
// The den is the long road to the fortress; everything else stops at five.
export const MAX_LEVEL=5,DEN_LEVEL=10,HOUR=3600000,REST_COOLDOWN=6*HOUR,START_WOOD=50,DAY=24*HOUR;
// One crystal finishes this much of a construction; a started part costs a whole one.
export const CRYSTAL_MS=HOUR/2;
export const speedCost=(build,now)=>Math.max(1,Math.ceil((build.end-now)/CRYSTAL_MS));
export const WOOD_RATE=Object.freeze([6,12,20,30,45]);
export const WOOD_CAP=Object.freeze([100,250,600,1200,2500]);
// A young lair rests twice as often until it may be raided.
export const YOUNG_REST=3*HOUR,restPause=s=>s.levels.den<STRIKE.den?YOUNG_REST:REST_COOLDOWN;
// Whoever first reaches the level of raids has time to build a defence. The shield
// is written with the order, because others see only what is saved; a lair under
// that level cannot be raided anyway.
export const firstShield=s=>{const end=s.denUpgrades?.[STRIKE.den]??[s.build,s.second].find(b=>b?.id==="den"&&b.to===STRIKE.den)?.end;return end===undefined?0:end+STRIKE.first;};
// Rest also returns this much energy, the same at every level of the den.
export const REST_ENERGY=20;
export const REST_PERCENT=Object.freeze([25,30,35,40,50,52,54,56,58,60]);
const minute=60000;
// Index 0 is the price of level two. The den gates both other buildings and
// needs an experienced hunter. The first hours go quickly, the fortress takes months; the storehouse must be able to hold each price.
export const COSTS=Object.freeze({
 den:[
  {gold:100,wood:30,materials:{hide:3},ms:5*minute,hero:2},
  {gold:350,wood:120,materials:{hide:10,bone:5},ms:30*minute,hero:6},
  {gold:1500,wood:400,materials:{fang:15,ore:10},ms:8*HOUR,hero:15},
  {gold:5000,wood:1000,materials:{ore:40,essence:5},ms:DAY,hero:25},
  {gold:10000,wood:1300,materials:{ore:60,essence:10},ms:3*DAY,hero:35},
  {gold:18000,wood:1600,materials:{fang:60,essence:20},ms:7*DAY,hero:45},
  {gold:30000,wood:1900,materials:{ore:100,essence:30},ms:14*DAY,hero:55},
  {gold:50000,wood:2200,materials:{fang:100,essence:45},ms:21*DAY,hero:65},
  {gold:80000,wood:2500,materials:{ore:150,essence:70},ms:30*DAY,hero:80}],
 sawmill:[
  {gold:80,wood:30,materials:{bone:3},ms:5*minute},
  {gold:300,wood:100,materials:{bone:10},ms:30*minute},
  {gold:900,wood:300,materials:{ore:8},ms:6*HOUR},
  {gold:3000,wood:700,materials:{ore:20},ms:2*DAY}],
 store:[
  {gold:80,wood:30,materials:{hide:3},ms:5*minute},
  {gold:300,wood:100,materials:{hide:10},ms:30*minute},
  {gold:900,wood:300,materials:{fang:8},ms:6*HOUR},
  {gold:3000,wood:700,materials:{fang:20},ms:2*DAY}],
 // Index 0 founds the barracks; "den" is the den level each step needs.
 barracks:[
  {gold:200,wood:30,materials:{bone:5},ms:15*minute,den:2},
  {gold:400,wood:150,materials:{hide:10},ms:45*minute,den:2},
  {gold:1000,wood:300,materials:{ore:10},ms:4*HOUR,den:3},
  {gold:2500,wood:600,materials:{fang:20},ms:DAY,den:4},
  {gold:6000,wood:1200,materials:{ore:40},ms:3*DAY,den:5}],
 // Raids begin with a den of level three, and so does the palisade.
 wall:[
  {gold:300,wood:120,materials:{bone:10},ms:30*minute,den:3},
  {gold:900,wood:350,materials:{hide:20},ms:3*HOUR,den:3},
  {gold:2200,wood:800,materials:{ore:20},ms:12*HOUR,den:4},
  {gold:5000,wood:1300,materials:{fang:35},ms:2*DAY,den:5},
  {gold:10000,wood:2000,materials:{ore:70},ms:4*DAY,den:6}],
 // The outer market: trade between players.
 market:[
  {gold:300,wood:120,materials:{hide:10},ms:30*minute,den:3},
  {gold:900,wood:350,materials:{bone:20},ms:3*HOUR,den:3},
  {gold:2200,wood:800,materials:{fang:15},ms:12*HOUR,den:4},
  {gold:5000,wood:1300,materials:{ore:35},ms:2*DAY,den:5},
  {gold:10000,wood:2000,materials:{fang:60},ms:4*DAY,den:6}]
});
const whole=n=>Number.isSafeInteger(n)&&n>=0;
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
export function newLair(now){
 return {v:1,levels:{den:1,sawmill:1,store:1},wood:START_WOOD,at:now,build:null,restAt:0};
}
export const BELLS=Object.freeze(["ru","uk","en","fr","zh","ar"]);
// null means "not founded yet". Damaged state is refused, never replaced.
export const locksOf=s=>typeof s?.locks==="string"?s.locks.match(/.{8}/g)??[]:[];
export const MAX_LOCKS=29;
export function setLock(s,key,on){
 const {locks:_,...rest}=s,list=locksOf(s).filter(k=>k!==key);
 if(on)list.push(key);
 return list.length>MAX_LOCKS?null:list.length?{...rest,locks:list.join("")}:rest;
}
export function cleanLair(raw){
 if(raw===null||raw===undefined||plain(raw)&&!Object.keys(raw).length)return null;
 const barracks=raw.levels?.barracks??0,wall=raw.levels?.wall??0,market=raw.levels?.market??0,level=(n,id)=>Number.isInteger(n)&&n>=1&&n<=(id==="den"?DEN_LEVEL:MAX_LEVEL);
 if(!plain(raw)||raw.v!==1||!plain(raw.levels)||!BUILDINGS.every(id=>level(raw.levels[id],id))||![barracks,wall,market].every(n=>n===0||level(n))||!whole(raw.traps??0)||(raw.traps??0)>TRAPS_PER*MAX_LEVEL||![raw.wood,raw.at,raw.restAt].every(whole)||
    [raw.build,raw.second??null].some(b=>b!==null&&(!plain(b)||!ALL_BUILDINGS.includes(b.id)||b.to!==(raw.levels[b.id]??0)+1||!level(b.to,b.id)||!whole(b.start)||!whole(b.end)||b.end<b.start))||
    raw.second&&(!raw.build||raw.build.id===raw.second.id))throw Error("invalid_lair_state");
 // How many times energy was bought, and on which day.
 if(raw.vigor!==undefined&&(!plain(raw.vigor)||![raw.vigor.d,raw.vigor.n].every(whole)))throw Error("invalid_lair_state");
 if(raw.clanLevel!==undefined&&!whole(raw.clanLevel)||raw.gave!==undefined&&(!plain(raw.gave)||![raw.gave.d,raw.gave.n].every(whole))||raw.clanMove!==undefined&&raw.clanMove!==true||raw.marketDue!==undefined&&!whole(raw.marketDue))throw Error("invalid_lair_state");
 // Things under lock: eight signs of each number, one after another.
 if(raw.locks!==undefined&&(typeof raw.locks!=="string"||!/^([0-9a-f]{8}){1,29}$/.test(raw.locks)))throw Error("invalid_lair_state");
 // Messages of the bot about raids: the language and the private chat of the owner.
 if(raw.bell!==undefined&&(!plain(raw.bell)||!BELLS.includes(raw.bell.l)||!/^[1-9][0-9]{0,15}$/.test(raw.bell.to??"")))throw Error("invalid_lair_state");
 cleanPaths(raw.paths);const dust=cleanDust(raw.dust);cleanHaste(raw.haste);cleanGifts(raw.gifts);
 return {...raw,...(dust?{dust}:{}),levels:{...raw.levels,barracks,wall,market},army:cleanArmy(raw.army),map:cleanMap(raw.map)};
}
// The level of the clan is read from the database with the lair; without a clan it is zero.
export const buildMs=(s,ms)=>Math.round(quicker(s,"builder",ms)*(100-clanPerks(s.clanLevel).build)/100);
const givenToday=(s,now)=>s.gave?.d===Math.floor(now/DAY)?s.gave.n:0;
// The clan gives one more free move to a wolf whose own is spent: once in a lifetime, whatever the clan.
export const canTakeMove=s=>s.clanLevel>0&&s.map?.moved===true&&s.clanMove!==true;
// A gift to the treasury: counted for the day, and the one that reaches the sum brings the thanks.
export function giveAway(s,n,now){
 const had=givenToday(s,now),sum=Math.min(Number.MAX_SAFE_INTEGER,had+n);
 return {state:{...s,gave:{d:Math.floor(now/DAY),n:sum}},thanks:had<GIVE.sum&&sum>=GIVE.sum};
}
function gather(s,until){
 const cap=WOOD_CAP[s.levels.store-1],span=Math.round(HOUR*100/(WOOD_RATE[s.levels.sawmill-1]*(100+clanPerks(s.clanLevel).wood)));
 if(until<=s.at)return s;
 const wood=s.wood+Math.floor((until-s.at)/span);
 // A full storehouse stops the saws; the unfinished log is kept otherwise.
 return wood>=cap?{...s,wood:Math.max(s.wood,cap),at:until}:{...s,wood,at:s.at+(wood-s.wood)*span};
}
// The rows other players read know one construction, so the den always takes the first place.
export function startBuild(s,b){return !s.build?{...s,build:b}:b.id==="den"?{...s,build:b,second:s.build}:{...s,second:b};}
export function settleLair(state,now){
 let s=state;
 // Two constructions finish in their own order; the one that is left moves to the first place.
 for(;;){
  const first=s.second&&s.second.end<(s.build?.end??0)?s.second:s.build;
  if(!first||first.end>now)break;
  const {id,to,end}=first;
  s=gather(s,end);
  if(id==="den")s={...s,denUpgrades:{...s.denUpgrades,[to]:end}};
  s={...s,levels:{...s.levels,[id]:to},build:first===s.build?s.second??null:s.build,second:null,at:Math.max(s.at,Math.min(end,now))};
 }
 s=gather(s,now);
 return s.army?{...s,army:settleArmy(s.army,now)}:s;
}
export const nextCost=(s,id)=>COSTS[id][s.levels[id]-(LATER.includes(id)?0:1)]??null;
export function buildBlock(s,id,heroLevel){
 const cost=nextCost(s,id);
 if(!cost)return "max";
 if(s.build&&(s.second||s.levels.den<SECOND_DEN||s.build.id===id))return "busy";
 if(cost.hero&&heroLevel<cost.hero)return "hero";
 if(cost.den?s.levels.den<cost.den:id!=="den"&&s.levels[id]>=s.levels.den)return "den";
 return null;
}
export function lairView(raw,now,heroLevel,stats,wins,{map=false,threats,guards,defense,bosses=false,clans=false}={}){
 const saved=cleanLair(raw);
 if(!saved)return {founded:false,...(clans?{clans:true}:{})};
 const s=settleLair(saved,now);
 const building=id=>{
  const c=nextCost(s,id);
  const effect=l=>id==="den"?REST_PERCENT[l-1]:id==="sawmill"?WOOD_RATE[l-1]:id==="store"?WOOD_CAP[l-1]:id==="wall"?WALL_GUARD*l:id==="market"?MARKET.lots[l-1]??0:CAPACITY[l];
  return {id,level:s.levels[id],effect:effect(s.levels[id]),block:buildBlock(s,id,heroLevel),
   next:c?{to:s.levels[id]+1,gold:c.gold,wood:c.wood,materials:{...c.materials},ms:buildMs(s,c.ms),hero:c.hero??0,effect:effect(s.levels[id]+1),...(c.den?{den:c.den}:{})}:null};
 };
 return {founded:true,locks:locksOf(s),bell:s.bell?.l??"",...(clans?{herald:s.herald==="off"||BELLS.includes(s.herald)?s.herald:""}:{}),...(clans?{clans:true}:{}),...(s.palace?{palace:true}:{}),...(clans&&s.clanLevel!==undefined?{perks:{...clanPerks(s.clanLevel),given:Math.min(GIVE.sum,givenToday(s,now)),...(canTakeMove(s)?{move:true}:{})}}:{}),prices:{clan:PRICES.clan,move:PRICES.move,calm:MOVE_CALM,goods:GOODS,speed:SPEED,restore:restorePrices(s.vigor,now)},wood:s.wood,cap:WOOD_CAP[s.levels.store-1],rate:WOOD_RATE[s.levels.sawmill-1],
  rest:{percent:REST_PERCENT[s.levels.den-1],energy:REST_ENERGY,readyAt:s.restAt},
  build:s.build?{id:s.build.id,to:s.build.to,start:s.build.start,end:s.build.end,crystalMs:CRYSTAL_MS}:null,
  ...(s.second?{second:{id:s.second.id,to:s.second.to,start:s.second.start,end:s.second.end,crystalMs:CRYSTAL_MS}}:{}),dust:dustView(s,now),haste:hasteView(s,now),gifts:giftsView(s,now),
  // Absent until the shared map exists in the database.
  ...(map?{map:s.map?{home:s.map.home,moved:s.map.moved,...(s.map.calm>now?{calm:s.map.calm}:{}),left:leftToday(s.map.day,now),
   // Raids stay hidden until the database can count them.
   ...(bosses?{boss:s.map.boss?{n:s.map.boss.n,tries:s.map.boss.hits.length,
    // Only a round that is over by the clock; an early victory shows on the map.
    reward:[s.map.boss,s.map.boss.prev].some(r=>r&&!r.paid&&r.n>=bossRound(now).n-1&&now>=BOSS.epoch+r.n*BOSS.period+BOSS.awake)}:{n:0,tries:0,reward:false}}:{}),
   ...(threats?{strikes:true,threats,shield:s.map.shield??0,...(s.map.fire>now?{fire:s.map.fire}:{}),log:(s.map.log??[]).slice(0,5),spy:s.map.spy??null,...(s.map.scout?{scout:s.map.scout}:{}),...(guards?{guards:guards(s)}:{}),...(defense?{defense:defense(s)}:{})}:{})}:{home:null}}:{}),
  // Kept apart from "buildings": pages opened before the barracks expect three.
  buildings:BUILDINGS.map(building),wall:{...building("wall"),traps:s.traps??0,room:TRAPS_PER*s.levels.wall},
  // Counted by the database together with the lair, so an older one shows no market.
  ...(s.marketDue!==undefined?{market:{...building("market"),due:s.marketDue}}:{}),army:{barracks:building("barracks"),...armyView(s.army,s.levels.barracks,b=>leading(s,b),ms=>quicker(s,"teacher",ms),stats,wins)},paths:pathsView(s,heroLevel)};
}
