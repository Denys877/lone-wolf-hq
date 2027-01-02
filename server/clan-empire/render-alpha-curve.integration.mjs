// Disposable PostgreSQL 17 only: from level 25 on a level asks for four times the
// experience, and no wolf loses its level or its share of the next one.
import assert from "node:assert/strict";
import {world} from "./npc/fixture.mjs";
import {auditRenderRuntime,curveReady} from "./render-alpha-runtime.mjs";
import {applyAlphaUpgrade} from "./render-alpha-upgrade.mjs";
import {progression,xpThreshold,STEEP} from "./rules.mjs";
const w=await world({port:Number(process.env.PG_TEST_PORT),skip:["curve"]}),sql=w.owner,former=l=>100*l*(l-1)/2;
const levelThen=xp=>{let l=1;while(l<100&&former(l+1)<=xp)l++;return l;};
const rows=()=>sql.unsafe("select c.account_id as id,c.total_xp::int as xp,(to_jsonb(c)-'total_xp')::text as rest from clan_empire.characters c order by c.account_id");
const enabled=async()=>(await sql.unsafe("select tgenabled::text as s from pg_catalog.pg_trigger where tgname='characters_health_settled'"))[0].s;
try{
 const start=[0,99,4500,former(24),former(25)-1,former(25),former(25)+1,former(25)+2499,former(26),former(30)+1234,former(40)-1,former(50),former(75)+77,former(99)+9899,former(100),former(100)+5000];
 const players=[];for(const [i,xp] of start.entries()){const p=await w.player(String(86000+i),"Wolf"+i);players.push(p);
  await sql.unsafe("update clan_empire.characters set total_xp=$2,health=7,health_at=clock_timestamp()-interval '9 minutes' where account_id=$1",[p.id,xp]);}
 assert.equal(await curveReady(w.runtime),false);
 const before=await rows();
 // Any failure on the way leaves everything as it was.
 await assert.rejects(applyAlphaUpgrade(sql,{beforeCommit:()=>{throw Error("stop");}}),/stop/);assert.deepEqual(await rows(),before);assert.equal(await curveReady(w.runtime),false);
 assert.deepEqual(await w.upgrade(),["curve"]);const after=await rows();assert.equal(after.length,before.length);
 for(const [i,was] of before.entries()){
  const is=after[i],level=levelThen(was.xp),now=progression(is.xp);
  assert.equal(is.id,was.id);assert.equal(is.rest,was.rest);assert.equal(now.level,level);
  assert.equal(is.xp,was.xp<=former(25)?was.xp:former(25)+STEEP.times*(was.xp-former(25)));
  if(level<100)assert.equal(now.xpIntoLevel/(xpThreshold(level+1)-xpThreshold(level)),(was.xp-former(level))/(former(level+1)-former(level)));
 }
 // Started again, the experience does not grow a second time.
 assert.deepEqual(await w.upgrade(),[]);assert.deepEqual(await rows(),after);assert.equal(await enabled(),"O");
 assert.equal(await curveReady(w.runtime),true);assert.equal(await auditRenderRuntime(w.runtime,{requireTls:false}),true);
 console.log("PASS every wolf keeps its level, its share and everything else; a second start changes nothing.");

 const xs=[];for(let l=1;l<=100;l++)xs.push(xpThreshold(l),Math.max(0,xpThreshold(l)-1));for(let i=0;i<60;i++)xs.push(i*i*i*11);
 const levels=await sql.unsafe("select clan_empire.level_of_v1(x,100,100) as l from unnest($1::bigint[]) with ordinality u(x,n) order by n",[xs]);
 assert.deepEqual(levels.map(r=>r.l),xs.map(x=>progression(x).level));
 // The shop opens a thing exactly at its level, on both sides of the turn.
 const s=w.server(),p=players[0],set=xp=>sql.unsafe("update clan_empire.characters set total_xp=$2 where account_id=$1",[p.id,xp]);
 const things=await sql.unsafe("select distinct on (min_level) id,min_level as level from clan_empire.item_templates where id=slot||'_'||rarity and rarity<>'mythic' order by min_level,id");
 assert.ok(things.some(t=>t.level>25)&&things.some(t=>t.level<=25));
 for(const t of things){
  const buy=()=>sql.unsafe("select clan_empire.purchase_shop_item('telegram',$1,$2,$3) as r",[p.subject,t.id,w.uuid()]);await w.gold(p.id,1000000);
  if(t.level>1){await set(xpThreshold(t.level)-1);await assert.rejects(buy(),/item_unavailable/,t.id);}
  await set(xpThreshold(t.level));assert.ok((await buy())[0].r.itemId,t.id);
 }
 // The game itself shows the new distance, and growing still settles the health.
 await set(xpThreshold(30));const c=(await s.call(p.token,"snapshot/read-v2")).character;assert.deepEqual([c.level,c.xpIntoLevel,c.xpToNext],[30,0,12000]);
 await sql.unsafe("update clan_empire.characters set total_xp=$2,health=0,health_at=clock_timestamp()-interval '50 minutes',energy=100,energy_at=clock_timestamp() where account_id=$1",[p.id,xpThreshold(31)-1]);
 assert.ok(!(await s.call(p.token,"training/resolve",{requestId:w.uuid()})).error);
 const grown=(await s.call(p.token,"snapshot/read-v2")).character;assert.equal(grown.level,31);assert.equal(grown.health,195);
 console.log("PASS the database, the shop and the game agree about every level.");
}finally{await w.close();}
