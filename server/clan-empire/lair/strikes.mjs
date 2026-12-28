import {UNITS,addHurt,isStrike,joinUnits,squadPower,total,wound} from "./army.mjs";
import {leadership} from "./leaders.mjs";
import {quicker,talent} from "./paths.mjs";
import {WOOD_CAP,settleLair} from "./rules.mjs";
import {WALL_GUARD,caught,uncaught} from "../../../release/clan-empire-preview/wall-world.mjs";
import {STRIKE,homeDefense,strikeChance,exposedWood,strikeLoad} from "../../../release/clan-empire-preview/map-world.mjs";
// A raid belongs to the row of the attacker until somebody counts it. The
// neighbour counts it with their next action, or the attacker when the squad
// is home. Everything that decides it is fixed at departure or read from the
// neighbour's lair as it stood on arrival, and "struck" makes it happen once.
export const LAIR_STRIKES_SQL="select clan_empire.read_lair_strikes_v1($1::text,$2::text) as strikes";
export function strikeRows(raw){
 if(!Array.isArray(raw))throw Error("invalid_database_response");
 return raw.filter(r=>isStrike(r?.strike)).map(r=>({name:String(r.name),strike:r.strike})).sort((a,b)=>a.strike.there-b.strike.there);
}
export const defenders=s=>Math.floor(homeDefense(s.levels.den,squadPower(s.army.units,{attack:0,defense:0}).defense)*(100+talent(s,"ward")+WALL_GUARD*(s.levels.wall??0))/100);
export const woodAtRisk=s=>exposedWood(s.wood,WOOD_CAP[s.levels.store-1]);
const remember=(log,entry)=>[entry,...(log??[])].sort((a,b)=>b.at-a.at).slice(0,8);
export function applyStrikes(saved,rows,now){
 let s=saved;
 for(const {name,strike:k} of rows){
  if(!s?.map||k.there>now||k.there<=(s.map.struck??0))continue;
  s=settleLair(s,k.there);
  // The traps snap before the battle, and whoever is caught neither fights nor carries.
  const squad=total(k.units),traps=caught(squad,s.traps??0),left=n=>uncaught(n,squad,traps);
  const won=k.roll<100*strikeChance(left(k.attack),defenders(s)),count=total(s.army.units);
  const wood=won?Math.min(woodAtRisk(s),strikeLoad(left(k.carry))):0,{wounded,healthy}=wound(s.army.units,Math.floor(count*(won?.3:.1))),hurt=total(wounded);
  s={...s,wood:s.wood-wood,...(traps?{traps:s.traps-traps}:{}),map:{...s.map,struck:k.there,shield:k.there+STRIKE.shield,log:remember(s.map.log,{at:k.there,name,in:true,won,wood,hurt,...(traps?{traps}:{})})},
   army:{...s.army,units:healthy,hurt:hurt?addHurt(s.army.hurt,{units:wounded,from:k.there,until:k.there+quicker(s,"herbs",leadership().heal)}):s.army.hurt}};
 }
 return s;
}
// What the attacker brings home, from the counted lair of the neighbour.
// A neighbour who has vanished, or eight battles ago, simply lets them go.
export function strikeOutcome(k,rival){
 const entry=rival?.map?.log?.find(e=>e.in&&e.at===k.there);
 if(!entry)return {won:false,loot:{gold:0,wood:0,materials:{}},...wound(k.units,0)};
 const traps=entry.traps??0,n=traps+Math.max(entry.won?0:1,Math.floor((total(k.units)-traps)*(entry.won?.15:.4)));
 return {won:entry.won,loot:{gold:entry.won?k.gold:0,wood:entry.wood,materials:{}},...(traps?{traps}:{}),...wound(k.units,n)};
}
export function returnStrike(s,k,out,now){
 const hurt=total(out.wounded);
 return {...s,wood:s.wood+out.loot.wood,map:{...s.map,log:remember(s.map.log,{at:k.there,name:k.name,in:false,won:out.won,wood:out.loot.wood,hurt,...(out.traps?{traps:out.traps}:{})})},
  army:{...s.army,strike:null,units:joinUnits(s.army.units,out.healthy),hurt:hurt?addHurt(s.army.hurt,{units:out.wounded,from:now,until:now+quicker(s,"herbs",leadership().heal)}):s.army.hurt}};
}
export const threatsOf=(rows,now)=>rows.filter(r=>r.strike.there>now).map(r=>({name:r.name,there:r.strike.there}));
export const unitList=u=>UNITS.map(id=>u[id]);
