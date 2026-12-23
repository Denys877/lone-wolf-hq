// Disposable CI only, two independent connections and restricted v2 reader.
import assert from "node:assert/strict";
import {randomBytes,randomUUID,randomInt,createHash} from "node:crypto";
import postgres from "postgres";
import {createSnapshotV2Service} from "./snapshot-v2-service.mjs";
import {createCharacterApi} from "./character-api.mjs";
import {createTelegramSessionService,createTelegramSessionStore} from "./telegram-session.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const opts={host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:2,prepare:false};
const a=postgres(opts),b=postgres(opts);
const hash=s=>createHash("sha256").update(s).digest("hex");
const subject=String(randomInt(10000000000,90000000000)),foreign=String(Number(subject)+1);
const statement="select clan_empire.read_atomic_snapshot_v2($1::text,$2::text) as snapshot";
async function query(role,sql,params=[]){
 return a.begin(async tx=>{
  await tx.unsafe("set local role "+role); // role always a literal below
  await tx.unsafe("set local statement_timeout='3s'");
  return Array.from(await tx.unsafe(sql,params));
 });
}
const verified=createTelegramSessionService({botToken:randomUUID(),allowSubject:s=>s===subject||s===foreign,
 store:createTelegramSessionStore(async(s,p)=>({rows:await query("clan_empire_runtime",s,p)}))});
