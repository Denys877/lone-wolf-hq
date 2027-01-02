import {addHurt,bury,countOf,counterIn,isGuard,isStrike,joinUnits,squadPower,total,unitList,wound} from "./army.mjs";
import {leadership} from "./leaders.mjs";
import {quicker,talent} from "./paths.mjs";
import {WOOD_CAP,cleanLair,settleLair} from "./rules.mjs";
import {WALL_GUARD,caught,uncaught} from "../../../release/clan-empire-preview/wall-world.mjs";
import {COUNTER,counterAt,shareOf,fallen,strikeHurt,STRIKE,helpedDefense,homeDefense,stronger,exposedWood,strikeLoad} from "../../../release/clan-empire-preview/map-world.mjs";
// A raid belongs to the row of the attacker until somebody counts it. The
// neighbour counts it with their next action, or the attacker when the squad
// is home. Everything that decides it is fixed at departure or read from the
// neighbour's lair as it stood on arrival, and "struck" makes it happen once.
export const LAIR_STRIKES_SQL="select clan_empire.read_lair_strikes_v1($1::text,$2::text) as strikes";
export function strikeRows(raw){
 if(!Array.isArray(raw))throw Error("invalid_database_response");
 // The same answer names the squads of clanmates; every raid carries them along.
 const guards=guardRows(raw);
 return raw.filter(r=>isStrike(r?.strike)).map(r=>({name:String(r.name),strike:r.strike,guards})).sort((a,b)=>a.strike.there-b.strike.there);
}
export const guardRows=raw=>(Array.isArray(raw)?raw:[]).filter(r=>isGuard(r?.guard)).map(r=>({...r.guard,name:String(r.name)})).sort((a,b)=>a.there-b.there||(a.id<b.id?-1:1));
// Who stands in the lair at this moment and is still fit to fight. The host
// keeps count of the wounded, map.helped {squad:wounded}, until the squad is home.
export const wounds=(s,id)=>s.map?.helped?.[id]??0;
export const guardsAt=(s,guards,at)=>guards.filter(g=>g.there<=at&&(g.gone===undefined||at<g.gone)).map(g=>{const all=total(g.units),fit=Math.max(0,all-wounds(s,g.id));return {...g,fit,force:Math.floor(g.defense*fit/all),more:Math.floor(counterIn(g.units,"defense",g.defense)*fit/all)};}).filter(g=>g.fit);
export const guarded=(s,guards)=>helpedDefense(defenders(s),guards.reduce((n,g)=>n+g.force,0));
export const defenders=(s,counter=false)=>{
 const sum=squadPower(s.army.units,{attack:0,defense:0}).defense;
 return Math.floor(homeDefense(s.levels.den,sum+(counter?counterIn(s.army.units,"defense",sum):0))*(100+talent(s,"ward")+WALL_GUARD*(s.levels.wall??0))/100);
};
// What the raiders in this lair, its own and those of clanmates, would add against nothing but fangs.
const guardedMore=(s,guards)=>helpedDefense(defenders(s,true),guards.reduce((n,g)=>n+g.force+g.more,0))-guarded(s,guards);
const fangsIn=(s,guards)=>shareOf(countOf(s.army.units,COUNTER.foe)+guards.reduce((n,g)=>n+countOf(g.units,COUNTER.foe)*g.fit/total(g.units),0),total(s.army.units)+guards.reduce((n,g)=>n+g.fit,0));
// What a look at a lair tells: enough to count the battle before it begins.
export function spyView(s,guards){
 const more=guardedMore(s,guards),fangs=fangsIn(s,guards);
 return {units:unitList(s.army.units),defense:guarded(s,guards),...(fangs?{fangs}:{}),...(more?{more}:{})};
}
const reserve=s=>Math.floor(WOOD_CAP[s.levels.store-1]/4);
const share=(stock,safe)=>Math.floor(Math.max(0,stock-safe)*3/10);
export const woodAtRisk=s=>share(s.wood,reserve(s));
const remember=(log,entry)=>[entry,...(log??[])].sort((a,b)=>b.at-a.at).slice(0,8);
// The row of a player holds 4096 bytes in the database (render-alpha-lair.sql). When it is nearly full the oldest battles leave the log;
// what is owed to a squad on its way home waits in pendingRaids, and the page shows the last five anyway.
export const ROW=3900,rowSize=s=>Buffer.byteLength(JSON.stringify(s).replace(/[,:]/g,"$& "));
export function slim(s){
 let next=s;while(next?.map?.log?.length>1&&rowSize(next)>ROW)next={...next,map:{...next.map,log:next.map.log.slice(0,-1)}};
 return next;
}
// Both the read-only preview and the transaction use this same combat loop.
// Only a winning new raid asks the caller for a share of the locked wallet.
function* battles(saved,rows,now){
 let s=saved;
 for(const {name,strike:k,guards=[]} of rows){
  if(!s?.map||k.there>now||k.there<=(s.map.struck??0))continue;
  s=settleLair(s,k.there);
  // The traps snap before the battle, and whoever is caught neither fights nor carries.
  const squad=total(k.units),traps=caught(squad,s.traps??0),left=n=>uncaught(n,squad,traps);
  // Raiders on either side shoot better at fangs, by the share of fangs among those they meet.
  const helpers=guardsAt(s,guards,k.there),edge=counterAt(counterIn(k.units,"attack",k.attack),fangsIn(s,helpers)),held=counterAt(guardedMore(s,helpers),shareOf(countOf(k.units,COUNTER.foe),squad));
  const attack=left(k.attack+edge),defense=guarded(s,helpers)+held,won=stronger(attack,defense),count=total(s.army.units);
  const load=strikeLoad(left(k.carry));
  const available=k.plunder?woodAtRisk(s):exposedWood(s.wood,WOOD_CAP[s.levels.store-1]);
  // Split a tight load equally. Spare capacity goes to the other resource.
  const limit=load-Math.min(available,Math.floor(load/2));
  const gold=k.plunder&&won?yield {k,safe:reserve(s),limit}:0;
  if(!Number.isSafeInteger(gold)||gold<0||gold>limit)throw Error("invalid_raid_debit");
  const wood=won?Math.min(available,load-gold):0;
  const {wounded,healthy}=wound(s.army.units,Math.floor(count*(won?.3:.1))),hurt=total(wounded);
  const helped={...s.map.helped};for(const g of helpers)helped[g.id]=wounds(s,g.id)+Math.floor(g.fit*(won?.3:.1));
  // The battle is over, so its numbers are no secret for the one who was attacked.
  const receipt={at:k.there,name,in:true,won,wood,foes:squad,attack,defense,...(edge?{edge:attack-left(k.attack)}:{}),...(held?{held}:{}),...(k.plunder?{gold}:{}),hurt,...(traps?{traps}:{}),...(helpers.length?{help:helpers.reduce((n,g)=>n+g.fit,0)}:{})};
  // Keep the result until the squad returns, even if the eight-line log rolls over.
  const pending=k.plunder?{pendingRaids:{...s.map.pendingRaids,[k.there]:receipt}}:{};
  s={...s,wood:s.wood-wood,...(traps?{traps:s.traps-traps}:{}),map:{...s.map,...(helpers.length?{helped}:{}),struck:k.there,shield:k.there+STRIKE.shield,...(won?{fire:k.there+STRIKE.fire}:{}),...pending,log:remember(s.map.log,receipt)},
   army:{...s.army,units:healthy,hurt:hurt?addHurt(s.army.hurt,{units:wounded,from:k.there,until:k.there+quicker(s,"herbs",leadership().heal)}):s.army.hurt}};
 }
 return s;
}
export function applyStrikes(saved,rows,now,balance=0){
 const loop=battles(saved,rows,now);
 let step=loop.next();
 while(!step.done){
  const {safe,limit}=step.value;
  const gold=Math.min(share(balance,safe),limit);
  balance-=gold;
  step=loop.next(gold);
 }
 return step.value;
}
// Until when a lair burns that has been raided but not counted yet. For the map only: nothing is saved.
export function burnsUntil(raid,now){
 try{return applyStrikes(cleanLair(raid.state),strikeRows(raid.strikes),now)?.map?.fire??0;}
 catch{console.error("MAP_RAID_INVALID");return 0;}
}
export async function settleStrikes(tx,saved,rows,now){
 const loop=battles(saved,rows,now);
 let step=loop.next();
 while(!step.done){
  const {k,safe,limit}=step.value;
  step=loop.next(await tx.raidDebit(k.v,k.there,safe,limit));
 }
 return step.value;
}
// What the attacker brings home, from the counted lair of the neighbour.
// A neighbour who has vanished, or eight battles ago, simply lets them go.
export function strikeOutcome(k,rival){
 const entry=k.plunder?rival?.map?.pendingRaids?.[k.there]:rival?.map?.log?.find(e=>e.in&&e.at===k.there);
 if(!entry)return {won:false,loot:{gold:0,wood:0,materials:{}},...wound(k.units,0)};
 const traps=entry.traps??0,n=strikeHurt(total(k.units),entry.won,traps);
 return {won:entry.won,loot:{gold:entry.won?(k.plunder?entry.gold:k.gold):0,wood:entry.wood,materials:{}},...(traps?{traps}:{}),...(entry.won&&entry.edge?{edge:entry.edge}:{}),...bury(wound(k.units,n),k.mortal?fallen(n,entry.won):0)};
}
export function returnStrike(s,k,out,now){
 const hurt=total(out.wounded);
 return {...s,wood:s.wood+out.loot.wood,map:{...s.map,log:remember(s.map.log,{at:k.there,name:k.name,in:false,won:out.won,gold:out.loot.gold,wood:out.loot.wood,hurt,...(out.dead?{dead:out.dead}:{}),...(out.traps?{traps:out.traps}:{}),...(out.edge?{edge:out.edge}:{})})},
  army:{...s.army,strike:null,units:joinUnits(s.army.units,out.healthy),hurt:hurt?addHurt(s.army.hurt,{units:out.wounded,from:now,until:now+quicker(s,"herbs",leadership().heal)}):s.army.hurt}};
}
// The squad is home again: the host forgets it and its owner heals the wounded.
export function dismiss(host,id){const {[id]:_,...helped}=host.map.helped??{};return {...host,map:{...host.map,helped}};}
export const guardsView=(s,guards,now)=>guards.filter(g=>g.gone===undefined||now<g.gone).map(g=>({name:g.name,n:Math.max(0,total(g.units)-wounds(s,g.id)),there:g.there}));
// For the owner of the lair only: its own defense and the whole strength of the help that has already come.
// The battle counts them the same way, see guarded(): never more help than the own defense.
export const defenseView=(s,guards,now)=>({own:defenders(s),help:guardsAt(s,guards,now).reduce((n,g)=>n+g.force,0)});
export const threatsOf=(rows,now)=>rows.filter(r=>r.strike.there>now).map(r=>({name:r.name,there:r.strike.there}));
