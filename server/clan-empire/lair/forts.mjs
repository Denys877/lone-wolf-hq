import {createHash} from "node:crypto";
import {MIN_SQUAD,bury,countOf,counterIn,holds,isSquad as isUnits,squadPower,total,without,wound} from "./army.mjs";
import {FORT,FORTS,FORT_PRIZE,FORT_WHY,gatherings,siegeHurt} from "../../../release/clan-empire-preview/fort-world.mjs";
import {COUNTER,counterAt,shareOf,fallen,isCell,stronger} from "../../../release/clan-empire-preview/map-world.mjs";
// The palace is shared by everybody and saved in the first of four rows; the other
// three held strongholds before it and stay empty. Nothing runs
// on a timer: whoever acts next first counts, in the order of arrival, all the
// squads that have reached a stronghold since. There are no dice: armies and their
// strength are known at departure, so every reader counts the same battle.
// {clan, since, paid, truce, tired (fights of the guards), squads, coming, gone, log,
//  won {clan: when it last took the palace}}
// Up to FORT.waves squads of one player stand side by side, told apart by w (none for the first).
// told: until when the clans have heard of the battles; heralds {account: language or "off"} – whom the bot tells.
// A squad: {k account, c clan, n name, h home, u units, a attack, d defense, start, there, b per cent wounded in battles here}
// r and f belong to the time when squads fought one by one with dice; a server of that time still wants to see them.
// gone waits for its owner: {k, n, h, at, road, hurt (per cent), why}
export const FORTS_SQL="select clan_empire.read_forts_v1($1::text,$2::text) as forts";
const HOUR=3600000,LOG=8,NAMED=12;
const whole=n=>Number.isSafeInteger(n)&&n>=0,plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v),text=v=>typeof v==="string";
const units=u=>isUnits(u)&&total(u)>0;
const isSquad=s=>plain(s)&&[s.k,s.c,s.n].every(text)&&isCell(s.h)&&units(s.u)&&[s.a,s.d,s.start,s.there,s.r,s.f,s.road??0,s.b??0].every(whole)&&s.start<=s.there&&s.r>0;
const isGone=g=>plain(g)&&[g.k,g.n].every(text)&&isCell(g.h)&&[g.at,g.road,g.hurt].every(whole)&&g.hurt<=100&&FORT_WHY.includes(g.why);
const fresh=()=>({palace:true,clan:null,since:0,paid:0,truce:0,tired:0,squads:[],coming:[],gone:[],log:[]});
const empty=raw=>plain(raw)&&!Object.keys(raw).length;
function clean(raw){
 if(empty(raw))return fresh();
 if(plain(raw)&&(raw.clan===null||text(raw.clan))&&[raw.since,raw.paid,raw.truce,raw.tired].every(whole)&&[raw.squads,raw.coming,raw.gone,raw.log].every(Array.isArray)&&
  raw.squads.every(isSquad)&&raw.coming.every(isSquad)&&raw.gone.map(g=>g?.why==="limit"?{...g,why:"left"}:g).every(isGone)&&raw.log.every(e=>plain(e)&&whole(e.at)&&text(e.name)&&text(e.clan)&&typeof e.won==="boolean")&&(raw.won===undefined||plain(raw.won)&&Object.values(raw.won).every(whole)))return raw;
 // Squads of a damaged row are not lost: their owners simply call them home.
 console.error("FORT_STATE_INVALID");return fresh();
}
// raw: {clan (of the reader), forts:[{id,state}], clans:[{id,name,crest}], members:[{k,c,n}]}
export function fortWorld(raw){
 if(!plain(raw)||![raw.forts,raw.clans,raw.members].every(Array.isArray))throw Error("invalid_database_response");
 // A state without the mark is a stronghold from before the palace: it is only closed.
 const rows=raw.forts.filter(r=>r.state?.palace===true);
 return {me:raw.me,clan:raw.clan??null,clans:new Map(raw.clans.map(c=>[c.id,{name:String(c.name),crest:c.crest}])),members:new Map(raw.members.map(m=>[m.k,{clan:m.c,name:String(m.n)}])),
  forts:FORTS.map(f=>({id:f.id,...clean(rows.find(r=>r.id===f.id)?.state??{})})),old:raw.forts.map(r=>r.state).filter(s=>!empty(s)&&s?.palace!==true).map(clean)};
}
// The wounded stay with their squad and do not fight. A squad from before counts five per cent for every fight.
const bruises=s=>Math.min(FORT.hurt.most,s.b??s.f*5),able=(s,value)=>Math.floor(value*(100-bruises(s))/100);
export const defenseOf=s=>able(s,s.d);
// What the raiders of a squad would add against nothing but fangs, and the share of fangs among the fit of a side.
const moreOf=(s,key)=>able(s,counterIn(s.u,key,key==="attack"?s.a:s.d)),fit=(s,n)=>n*(100-bruises(s));
const fangsOf=list=>shareOf(sum(list,s=>fit(s,countOf(s.u,COUNTER.foe))),sum(list,s=>fit(s,total(s.u))));
export const guardsOf=f=>f.clan?0:Math.floor(FORT.guards*Math.max(FORT.least,FORT.tired**f.tired));
const harmed=(s,more)=>({...s,b:Math.min(FORT.hurt.most,bruises(s)+more)});
const is=(x,k,w=0)=>x.k===k&&(x.w??0)===w;
const leaves=(s,at,why,hurt=bruises(s))=>({k:s.k,...(s.w?{w:s.w}:{}),n:s.n,h:s.h,at,road:s.road??s.there-s.start,hurt,why});
const sum=(list,f)=>list.reduce((n,x)=>n+f(x),0),first=(a,b)=>a.there-b.there||(a.k===b.k?(a.w??0)-(b.w??0):a.k<b.k?-1:1);
const ownIn=world=>s=>world.members.get(s.k)?.clan===s.c&&world.clans.has(s.c);
// When the squads of each clan strike: Map(squad -> the last arrival of its army). own tells who still belongs to it.
function strikesOf(list,own){
 const out=new Map();
 for(const c of new Set(list.map(s=>s.c)))for(const g of gatherings(list.filter(s=>s.c===c&&own(s)).sort(first)))for(const s of g)out.set(s,{army:g,at:g.at(-1).there});
 return out;
}
// Everything that has happened until now: {world, income: Map(clan -> {gold, wood})}.
export function settleForts(world,now){
 const forts=world.forts.map(f=>({...f,squads:[...f.squads],coming:[...f.coming],gone:[...f.gone],log:[...f.log]})),income=new Map();
 const earn=(f,until)=>{
  const hours=f.clan?Math.floor((until-f.paid)/HOUR):0;
  if(hours<1)return;
  const sum=income.get(f.clan)??{gold:0,wood:0};
  income.set(f.clan,{gold:sum.gold+hours*FORT.gold,wood:sum.wood+hours*FORT.wood});f.paid+=hours*HOUR;
 };
 // The four strongholds of old: paid until now, and every squad is at its own gate unhurt.
 for(const f of world.old??[]){
  const hours=f.clan&&world.clans.has(f.clan)?Math.max(0,Math.floor((now-f.paid)/HOUR)):0,sum=income.get(f.clan)??{gold:0,wood:0};
  if(hours)income.set(f.clan,{gold:sum.gold+hours*20,wood:sum.wood+hours*30});
  forts[0].gone.push(...f.gone.map(g=>g.why==="limit"?{...g,why:"left"}:g),...[...f.squads,...f.coming].map(s=>({k:s.k,n:s.n,h:s.h,at:now,road:0,hurt:0,why:"recall"})));
 }
 const free=f=>{f.clan=null;f.since=f.paid=f.truce=f.tired=0;};
 const own=ownIn(world);
 for(const f of forts){
  // Whoever has left the clan leaves its stronghold too. Nobody wrote down when,
  // so this squad is at its gate at once instead of starting out on every look.
  f.squads=f.squads.filter(s=>own(s)||(f.gone.push({...leaves(s,now,"left"),road:0}),false));
  if(f.clan&&!world.clans.has(f.clan)||f.clan&&!f.squads.length){earn(f,now);free(f);}
  for(let e;e=next(f);){
   f.coming=f.coming.filter(s=>!e.army.includes(s));
   if(e.what==="enter")f.squads.push(...e.army);
   else if(e.what==="battle")battle(f,e.army,e.at);
   else f.gone.push(...e.army.map(s=>leaves(s,e.at,e.what)));
  }
 }
 // What happens here next, until now: own squads walk in, others strike together, turn back before a truce or have left their clan.
 function next(f){
  const plan=strikesOf(f.coming,own),rank=["enter","left","truce","battle"];let best=null;
  for(const s of [...f.coming].sort(first)){
   const e=!own(s)?{what:"left",at:s.there,army:[s]}:f.clan===s.c?{what:"enter",at:s.there,army:[s]}:f.truce>s.there?{what:"truce",at:Math.max(s.there,f.since),army:[s]}:{what:"battle",at:plan.get(s).at,army:plan.get(s).army};
   if(e.at<=now&&(!best||e.at<best.at||e.at===best.at&&rank.indexOf(e.what)<rank.indexOf(best.what)))best=e;
  }
  return best;
 }
 function battle(f,army,at){
  const owner=f.clan,inside=f.squads,edge=counterAt(sum(army,s=>moreOf(s,"attack")),fangsOf(inside)),held=counterAt(sum(inside,s=>moreOf(s,"defense")),fangsOf(army));
  const attack=sum(army,s=>able(s,s.a))+edge,defense=(owner?sum(inside,defenseOf):guardsOf(f))+held,won=stronger(attack,defense);
  const loss=(mine,other,lost)=>lost?FORT.hurt.lost:siegeHurt(mine,other),force=army.map(s=>harmed(s,loss(attack,defense,!won))),stand=inside.map(s=>harmed(s,loss(defense,attack,won)));
  // What the report of this battle says: every squad of both sides, the strongest first, and who was hurt.
  const harm=s=>Math.floor(total(s.u)*bruises(s)/100),top=(list,f)=>list.map((s,i)=>({s,i})).sort((a,b)=>f(b.s)-f(a.s)||a.i-b.i).map(x=>x.i),lead=top(army,s=>s.a),guard=top(inside,defenseOf);
  const hurt=sum(force,harm),dead=won?0:sum(force,s=>fallen(harm(s),false)),names=[...new Set(lead.map(i=>army[i].n))];
  f.log=[{at,name:names[0],...(names.length>1?{with:names.slice(1,NAMED)}:{}),clan:world.clans.get(army[0].c).name,won,c:army[0].c,o:owner,foe:owner?world.clans.get(owner)?.name??null:null,
   n:sum(army,s=>total(s.u)),a:attack,d:defense,...(edge?{edge}:{}),...(held?{held}:{}),left:won?army.length:inside.length,hurt,dead,
   force:lead.slice(0,NAMED).map(i=>({name:army[i].n,n:total(army[i].u),a:able(army[i],army[i].a),hurt:harm(force[i]),...(won?{}:{dead:fallen(harm(force[i]),false)})})),...(army.length>NAMED?{more:army.length-NAMED}:{}),
   duels:owner?guard.slice(0,NAMED).map(i=>({name:inside[i].n,n:total(inside[i].u),d:defenseOf(inside[i]),won,hurt:harm(stand[i])})):[{d:defense,won}],...(inside.length>NAMED?{rest:inside.length-NAMED}:{})},...f.log].slice(0,LOG);
  if(!won){
   f.gone.push(...force.map(s=>leaves(s,at,"lost")));
   if(owner)f.squads=stand;else f.tired++;
   return;
  }
  f.gone.push(...stand.map(s=>leaves(s,at,"driven")));
  earn(f,at);
  Object.assign(f,{clan:army[0].c,since:at,paid:at,truce:at+FORT.truce,tired:0,squads:force,won:{...Object.fromEntries(Object.entries(f.won??{}).filter(([,t])=>t+FORT_PRIZE.wait>at)),[army[0].c]:at}});
 }
 for(const f of forts)earn(f,now);
 return {world:{...world,forts,old:[]},income};
}
// Until when the wolves of this clan may take their prize; 0 when there is none.
export function prizeUntil(world,now){
 const f=world.forts[0],at=world.clan?f.won?.[world.clan]??(f.clan===world.clan?f.since:0):0,end=at+FORT_PRIZE.wait;
 return at&&end>now?end:0;
}
// A squad that has come first waits for its clan; the own clan walks in at once.
const strikeAt=(world,f,s,plan=strikesOf(f.coming,ownIn(world)))=>f.clan===s.c?s.there:plan.get(s)?.at??s.there;
// Where the squad of this player is now.
export function whereIs(world,k,w=0){
 for(const f of world.forts){
  const s=f.squads.find(x=>is(x,k,w))??null,c=f.coming.find(x=>is(x,k,w))??null,g=f.gone.find(x=>is(x,k,w))??null;
  if(s)return {f:f.id,phase:"in",at:s.there};
  if(c)return {f:f.id,phase:"going",at:c.there,till:strikeAt(world,f,c)};
  if(g)return {f:f.id,phase:"back",at:g.at+g.road,why:g.why,hurt:g.hurt};
 }
 return null;
}
// Every squad of this player at the palace or on the way: [{w, f, phase, at, till – when its army strikes, why, hurt}].
export const allOf=(world,k)=>Array.from({length:FORT.waves},(_,w)=>{const p=whereIs(world,k,w);return p&&{w,...p};}).filter(Boolean);
const change=(world,id,fn)=>({...world,forts:world.forts.map(f=>f.id===id?fn(f):f)});
// null: nobody may set out to this stronghold now. used: the numbers of the squads the player has there already.
export function sendTo(world,id,{w=0,used=[],units:u,power,home,now,there}){
 const f=world.forts.find(x=>x.id===id),mine=world.clan,name=world.members.get(world.me)?.name;
 if(!mine||!world.clans.has(mine)||name===undefined||["in","going"].includes(whereIs(world,world.me,w)?.phase)||used.includes(w)||
  f.clan!==mine&&f.truce>there)return null;
 // Whatever waited from an older march has been called home already.
 const clear={...world,forts:world.forts.map(x=>({...x,gone:x.gone.filter(g=>g.k!==world.me||used.includes(g.w??0))}))};
 return change(clear,id,x=>({...x,coming:[...x.coming,{k:world.me,...(w?{w}:{}),c:mine,n:name,h:home,u,a:power.attack,d:power.defense,start:now,there,r:1,f:0,b:0}]}));
}
// Match the locked palace record as well as the local squad. A horn affects one wave only.
export function hurryFort(world,state,target,deadline,now,ms){
 const [key,dir]=target.split("-"),w=Number(key.slice(4)),f=world.forts[0],back=dir==="back";
 const slot=back?"gone":"coming",q=f[slot].find(x=>is(x,world.me,w));
 if(!q||deadline<=now||deadline!==(back?q.at+q.road:q.there))return null;
 const end=Math.max(now,deadline-ms);
 if(!back&&f.clan!==q.c&&f.truce>end)return null;
 const next=back?{...q,road:end-q.at}:{...q,there:end,road:q.road??q.there-q.start};
 const army=state.army,posts=[army.fort,...(army.more??[])].filter(Boolean),post=posts.find(p=>(p.w??0)===w);
 if(!post||!back&&(post.start!==q.start||post.there!==deadline))return null;
 if(!back){
  const update=p=>p===post?{...p,there:end}:p;
  state={...state,army:{...army,fort:update(army.fort),...(army.more?{more:army.more.map(update)}:{})}};
 }
 return {state,end,world:change(world,f.id,x=>({...x,[slot]:x[slot].map(v=>v===q?next:v)}))};
}
// All squads of the player that stand inside go home together.
export function recall(world,now){
 const place=allOf(world,world.me).find(p=>p.phase==="in");
 if(!place)return null;
 return {end:now+Math.max(...world.forts.find(f=>f.id===place.f).squads.filter(s=>s.k===world.me).map(s=>s.road??s.there-s.start)),
  world:settleForts(change(world,place.f,f=>({...f,squads:f.squads.filter(s=>s.k!==world.me),gone:[...f.gone,...f.squads.filter(s=>s.k===world.me).map(s=>leaves(s,now,"recall"))]})),now).world};
}
// Some of the squad go home, the others stay and hold the palace. Strength was fixed at
// departure, so it shrinks by the share of those who leave; the bruises are shared too.
export function recallPart(world,u,now,w=0){
 const place=whereIs(world,world.me,w);
 if(place?.phase!=="in")return null;
 const s=world.forts.find(f=>f.id===place.f).squads.find(x=>is(x,world.me,w)),rest=without(s.u,u);
 if(!total(u)||!holds(s.u,u)||total(rest)<MIN_SQUAD)return null;
 const plain={attack:0,defense:0},before=squadPower(s.u,plain),after=squadPower(rest,plain),left={...s,u:rest,a:Math.floor(s.a*after.attack/before.attack),d:Math.floor(s.d*after.defense/before.defense)};
 return {rest,end:now+(s.road??s.there-s.start),...wound(u,Math.floor(total(u)*bruises(s)/100)),world:change(world,place.f,f=>({...f,squads:f.squads.map(x=>is(x,world.me,w)?left:x)}))};
}
// The squad stands at its own gate again, or nobody remembers it any more.
export function comeHome(world,army,now){
 const w=army.w??0,place=whereIs(world,world.me,w);
 if(place?.phase==="in"||place?.phase==="going"||place&&place.at>now||!place&&army.there>now)return null;
 const n=Math.floor(total(army.units)*(place?.hurt??0)/100);
 // Beaten in an attack of its own; a squad that defended loses nobody.
 return {...bury(wound(army.units,n),army.mortal&&place?.why==="lost"?fallen(n,false):0),why:place?.why??"left",world:{...world,forts:world.forts.map(f=>({...f,gone:f.gone.filter(g=>!is(g,world.me,w))}))}};
}
// Whom the bot tells about the palace: everybody of the clan who has not said no.
export const setHerald=(world,language)=>change(world,1,f=>({...f,heralds:{...f.heralds,[world.me]:language}}));
export const heraldsOf=(world,clan)=>[...world.members].filter(([k,m])=>m.clan===clan&&world.forts[0].heralds?.[k]!=="off").map(([k])=>({k,l:world.forts[0].heralds?.[k]??"ru"}));
// The battles nobody has told of yet. Whoever saves the answer tells of them, so each is told once.
export function newsOf(world,now,late){
 const f=world.forts[0],news=f.log.filter(e=>e.c&&e.at>(f.told??0)&&e.at>now-late&&e.at<=now);
 return news.length?{news,world:change(world,1,x=>({...x,told:Math.max(...news.map(e=>e.at))}))}:null;
}
export const saved=world=>[...world.forts.map(({id,...state})=>({id,state})),...[2,3,4].map(id=>({id,state:{}}))];
export const payments=income=>[...income].map(([c,sum])=>({c,...sum}));
// Per cent more loot for this player on the land of this cell.
export const fortBonus=(world,land)=>land&&world.clan&&world.forts[land-1].clan===world.clan?FORT.bonus:0;
// The numbers of a battle are for the two clans that fought it.
// Who was beaten off learns nothing about those inside: that is what scouts are paid for.
// So the help of raiders against fangs is left out of their own numbers too.
const tale=({c,o,foe,n,a,d,edge,held,duels,force,more,rest,left,hurt,dead,...e},clan)=>{
 if(!c||clan!==c&&clan!==o||clan===null)return e;
 const blind=clan===c&&!e.won&&!!o;
 return {...e,report:{side:clan===c?"atk":"def",foe:foe??null,n,a:blind?a-(edge??0):a,...(edge&&!blind?{edge}:{}),...(held&&!blind?{held}:{}),duels:blind?[]:duels,left:blind?0:left,...(blind?{hidden:true}:{}),...(force?{...(blind?{}:{d}),force,...(more?{more}:{}),...(rest&&!blind?{rest}:{})}:{}),...(hurt===undefined?{}:{hurt,dead})}};
};
// What scouts bring from the palace of another clan: {at, clan, n squads, wolves, defense}. No names: the whole
// lair of a player has 4 KB in the database.
export function scoutFort(world,now){
 const f=world.forts[0],owner=f?.clan?world.clans.get(f.clan):null;
 if(!owner||!world.clan||f.clan===world.clan)return null;
 return {at:now,clan:owner.name,n:f.squads.length,wolves:sum(f.squads,s=>total(s.u)),defense:sum(f.squads,defenseOf),
  ...(n=>n?{fangs:n}:{})(fangsOf(f.squads)),...(n=>n?{more:n}:{})(sum(f.squads,s=>moreOf(s,"defense")))};
}
// For the map: names, strength and roads, never an account or a clan id. Who stands in the palace
// of another clan, or is on the way to help it, stays hidden.
export function fortsView(raw,now){
 const {world}=settleForts(fortWorld(raw),now),banner=id=>{const c=world.clans.get(id);return c?{...c,...(id===world.clan?{mine:true}:{})}:null;};
 const plans=new Map(world.forts.map(f=>[f,strikesOf(f.coming,ownIn(world))])),due=(f,s)=>strikeAt(world,f,s,plans.get(f));
 const list=world.forts.map(f=>{const shut=!!f.clan&&f.clan!==world.clan;return {id:f.id,...(shut?{hidden:true}:{}),owner:f.clan?banner(f.clan):null,truce:f.truce>now?f.truce:0,guards:guardsOf(f),
  squads:(shut?[]:f.squads).map(s=>({name:s.n,defense:defenseOf(s),n:total(s.u),...(s.k===world.me?{me:true,...(s.w?{w:s.w}:{})}:{})})),
  // The strength of a squad on its way is known to its own clan only.
  coming:f.coming.filter(s=>!shut||s.c!==f.clan).sort(first).map(s=>({name:s.n,there:s.there,...(at=>at>s.there?{till:at}:{})(due(f,s)),clan:banner(s.c),...(s.c===world.clan?{attack:able(s,s.a),n:total(s.u),...(n=>n?{fangs:n}:{})(countOf(s.u,COUNTER.foe)),...(n=>n?{more:n}:{})(moreOf(s,"attack"))}:{})})),log:f.log.map(e=>tale(e,world.clan))};});
 const own=x=>x.k===world.me?{w:x.w??0}:{},moving=world.forts.flatMap(f=>[...f.coming.map(s=>({...own(s),home:s.h,f:f.id,start:s.start,there:s.there,...(at=>({leave:at,end:at+(s.road??s.there-s.start)}))(due(f,s))})),
  ...f.gone.filter(g=>g.at+g.road>now).map(g=>({...own(g),home:g.h,f:f.id,start:Math.max(0,g.at-g.road),there:g.at,leave:g.at,end:g.at+g.road}))]);
 const mine=allOf(world,world.me).map(({w,phase,at,till,why})=>({w,phase,at,...(till>at?{till}:{}),...(why?{why}:{})})),place=allOf(world,world.me)[0]??null,prize=prizeUntil(world,now);
 return {...(prize?{prize}:{}),list,moving,me:place?{f:place.f,phase:place.phase,at:place.at,...(place.till>place.at?{till:place.till}:{}),...(place.why?{why:place.why}:{})}:null,...(mine.length?{mine}:{})};
}
// What the clan has earned since the treasury was last written, and its strongholds.
export function clanForts(raw,now){
 const {world,income}=settleForts(fortWorld(raw),now),sum=income.get(world.clan)??{gold:0,wood:0};
 return {...sum,held:world.forts.filter(f=>f.clan&&f.clan===world.clan).map(f=>f.id)};
}
export async function readForts(query,proof,subject){
 const result=await query(FORTS_SQL,[createHash("sha256").update(proof).digest("hex"),subject]);
 if(result?.rows?.length!==1)throw Error("invalid_database_response");
 if(result.rows[0].forts===null)throw Error("invalid_credentials");
 return result.rows[0].forts;
}
