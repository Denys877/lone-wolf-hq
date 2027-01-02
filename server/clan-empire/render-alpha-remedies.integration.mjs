// Disposable PostgreSQL 17 only: the percent recovery and the five healing
// potions through the real gateway, roles and migration.
import assert from "node:assert/strict";
import {world} from "./npc/fixture.mjs";
import {auditRenderRuntime} from "./render-alpha-runtime.mjs";
import {loadMigration,MIGRATIONS} from "./render-alpha-upgrade.mjs";
import {healthClock} from "./health.mjs";
import {progression,xpThreshold} from "./rules.mjs";
import {parseSnapshotV2} from "../../release/clan-empire-preview/snapshot-client.mjs";
import {REMEDIES,REMEDY_IDS} from "../../release/clan-empire-preview/remedies.mjs";
const MIN=60000,w=await world({port:Number(process.env.PG_TEST_PORT),skip:["remedies","curve"]}),sql=w.owner;
const row=async id=>(await sql.unsafe("select total_xp::int as xp,health::int as health,floor(extract(epoch from health_at)*1000)::bigint::text as at from clan_empire.characters where account_id=$1",[id]))[0];
const set=(id,xp,health,ago=0)=>sql.unsafe("update clan_empire.characters set total_xp=$2,health=$3,health_at=clock_timestamp()-make_interval(secs=>$4),energy=100,energy_at=clock_timestamp() where account_id=$1",[id,xp,health,ago/1000]);
const print=async()=>(await sql.unsafe("select md5(string_agg(t::text,'|' order by t::text)) as h from (select row(c.*)::text as t from clan_empire.characters c union all select row(p.*)::text from clan_empire.potion_stock p union all select row(r.*)::text from clan_empire.potion_receipts r) x"))[0].h;
try{
 const s=w.server(),p=await w.player("85001","Healer"),snap=async()=>{const snapshot=await s.call(p.token,"snapshot/read-v2");return parseSnapshotV2({snapshot});},potion=(id,action,requestId=w.uuid())=>s.call(p.token,"potion/change",{id,action,requestId});
 await w.gold(p.id,100000);await set(p.id,0,10);
 // The server starts before the migration and keeps the former shop.
 let a=await snap();assert.equal(a.wilds.remedies,undefined);assert.ok(a.wilds.mend>0);
 assert.equal((await potion("health","buy")).stock,1);assert.equal((await potion("health_small","buy")).error,"potion_unavailable");
 const before=await print();assert.deepEqual(await w.upgrade(),["remedies","curve"]);assert.deepEqual(await w.upgrade(),[]);assert.equal(await print(),before);
 assert.equal(await auditRenderRuntime(w.runtime,{requireTls:false}),true);
 console.log("PASS the game lives without the migration; the migration changes no row and passes the audit.");

 a=await snap();assert.deepEqual(Object.keys(a.wilds.remedies),[...REMEDY_IDS]);assert.equal(a.potions.health,1);
 // The former potion may be drunk, never bought again.
 assert.equal((await potion("health","buy")).error,"potion_unavailable");const old=await potion("health","use");assert.equal(old.stock,0);assert.equal(old.healed,50);
 // Level, gold and the full bag.
 await set(p.id,xpThreshold(10),100);
 for(const id of ["health_small","health_medium","health_large"]){const g=(await snap()).wallet.gold,b=await potion(id,"buy");assert.equal(b.stock,1);assert.equal(b.wallet.gold,g-REMEDIES[id].gold);}
 for(const id of ["health_great","health_imperial"])assert.equal((await potion(id,"buy")).error,"potion_unavailable");
 await w.gold(p.id,49);assert.equal((await potion("health_small","buy")).error,"insufficient_gold");await w.gold(p.id,100000);
 for(let i=0;i<9;i++)await potion("health_small","buy");assert.equal((await potion("health_small","buy")).error,"potion_limit");
 // Twenty points are missing, sixty are in the bottle: one bottle, twenty points.
 await set(p.id,xpThreshold(10),170);const near=await potion("health_medium","use");assert.deepEqual([near.health,near.healed,near.stock],[190,20,0]);
 // Full health: refused, nothing spent.
 assert.equal((await potion("health_small","use")).error,"already_full");assert.equal((await snap()).wilds.remedies.health_small,10);
 // One press sent eight times heals once; eight presses spend eight bottles one after another.
 await set(p.id,xpThreshold(10),10);const key=w.uuid(),same=await Promise.all(Array.from({length:8},()=>potion("health_small","use",key)));
 assert.ok(same.every(r=>r.stock===9&&r.healed===25),JSON.stringify(same));assert.equal((await row(p.id)).health,35);assert.equal((await snap()).wilds.remedies.health_small,9);
 assert.equal((await potion("health_large","use",key)).error,"request_conflict");
 await sql.unsafe("update clan_empire.potion_stock set quantity=1 where account_id=$1 and potion_id='health_small'",[p.id]);
 const race=await Promise.all(Array.from({length:6},()=>potion("health_small","use")));assert.equal(race.filter(r=>!r.error).length,1);assert.ok(race.filter(r=>r.error).every(r=>r.error==="potion_unavailable"));
 assert.equal((await potion("health_gigantic","buy")).error,"invalid_request");
 console.log("PASS levels, prices, limits, surplus, full health and repeated presses.");

 // Every way to grow: the health of the past counts at the former maximum, once. The trigger of this migration
 // still counts one percent a minute, while the game gives one point: a wolf that grows is never left with less.
 for(const [from,to,health,ago] of [[1,2,0,30*MIN],[9,10,40,7*MIN+12345],[29,30,5,61*MIN+777],[4,9,77,33333],[29,30,300,600*MIN]]){
  await set(p.id,xpThreshold(to)-1-(to-from>1?xpThreshold(to)-1-xpThreshold(from):0),health,ago);
  const was=await row(p.id);await sql.unsafe("update clan_empire.characters set total_xp=$2 where account_id=$1",[p.id,xpThreshold(to)]);
  const [{now}]=await sql.unsafe("select floor(extract(epoch from clock_timestamp())*1000)::bigint::text as now"),is=await row(p.id),max=progression(was.xp).stats.health,next=progression(is.xp).stats.health;
  const due=healthClock({totalXp:was.xp,health:was.health,healthAt:Number(was.at)},Number(now)),exact=Math.min(max,was.health+(Number(now)-Number(was.at))*max/6000000);
  const have=is.health+(Number(now)-Number(is.at))*next/6000000;
  assert.ok(is.health>=due.health,`${from}-${to}: ${is.health} ${due.health}`);assert.ok(Math.abs(have-exact)<.1,`${from}-${to}: ${have} ${exact}`);assert.ok(is.health<=max&&Number(is.at)<=Number(now));
 }
 // Experience inside a level, and a write that settled the health itself, stay as they are.
 await set(p.id,10,20,30*MIN);const calm=await row(p.id);await sql.unsafe("update clan_empire.characters set total_xp=11 where account_id=$1",[p.id]);assert.deepEqual({...await row(p.id),xp:10},{...calm});
 await sql.unsafe("update clan_empire.characters set total_xp=$2,health=33,health_at=clock_timestamp() where account_id=$1",[p.id,xpThreshold(3)]);assert.equal((await row(p.id)).health,33);
 // The level in the database is the level of the rules.
 const xs=[0,99,100,101,299,300,4499,4500,43499,43500,494999,495000,10000000,...Array.from({length:60},(_,i)=>i*i*137)];
 const levels=await sql.unsafe("select clan_empire.level_of_v1(x,r.xp_base,r.max_level) as l from unnest($1::bigint[]) with ordinality u(x,n) cross join clan_empire.rules r where r.version=(select rules_version from clan_empire.characters limit 1) order by n",[xs]);
 assert.deepEqual(levels.map(r=>r.l),xs.map(x=>progression(x).level));
 // Training raises the level through its own narrow role.
 await set(p.id,xpThreshold(2)-1,0,50*MIN);assert.ok(!(await s.call(p.token,"training/resolve",{requestId:w.uuid()})).error);const grown=await row(p.id);assert.equal(grown.health,50);assert.ok(grown.xp>=xpThreshold(2));
 // Nobody from the game may call the inner functions.
 for(const role of ["render_alpha_hunt","render_alpha_potion","render_alpha_training"])await assert.rejects(w.runtime.begin(async tx=>{await tx.unsafe("set local role "+role);await tx.unsafe("select clan_empire.level_of_v1(1,100,100)");}),{code:"42501"});
 console.log("PASS growing neither loses health nor counts the same time twice.");
 // Half an hour away, and a hunt the potions wait for.
 await set(p.id,xpThreshold(30),0,30*MIN);a=await snap();assert.equal(a.character.health,30);assert.ok(Math.abs(a.wilds.mend-360*MIN)<2000);
 await s.call(p.token,"wild/act",{action:"start",arg:"1",requestId:w.uuid()});assert.equal((await potion("health_large","use")).error,"potion_in_battle");
 assert.ok((await loadMigration(MIGRATIONS.at(-1))).includes("settle_health_v1"));
 console.log("PASS recovery away from the game and no potion during a hunt.");
}finally{await w.close();}
