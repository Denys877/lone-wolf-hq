import {movedFort,movedLair,formerHome,isOldCell} from "./old-map.mjs";
import {cleanLair} from "./rules.mjs";
// The move of all lairs from the small map to the first district. It runs once,
// inside the transaction of the migration that creates the tables of a district.
const LAIRS="select account_id::text as id,lair_state as state from clan_empire.characters where lair_state#>>'{map,home}' is not null order by account_id";
const FORTS="select id::text as id,state from clan_empire.forts order by id";
const same=(a,b)=>JSON.stringify(sorted(a))===JSON.stringify(sorted(b));
const sorted=v=>Array.isArray(v)?v.map(sorted):v&&typeof v==="object"?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sorted(v[k])])):v;
export async function moveDistrict(tx){
 const lairs=await tx.unsafe(LAIRS),forts=await tx.unsafe(FORTS);
 for(const {id,state} of lairs)await tx.unsafe("insert into clan_empire.map_before(kind,id,state) values('lair',$1::text,$2::jsonb)",[id,state]);
 for(const {id,state} of forts)await tx.unsafe("insert into clan_empire.map_before(kind,id,state) values('fort',$1::text,$2::jsonb)",[id,state]);
 // Away from the unique cells first: no order of rows can then collide.
 const next=lairs.map(r=>({id:r.id,state:movedLair(r.state)}));
 if(new Set(next.map(r=>r.state.map.home)).size!==next.length)throw Error("migration_same_cell");
 for(const r of next){cleanLair(r.state);await tx.unsafe("update clan_empire.characters set lair_state=$2::jsonb where account_id=$1::uuid",[r.id,r.state]);}
 for(const r of forts)await tx.unsafe("update clan_empire.forts set state=$2::jsonb where id=$1::integer",[r.id,movedFort(r.state)]);
 // What stands in the tables now must be the saved copy with new cells and nothing else.
 const [a,b]=[await tx.unsafe(LAIRS),await tx.unsafe(FORTS)],copy=await tx.unsafe("select kind,id,state from clan_empire.map_before");
 const before=(kind,id)=>copy.find(c=>c.kind===kind&&c.id===id)?.state;
 if(a.length!==lairs.length||b.length!==forts.length||copy.length!==lairs.length+forts.length||
  a.some(r=>!same(r.state,movedLair(before("lair",r.id))))||b.some(r=>!same(r.state,movedFort(before("fort",r.id)))))throw Error("migration_move_mismatch");
 return lairs.length;
}
// The way back for the owner: cells of the small map again, everything earned
// since then stays. Squads still on a new place must be home first.
export async function restoreSmallMap(tx){
 const lairs=await tx.unsafe(LAIRS),copy=await tx.unsafe("select kind,id,state from clan_empire.map_before"),saved=new Map(copy.filter(c=>c.kind==="lair").map(c=>[c.id,c.state]));
 if(lairs.some(r=>r.state.army?.march||r.state.army?.strike))throw Error("migration_squads_away");
 const moved=new Map([...saved].map(([id,s])=>[id,movedLair(s).map.home])),taken=new Set(),home=new Map(),was=new Map();
 for(const r of lairs)if(moved.get(r.id)===r.state.map.home){const h=saved.get(r.id).map.home;home.set(r.id,h);taken.add(h);}
 for(const r of lairs){if(!home.has(r.id)){const h=formerHome(r.state.map.home,taken);home.set(r.id,h);taken.add(h);}was.set(r.state.map.home,home.get(r.id));}
 for(const {id,state} of lairs){
  const {d:_,spy,...map}=state.map,known=spy&&was.get(spy.home);
  await tx.unsafe("update clan_empire.characters set lair_state=$2::jsonb where account_id=$1::uuid",[id,{...state,map:{...map,home:home.get(id),used:[],...(isOldCell(known)?{spy:{...spy,home:known}}:{})}}]);
 }
 for(const {id,state} of await tx.unsafe(FORTS)){
  const s=structuredClone(state);for(const l of [s.squads,s.coming,s.gone])for(const q of l??[])q.h=was.get(q.h)??0;
  await tx.unsafe("update clan_empire.forts set state=$2::jsonb where id=$1::integer",[id,s]);
 }
 return lairs.length;
}