const readV2=createSnapshotV2Service({verifySession:verified.verify,query:async(s,p)=>({rows:await query("clan_empire_snapshot_v2_runtime",s,p)})});
async function read(token,who=subject){
 return (await query("clan_empire_snapshot_v2_runtime",statement,[hash(token),who]))[0].snapshot;
}
async function issue(who){
 const proof=randomBytes(32).toString("base64url");
 const [r]=await a`select clan_empire.issue_telegram_session(${hash(proof)},${hash(randomUUID())},${who},extract(epoch from clock_timestamp())::bigint) as until`;
 assert.ok(r.until);return proof;
}
try{
 const [permissions]=await a`select
  has_function_privilege('clan_empire_snapshot_v2_runtime','clan_empire.read_atomic_snapshot_v2(text,text)','execute') as runtime,
  has_function_privilege('anon','clan_empire.read_atomic_snapshot_v2(text,text)','execute') as anon,
  has_function_privilege('authenticated','clan_empire.read_atomic_snapshot_v2(text,text)','execute') as authenticated,
  has_function_privilege('service_role','clan_empire.read_atomic_snapshot_v2(text,text)','execute') as service,
  has_function_privilege('clan_empire_snapshot_runtime','clan_empire.read_atomic_snapshot_v2(text,text)','execute') as v1,
  pg_has_role('clan_empire_login','clan_empire_snapshot_v2_owner','member') as owner_member,
  pg_has_role('clan_empire_login','clan_empire_snapshot_v2_runtime','member') as runtime_member,
  has_any_column_privilege('clan_empire_snapshot_v2_runtime','clan_empire.material_stock','select') as direct_read,
  has_any_column_privilege('clan_empire_snapshot_v2_owner','clan_empire.potion_stock','update') as write,
  has_table_privilege('clan_empire_snapshot_v2_owner','public."Members"','select') as hq`;
 assert.deepEqual(permissions,{runtime:true,anon:false,authenticated:false,service:false,v1:false,owner_member:false,runtime_member:false,direct_read:false,write:false,hq:false});
 // Audit every new relation plus existing character, session and HQ data.
 const roles=await a`select rolname,rolcanlogin,rolsuper,rolbypassrls,rolcreaterole,rolcreatedb,rolreplication from pg_roles where rolname in ('clan_empire_snapshot_v2_owner','clan_empire_snapshot_v2_runtime') order by rolname`;
 assert.equal(roles.length,2);
 for(const {rolname,...flags} of roles)assert.ok(Object.values(flags).every(x=>x===false),rolname);
 for(const relation of ["accounts","material_stock","potion_stock","daily_login_claims","characters","telegram_sessions","wallets","inventory_items","hunt_receipts","quest_claims","character_achievements"]){
  const [rights]=await a`select has_any_column_privilege('clan_empire_snapshot_v2_runtime',${"clan_empire."+relation},'select') as read,
   has_table_privilege('clan_empire_snapshot_v2_runtime',${"clan_empire."+relation},'insert,update,delete,truncate') as mutate,
   has_any_column_privilege('clan_empire_snapshot_v2_owner',${"clan_empire."+relation},'insert,update') as owner_mutate,
   has_table_privilege('clan_empire_snapshot_v2_owner',${"clan_empire."+relation},'delete,truncate') as owner_delete,
   (select relrowsecurity from pg_class where oid=to_regclass(${"clan_empire."+relation})) as rls`;
  assert.deepEqual(rights,{read:false,mutate:false,owner_mutate:false,owner_delete:false,rls:true},relation);
 }
 await assert.rejects(query("clan_empire_snapshot_v2_runtime","select * from clan_empire.material_stock"),/permission denied/i);
 await assert.rejects(query("clan_empire_snapshot_v2_runtime","select clan_empire.read_atomic_snapshot($1::text,$2::text)",["a".repeat(64),subject]),/permission denied/i);
 await assert.rejects(query("anon",statement,["a".repeat(64),subject]),/permission denied/i);
 const [{id}]=await a`select clan_empire.register_verified_identity('telegram',${subject},'CI snapshot v2','black') as id`;
 await a`select clan_empire.register_verified_identity('telegram',${foreign},'CI snapshot foreign','silver')`;
 const proof=await issue(subject),peer=await issue(subject),other=await issue(foreign);
 assert.equal(await read(proof,foreign),null);
 assert.equal(await read(randomBytes(32).toString("base64url")),null);
 const before=await read(proof);
 assert.deepEqual(before.materials,{});assert.deepEqual(before.potions,{});assert.equal(before.daily.lastClaim,null);
 assert.equal(before.wallet.gold,0);assert.deepEqual(before.questProgress,{daily:{hunts:0,wins:0},weekly:{hunts:0,wins:0},claimed:[]});assert.deepEqual(before.achievements,[]);
 // A single transaction changes four state domains; readers must see either the entire pre- or post-commit state.
 await b.begin(async tx=>{
  await tx`insert into clan_empire.material_stock(account_id,material_id,quantity) values(${id},'bone',4)`;
  await tx`insert into clan_empire.potion_stock(account_id,potion_id,quantity) values(${id},'health',2)`;
  await tx`select clan_empire.claim_daily_login(${id})`;
  await tx`update clan_empire.characters set total_xp=25 where account_id=${id}`;
  for(let i=0;i<3;i++)await tx`insert into clan_empire.hunt_receipts(account_id,request_id,enemy_id,result) values(${id},${randomUUID()},'forest_beast',jsonb_build_object('enemyId','forest_beast','victory',true))`;
  await tx`select clan_empire.claim_quest(${id},'daily_hunts')`;
  await tx`insert into clan_empire.character_achievements(account_id,achievement_id) values(${id},'first_win')`;
  const during=await read(peer);
  assert.deepEqual(during.materials,{});assert.deepEqual(during.potions,{});assert.equal(during.daily.lastClaim,null);
  assert.equal(during.wallet.gold,0);assert.equal(during.character.totalXp,0);assert.deepEqual(during.questProgress,before.questProgress);assert.deepEqual(during.achievements,[]);
 });
 const committed=await read(proof);
 assert.deepEqual(committed.materials,{bone:4});assert.deepEqual(committed.potions,{health:2});
 assert.deepEqual(committed.daily.lastClaim,{day:committed.daily.utcDay,step:1,gold:10});
 assert.equal(committed.wallet.gold,25);assert.equal(committed.character.totalXp,55);assert.deepEqual(committed.questProgress,{daily:{hunts:3,wins:3},weekly:{hunts:3,wins:3},claimed:["daily_hunts"]});assert.deepEqual(committed.achievements,["first_win"]);
 const origin="https://alpha.example.com";
 const api=createCharacterApi({service:{get:async()=>null,register:async()=>null},allowedOrigins:[origin],rateLimit:async()=>true,snapshotV2Service:readV2});
 const res=await api(new Request(origin+"/v1/snapshot/read-v2",{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({proof:peer})}),{rateKey:"local-v2"});
 assert.equal(res.status,200);assert.equal(res.headers.get("cache-control"),"no-store");
 const projected=(await res.json()).snapshot;assert.equal(projected.version,2);assert.equal(projected.wallet.gold,25);assert.equal(projected.quests[0].claimed,true);assert.deepEqual(projected.achievements,["first_win"]);
 assert.deepEqual(projected.materials,{hide:0,bone:4,fang:0,ore:0,essence:0});
 assert.deepEqual(projected.potions,{health:2,energy:0});
 const same=await read(peer);
 assert.deepEqual(same.materials,committed.materials);assert.deepEqual(same.potions,committed.potions);
 assert.deepEqual(same.daily,committed.daily);assert.equal(same.wallet.gold,25);
 const isolated=await read(other,foreign);
 assert.deepEqual(isolated.materials,{});assert.deepEqual(isolated.potions,{});assert.equal(isolated.daily.lastClaim,null);
 assert.equal(isolated.wallet.gold,0);assert.deepEqual(isolated.questProgress,before.questProgress);assert.deepEqual(isolated.achievements,[]);
 // Revocation and expiry must fail closed even when caller knows the subject.
 await a`update clan_empire.telegram_sessions set revoked_at=clock_timestamp() where token_hash=${hash(proof)}`;
 assert.equal(await read(proof),null);await assert.rejects(readV2(proof),/invalid_credentials/);assert.equal((await read(peer)).wallet.gold,25);
 // v1 is unchanged and carries no v2 fields.
 const [v1]=await query("clan_empire_snapshot_runtime","select clan_empire.read_atomic_snapshot($1::text,$2::text) as snapshot",[hash(peer),subject]);
 assert.equal(v1.snapshot.wallet.gold,25);assert.equal(Object.hasOwn(v1.snapshot,"materials"),false);
 console.log("Snapshot v2: restricted role, authenticated account binding, committed/uncommitted resources, daily, quest and achievement MVCC, revocation and unchanged v1 passed");
}finally{await a.end({timeout:5});await b.end({timeout:5});}

