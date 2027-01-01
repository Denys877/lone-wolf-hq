import {createHash} from "node:crypto";
import {MIN_SQUAD,UNITS,bury,squadPower,total,wound} from "./army.mjs";
import {FORT,FORTS,FORT_PRIZE,FORT_WHY} from "../../../release/clan-empire-preview/fort-world.mjs";
import {fallen,isCell,strikeChance} from "../../../release/clan-empire-preview/map-world.mjs";
// The palace is shared by everybody and saved in the first of four rows; the other
// three held strongholds before it and stay empty. Nothing runs
// on a timer: whoever acts next first counts, in the order of arrival, all the
// squads that have reached a stronghold since. The dice were thrown at
// departure, so every reader counts the same battle.
// {clan, since, paid, truce, tired (fights of the guards), squads, coming, gone, log,
//  won {clan: when it last took the palace}}
// Up to FORT.waves squads of one player stand side by side, told apart by w (none for the first).
// told: until when the clans have heard of the battles; heralds {account: language or "off"} – whom the bot tells.
// A squad: {k account, c clan, n name, h home, u units, a attack, d defense, start, there, r dice, f fights won}
// gone waits for its owner: {k, n, h, at, road, hurt (per cent), why}
export const FORTS_SQL="select clan_empire.read_forts_v1($1::text,$2::text) as forts";
const HOUR=3600000,LOG=8;
const whole=n=>Number.isSafeInteger(n)&&n>=0,plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v),text=v=>typeof v==="string";
const units=u=>plain(u)&&UNITS.every(id=>whole(u[id]))&&total(u)>0;
const isSquad=s=>plain(s)&&[s.k,s.c,s.n].every(text)&&isCell(s.h)&&units(s.u)&&[s.a,s.d,s.start,s.there,s.r,s.f,s.road??0].every(whole)&&s.start<=s.there&&s.r>0;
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
const weary=(value,fights,share)=>value*Math.max(FORT.least,share**fights);
export const defenseOf=s=>Math.floor(weary(s.d,s.f,FORT.tired.defense));
export const guardsOf=f=>f.clan?0:Math.floor(weary(FORT.guards,f.tired,FORT.tired.defense));
const bruises=s=>Math.min(FORT.hurt.most,s.f*FORT.hurt.fight);
const is=(x,k,w=0)=>x.k===k&&(x.w??0)===w;
const leaves=(s,at,why,hurt=bruises(s))=>({k:s.k,...(s.w?{w:s.w}:{}),n:s.n,h:s.h,at,road:s.road??s.there-s.start,hurt,why});
const roll=r=>r*48271%2147483647;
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
 const own=s=>world.members.get(s.k)?.clan===s.c&&world.clans.has(s.c);
 const queue=forts.flatMap(f=>f.coming.filter(s=>s.there<=now).map(s=>({f,s}))).sort((a,b)=>a.s.there-b.s.there||(a.s.k===b.s.k?(a.s.w??0)-(b.s.w??0):a.s.k<b.s.k?-1:1));
 for(const f of forts){
  f.coming=f.coming.filter(s=>s.there>now);
  // Whoever has left the clan leaves its stronghold too. Nobody wrote down when,
  // so this squad is at its gate at once instead of starting out on every look.
  f.squads=f.squads.filter(s=>own(s)||(f.gone.push({...leaves(s,now,"left"),road:0}),false));
  if(f.clan&&!world.clans.has(f.clan)||f.clan&&!f.squads.length){earn(f,now);free(f);}
 }
 for(const {f,s} of queue){
  const at=s.there;
  if(!own(s)){f.gone.push(leaves(s,at,"left"));continue;}
  if(f.clan===s.c){f.squads.push(s);continue;}
  if(f.truce>at){f.gone.push(leaves(s,at,"truce"));continue;}
  // What the report of this battle says: whom the squad met, in what order, and who was hurt.
  const owner=f.clan,duels=[],harm=(x,hurt)=>Math.floor(total(x.u)*hurt/100);
  let me=s,lost=false;
  const fight=defense=>{
   const r=roll(me.r),won=r%100<strikeChance(Math.max(1,weary(me.a,me.f,FORT.tired.attack)),Math.max(1,defense));
   me={...me,r,f:me.f+(won?1:0)};return won;
  };
  if(!f.clan){const d=guardsOf(f);lost=!fight(d);duels.push({d,won:!lost});if(lost)f.tired++;}
  else while(f.squads.length&&!lost){
   const first=f.squads[0],d=defenseOf(first),about={name:first.n,n:total(first.u),d};
   if(fight(d)){const hurt=Math.min(FORT.hurt.most,bruises(first)+FORT.hurt.lost);f.squads.shift();f.gone.push(leaves(first,at,"driven",hurt));duels.push({...about,won:true,hurt:harm(first,hurt)});}
   else{lost=true;f.squads[0]={...first,f:first.f+1};duels.push({...about,won:false});}
  }
  const worn=lost?harm(s,Math.min(FORT.hurt.most,bruises(me)+FORT.hurt.lost)):0;
  f.log=[{at,name:s.n,clan:world.clans.get(s.c).name,won:!lost,c:s.c,o:owner,foe:owner?world.clans.get(owner)?.name??null:null,n:total(s.u),a:Math.floor(weary(s.a,s.f,FORT.tired.attack)),duels,left:lost?f.squads.length:1,...(lost?{hurt:worn,dead:fallen(worn,false)}:{})},...f.log].slice(0,LOG);
  if(lost){f.gone.push(leaves(me,at,"lost",Math.min(FORT.hurt.most,bruises(me)+FORT.hurt.lost)));continue;}
  earn(f,at);
  Object.assign(f,{clan:s.c,since:at,paid:at,truce:at+FORT.truce,tired:0,squads:[me],won:{...Object.fromEntries(Object.entries(f.won??{}).filter(([,t])=>t+FORT_PRIZE.wait>at)),[s.c]:at}});
 }
 for(const f of forts)earn(f,now);
 return {world:{...world,forts,old:[]},income};
}
// Until when the wolves of this clan may take their prize; 0 when there is none.
export function prizeUntil(world,now){
 const f=world.forts[0],at=world.clan?f.won?.[world.clan]??(f.clan===world.clan?f.since:0):0,end=at+FORT_PRIZE.wait;
 return at&&end>now?end:0;
}
// Where the squad of this player is now.
export function whereIs(world,k,w=0){
 for(const f of world.forts){
  const s=f.squads.find(x=>is(x,k,w))??null,c=f.coming.find(x=>is(x,k,w))??null,g=f.gone.find(x=>is(x,k,w))??null;
  if(s)return {f:f.id,phase:"in",at:s.there};
  if(c)return {f:f.id,phase:"going",at:c.there};
  if(g)return {f:f.id,phase:"back",at:g.at+g.road,why:g.why,hurt:g.hurt};
 }
 return null;
}
// Every squad of this player at the palace or on the way: [{w, f, phase, at, why, hurt}].
export const allOf=(world,k)=>Array.from({length:FORT.waves},(_,w)=>{const p=whereIs(world,k,w);return p&&{w,...p};}).filter(Boolean);
const change=(world,id,fn)=>({...world,forts:world.forts.map(f=>f.id===id?fn(f):f)});
// null: nobody may set out to this stronghold now. used: the numbers of the squads the player has there already.
export function sendTo(world,id,{w=0,used=[],units:u,power,home,now,there,dice}){
 const f=world.forts.find(x=>x.id===id),mine=world.clan,name=world.members.get(world.me)?.name;
 if(!mine||!world.clans.has(mine)||name===undefined||["in","going"].includes(whereIs(world,world.me,w)?.phase)||used.includes(w)||
  f.clan!==mine&&f.truce>there)return null;
 // Whatever waited from an older march has been called home already.
 const clear={...world,forts:world.forts.map(x=>({...x,gone:x.gone.filter(g=>g.k!==world.me||used.includes(g.w??0))}))};
 return change(clear,id,x=>({...x,coming:[...x.coming,{k:world.me,...(w?{w}:{}),c:mine,n:name,h:home,u,a:power.attack,d:power.defense,start:now,there,r:1+dice%2147483646,f:0}]}));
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
 const s=world.forts.find(f=>f.id===place.f).squads.find(x=>is(x,world.me,w)),rest=Object.fromEntries(UNITS.map(id=>[id,s.u[id]-u[id]]));
 if(!total(u)||UNITS.some(id=>rest[id]<0)||total(rest)<MIN_SQUAD)return null;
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
const tale=({c,o,foe,n,a,duels,left,hurt,dead,...e},clan)=>!c||clan!==c&&clan!==o||clan===null?e:{...e,report:{side:clan===c?"atk":"def",foe:foe??null,n,a,duels,left,...(hurt===undefined?{}:{hurt,dead})}};
// For the map: names, strength and roads, never an account or a clan id.
export function fortsView(raw,now){
 const {world}=settleForts(fortWorld(raw),now),banner=id=>{const c=world.clans.get(id);return c?{...c,...(id===world.clan?{mine:true}:{})}:null;};
 const list=world.forts.map(f=>({id:f.id,owner:f.clan?banner(f.clan):null,truce:f.truce>now?f.truce:0,guards:guardsOf(f),
  squads:f.squads.map(s=>({name:s.n,defense:defenseOf(s),n:total(s.u),...(s.k===world.me?{me:true,...(s.w?{w:s.w}:{})}:{})})),
  coming:[...f.coming].sort((a,b)=>a.there-b.there).map(s=>({name:s.n,there:s.there,clan:banner(s.c)})),log:f.log.map(e=>tale(e,world.clan))}));
 const own=x=>x.k===world.me?{w:x.w??0}:{},moving=world.forts.flatMap(f=>[...f.coming.map(s=>({...own(s),home:s.h,f:f.id,start:s.start,there:s.there,leave:s.there,end:2*s.there-s.start})),
  ...f.gone.filter(g=>g.at+g.road>now).map(g=>({...own(g),home:g.h,f:f.id,start:Math.max(0,g.at-g.road),there:g.at,leave:g.at,end:g.at+g.road}))]);
 const mine=allOf(world,world.me).map(({w,phase,at,why})=>({w,phase,at,...(why?{why}:{})})),place=allOf(world,world.me)[0]??null,prize=prizeUntil(world,now);
 return {...(prize?{prize}:{}),list,moving,me:place?{f:place.f,phase:place.phase,at:place.at,...(place.why?{why:place.why}:{})}:null,...(mine.length?{mine}:{})};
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
