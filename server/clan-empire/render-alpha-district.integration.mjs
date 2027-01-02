// The move of living lairs from the small map to the district, on a disposable
// local database: whole, repeated, broken off in the middle and undone.
// Never accepts connection URLs or remote coordinates.
import assert from "node:assert/strict";
import {randomUUID,randomBytes} from "node:crypto";
import postgres from "postgres";
import {provisionRenderAlpha} from "./render-alpha-provision.mjs";
import {applyAlphaUpgrade,loadMigration,undoDistrict,MIGRATIONS} from "./render-alpha-upgrade.mjs";
import {auditRenderRuntime} from "./render-alpha-runtime.mjs";
import {newLair,cleanLair} from "./lair/rules.mjs";
import {emptyArmy} from "./lair/army.mjs";
import {isOldCell,movedHome,movedLair,movedFort,oldPoint} from "./lair/old-map.mjs";
import {homeClash} from "../../release/clan-empire-preview/map-rules.mjs";
import {GAP,canLive,isOpen,near,zone} from "../../release/clan-empire-preview/map-world.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(process.env.GITHUB_ACTIONS!=="true"||!Number.isInteger(port)||port<1||port>65535)throw Error("disposable_ci_only");
const connect=(username,password)=>postgres({host:"127.0.0.1",port,database:"empire_alpha_test",username,password,ssl:false,max:4,prepare:false,onnotice(){}});
const owner=connect("empire_alpha_owner","local-owner-only"),password=randomBytes(32).toString("hex");
let runtime;
const everything=async(skip=[])=>{
 const tables=await owner.unsafe("select tablename as t from pg_catalog.pg_tables where schemaname='clan_empire' order by 1"),all={};
 for(const {t} of tables)if(!["districts","map_taken","map_before","clan_helps","clan_weeks","clan_prizes","market_lots"].includes(t))if(!t.startsWith("npc_"))all[t]=(await owner.unsafe(`select md5(coalesce(string_agg(r,'|' order by r),'')) as h from (select (to_jsonb(x)-'district'-'level'${t==="characters"&&skip.length?"-'lair_state'":""}${t==="forts"&&skip.length?"-'state'":""})::text as r from clan_empire.${t} x${t==="item_templates"?" where id=slot||'_'||rarity":""}) y`))[0].h;
 return all;
};
const lairs=async()=>new Map((await owner.unsafe("select account_id::text as id,lair_state as s from clan_empire.characters where lair_state is not null")).map(r=>[r.id,r.s]));
const forts=async()=>(await owner.unsafe("select id,state from clan_empire.forts order by id")).map(r=>r.state);
const names=["district","clan-levels","clan-work","guards","burning","clan-hosts","market","forge","sets","npc","remedies","curve"];
try{
 await provisionRenderAlpha({sql:owner,runtimePassword:password,confirmed:true});
 runtime=connect("render_alpha_login",password);
 for(const m of MIGRATIONS.slice(0,-12))if((await owner.unsafe(`select ${m.installed} as ok`))[0].ok!==true){const text=await loadMigration(m);await owner.begin(tx=>tx.unsafe(text).simple());}
 // Every cell of the small quiet edge, one lair on each fourth: far more crowded than the alpha.
 const now=Date.now(),cells=[];for(let y=1;y<29;y+=2)for(let x=1;x<29;x+=2)if(Math.min(x,y,29-x,29-y)<8)cells.push(y*30+x);
 const ids=[];
 for(const [i,cell] of cells.entries()){
  const [{id}]=await owner.unsafe("select clan_empire.register_verified_identity('telegram',$1,$2,'black') as id",[String(50000+i),"Wolf "+i]);ids.push(id);
  const s=newLair(now-1e6);s.levels={...s.levels,den:3,sawmill:2,store:4,barracks:5,wall:2};s.wood=500+i;s.traps=i%4;s.army={...emptyArmy(),units:{scout:i,guard:3,fang:7}};
  s.build={id:"den",to:4,start:now-5000,end:now+3600000};
  s.map={home:cell,moved:i%2===0,day:{d:Math.floor(now/86400000),gold:i,wood:2,items:1},used:[["p3",now+9e5]],shield:now+i,struck:now-9,...(i%5===0?{calm:now+7777}:{}),log:[{name:"X",won:true,at:now-9,wood:4,hurt:1,in:true}]};
  await owner.unsafe("insert into clan_empire.wallets(account_id,gold,crystals) values($1,$2,$3) on conflict(account_id) do update set gold=$2,crystals=$3",[id,1000+i,i]);
  if(i%3===0)s.army.march={p:i%2?"w4.2":"p"+(i%60),units:{scout:4,guard:0,fang:0},start:now-9e4,there:now+9e4,leave:now+18e4,end:now+27e4,chance:88,loot:{gold:7,wood:1,materials:{ore:2}}};
  if(i%7===0)s.map.spy={home:cells[(i+1)%cells.length],at:now-5,level:3,defense:60,wood:10,units:[1,2,3]};
  await owner.unsafe("update clan_empire.characters set lair_state=$2::text::jsonb where account_id=$1",[id,JSON.stringify(s)]);
 }
 // Raids on the road, a full siege with a squad on its way and a clan.
 for(const i of [1,4,9]){const goal=(i+5)%cells.length;await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(lair_state,'{army,strike}',$2::text::jsonb) where account_id=$1",[ids[i],JSON.stringify({v:ids[goal],home:cells[goal],name:"Wolf "+goal,level:3,units:{scout:0,guard:0,fang:5},start:now-1000,there:now+1e6,leave:now+1.1e6,end:now+2e6,attack:50,carry:20,roll:55,gold:75})]);}
 await owner.unsafe("insert into clan_empire.clans(name,name_key,crest,gold,wood) values('Стая','стая',1,321,45)");const [{id:clan}]=await owner.unsafe("select id from clan_empire.clans");
 for(const [i,role] of [[0,"leader"],[1,"member"],[2,"member"]])await owner.unsafe("insert into clan_empire.clan_members(account_id,clan_id,role) values($1,$2,$3)",[ids[i],clan,role]);
 const squad=(i,extra)=>({k:ids[i],c:clan,u:[0,3,0],a:20,d:20,h:cells[i],...extra});
 await owner.unsafe("update clan_empire.forts set state=$1::text::jsonb where id=1",[JSON.stringify({clan,since:now-9e6,paid:now-9e5,truce:now+5,squads:[squad(0,{at:now-8e6})],coming:[squad(1,{start:now-5,there:now+4e5,r:5})],gone:[squad(2,{at:now-3,why:"lost",end:now+5e5,lost:[0,1,0]})],log:[]})]);
 const before=await everything(),rest=await everything(["x"]),old=await lairs(),oldForts=await forts();
 // Broken off at the last moment, and one damaged lair: nothing at all may change.
 await assert.rejects(applyAlphaUpgrade(owner,{beforeCommit:async(tx,applied)=>{assert.deepEqual(applied,names);throw Error("stop_before_commit");}}),/stop_before_commit/);
 assert.deepEqual(await everything(),before);
 const bad=async(path,value,why)=>{await owner.unsafe(`update clan_empire.characters set lair_state=jsonb_set(lair_state,'${path}','${value}') where account_id=$1`,[ids[5]]);await assert.rejects(applyAlphaUpgrade(owner),why);await owner.unsafe("update clan_empire.characters set lair_state=$2::text::jsonb where account_id=$1",[ids[5],JSON.stringify(old.get(ids[5]))]);};
 await bad("{map,home}","7000",/district_bad_cell/);assert.deepEqual(await everything(),before);
 const t=performance.now();assert.deepEqual(await applyAlphaUpgrade(owner),names);const took=Math.round(performance.now()-t);
 assert.deepEqual(await everything(["x"]),rest,"every other column of every table");
 const moved=await lairs();assert.equal(moved.size,cells.length);
 for(const [id,s] of moved){
  const was=old.get(id);assert.deepEqual(s,movedLair(was));cleanLair(s);
  const plain=x=>{const c=structuredClone(x);c.map.home=0;c.map.used=[];if(c.map.spy)c.map.spy.home=0;if(c.army.march)c.army.march.p="";if(c.army.strike)c.army.strike.home=0;return c;};
  assert.deepEqual(plain(s),plain(was),"only coordinates differ");
  if(s.army.strike)assert.equal(s.army.strike.home,moved.get(s.army.strike.v).map.home);
 }
 const homes=[...moved.values()].map(s=>s.map.home);assert.ok(homes.every(c=>isOpen(c)&&zone(c)==="green"));
 let least=99;for(let i=0;i<homes.length;i++)for(let j=0;j<i;j++)least=Math.min(least,near(homes[i],homes[j]));assert.ok(least>=GAP);
 assert.deepEqual(await forts(),oldForts.map(movedFort));
 assert.equal((await forts())[0].squads[0].h,moved.get(ids[0]).map.home);assert.ok(isOldCell(cells[0])&&movedHome(cells[0])===homes[[...moved.keys()].indexOf(ids[0])]&&oldPoint("p0"));
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);
 console.log("PASS "+homes.length+" lairs, "+[...moved.values()].filter(s=>s.army.march).length+" marches, 3 raids and a siege moved in "+took+" ms; only coordinates changed, nearest neighbours "+least+" cells apart.");
 const after=await everything();assert.deepEqual(await applyAlphaUpgrade(owner),[]);assert.deepEqual(await everything(),after);
 console.log("PASS a break before the commit and a damaged lair change nothing; the second run changes nothing.");
 // The server of the small map stops instead of writing old cells.
 const asHunter=q=>runtime.begin(async tx=>{await tx.unsafe("set local role render_alpha_hunt");await tx.unsafe("select set_config('clan_empire.alpha_account',$1,true)",[ids[0]]);return tx.unsafe(q,[ids[0]]);});
 for(const q of ["select clan_empire.lock_world_v1($1::uuid)","select clan_empire.lock_world_v2($1::uuid)","select clan_empire.lock_forts_v1($1::uuid,true)"])await assert.rejects(asHunter(q),/small_map_closed/);
 // Ten wolves for one place at the same moment, and one cell for one lair.
 const [{at:clock}]=await owner.unsafe("select (extract(epoch from clock_timestamp())*1000)::bigint as at");
 const take=i=>runtime.begin(async tx=>{await tx.unsafe("set local role render_alpha_hunt");await tx.unsafe("select set_config('clan_empire.alpha_account',$1,true)",[ids[i]]);return (await tx.unsafe("select clan_empire.take_place_v1($1::uuid,1,'s5.1.7',$2::bigint) as ok",[ids[i],Number(clock)+60000]))[0].ok;});
 assert.equal((await Promise.all([...Array(10).keys()].map(take))).filter(Boolean).length,1);
 await assert.rejects(owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(lair_state,'{map,home}',to_jsonb($2::int)) where account_id=$1",[ids[3],moved.get(ids[0]).map.home]),{code:"23505"});
 console.log("PASS the old server is stopped, one place goes to one squad, one cell to one lair.");
 // The way back. Squads must be home; what was earned since the move stays.
 await assert.rejects(undoDistrict(owner),/migration_squads_away/);assert.deepEqual(await everything(),after);
 await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(jsonb_set(lair_state,'{army,march}','null'),'{army,strike}','null') where lair_state is not null");
 await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(lair_state,'{wood}','999') where account_id=$1",[ids[2]]);
 const mover=homes.at(-1)+0,elsewhere=[...Array(9000).keys()].find(c=>canLive(c)&&!homeClash(c)&&homes.every(h=>near(h,c)>=GAP));assert.notEqual(mover,elsewhere);
 await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(lair_state,'{map,home}',to_jsonb($2::int)) where account_id=$1",[ids[6],elsewhere]);
 assert.equal(await undoDistrict(owner),cells.length);assert.equal(await undoDistrict(owner),0);
 const again=await lairs();for(const [i,id] of ids.entries()){
  const s=again.get(id),was=structuredClone(old.get(id));was.army.march=was.army.strike=null;was.map.used=[];if(i===2)was.wood=999;
  if(i===6){assert.ok(isOldCell(s.map.home));was.map.home=s.map.home;}
  if(was.map.spy&&s.map.spy?.home!==was.map.spy.home){assert.equal((i+1)%cells.length,6);delete was.map.spy;delete s.map.spy;}
  assert.deepEqual({...s,army:{...s.army,march:null,strike:null}},was);
 }
 const [{n}]=await owner.unsafe("select count(distinct lair_state#>>'{map,home}')::int as n from clan_empire.characters");assert.equal(n,cells.length);
 assert.equal((await asHunter("select clan_empire.lock_world_v1($1::uuid) as w"))[0].w.length,cells.length-1);assert.equal((await asHunter("select clan_empire.lock_world_v2($1::uuid) as w"))[0].w.length,cells.length-1);assert.equal((await asHunter("select clan_empire.lock_forts_v1($1::uuid,true) as w"))[0].w.forts.length,4);
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);
 // And forward once more, as if nothing had happened.
 assert.deepEqual(await applyAlphaUpgrade(owner),["district","burning"]);assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);
 console.log("PASS the way back to the small map keeps everything earned, the old functions work again, and the move can be repeated.");
}finally{await runtime?.end({timeout:5});await owner.end({timeout:5});}
