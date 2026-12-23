// Disposable CI only, two independent connections and restricted v2 reader.
import assert from "node:assert/strict";
import {randomBytes,randomUUID,randomInt,createHash} from "node:crypto";
import postgres from "postgres";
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
 await assert.rejects(query("clan_empire_snapshot_v2_runtime","select * from clan_empire.material_stock"),/permission denied/i);
 await assert.rejects(query("anon",statement,["a".repeat(64),subject]),/permission denied/i);
 const [{id}]=await a`select clan_empire.register_verified_identity('telegram',${subject},'CI snapshot v2','black') as id`;
 await a`select clan_empire.register_verified_identity('telegram',${foreign},'CI snapshot foreign','silver')`;
 const proof=await issue(subject),peer=await issue(subject),other=await issue(foreign);
 assert.equal(await read(proof,foreign),null);
 assert.equal(await read(randomBytes(32).toString("base64url")),null);
 const before=await read(proof);
 assert.deepEqual(before.materials,{});assert.deepEqual(before.potions,{});assert.equal(before.daily.lastClaim,null);
 assert.equal(before.wallet.gold,0);
 // A single transaction changes four state domains; readers must see either the entire pre- or post-commit state.
 await b.begin(async tx=>{
  await tx`insert into clan_empire.material_stock(account_id,material_id,quantity) values(${id},'bone',4)`;
  await tx`insert into clan_empire.potion_stock(account_id,potion_id,quantity) values(${id},'health',2)`;
  await tx`select clan_empire.claim_daily_login(${id})`;
  await tx`update clan_empire.characters set total_xp=25 where account_id=${id}`;
  const during=await read(peer);
  assert.deepEqual(during.materials,{});assert.deepEqual(during.potions,{});assert.equal(during.daily.lastClaim,null);
  assert.equal(during.wallet.gold,0);assert.equal(during.character.totalXp,0);
 });
 const committed=await read(proof);
 assert.deepEqual(committed.materials,{bone:4});assert.deepEqual(committed.potions,{health:2});
 assert.deepEqual(committed.daily.lastClaim,{day:committed.daily.utcDay,step:1,gold:10});
 assert.equal(committed.wallet.gold,10);assert.equal(committed.character.totalXp,25);
 const same=await read(peer);
 assert.deepEqual(same.materials,committed.materials);assert.deepEqual(same.potions,committed.potions);
 assert.deepEqual(same.daily,committed.daily);assert.equal(same.wallet.gold,10);
 const isolated=await read(other,foreign);
 assert.deepEqual(isolated.materials,{});assert.deepEqual(isolated.potions,{});assert.equal(isolated.daily.lastClaim,null);
 assert.equal(isolated.wallet.gold,0);
 // Revocation and expiry must fail closed even when caller knows the subject.
 await a`update clan_empire.telegram_sessions set revoked_at=clock_timestamp() where token_hash=${hash(proof)}`;
 assert.equal(await read(proof),null);assert.equal((await read(peer)).wallet.gold,10);
 // v1 is unchanged and carries no v2 fields.
 const [v1]=await query("clan_empire_snapshot_runtime","select clan_empire.read_atomic_snapshot($1::text,$2::text) as snapshot",[hash(peer),subject]);
 assert.equal(v1.snapshot.wallet.gold,10);assert.equal(Object.hasOwn(v1.snapshot,"materials"),false);
 console.log("Snapshot v2: restricted role, authenticated account binding, committed/uncommitted resources and daily MVCC, revocation and unchanged v1 passed");
}finally{await a.end({timeout:5});await b.end({timeout:5});}
