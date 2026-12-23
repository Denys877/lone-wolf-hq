// Disposable PostgreSQL only. No hosted endpoints or credentials.
import assert from "node:assert/strict";
import {randomBytes,randomUUID,randomInt,createHash} from "node:crypto";
import {createGameRuntime} from "./runtime.mjs";
import {createPostgresDriver} from "./postgres-driver.mjs";
import postgres from "postgres";
import {createSnapshotService,SNAPSHOT_SQL} from "./snapshot-service.mjs";
import {createCharacterApi} from "./character-api.mjs";
import {createTelegramSessionService,createTelegramSessionStore} from "./telegram-session.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const opts={host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:2,prepare:false};
const a=postgres(opts),b=postgres(opts);
const hash=s=>createHash("sha256").update(s).digest("hex");
const origin="https://alpha.example.com";
const subject=String(randomInt(10000000000,90000000000));
async function roleQuery(role,statement,params){
 return a.begin(async tx=>{
  await tx.unsafe("set local role "+role); // role is a constant below, never caller data.
  return {rows:Array.from(await tx.unsafe(statement,params))};
 });
}
const sessions=createTelegramSessionService({botToken:randomUUID(),store:createTelegramSessionStore((s,p)=>roleQuery("clan_empire_runtime",s,p)),allowSubject:s=>s===subject||s===String(Number(subject)+1)});
const service=createSnapshotService({verifySession:sessions.verify,query:(s,p)=>roleQuery("clan_empire_snapshot_runtime",s,p)});
const handle=createCharacterApi({service:{get:async()=>null,register:async()=>null},allowedOrigins:[origin],rateLimit:async()=>true,snapshotService:service});
async function post(proof,extra={}){
 return handle(new Request(origin+"/v1/snapshot/read",{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({proof,...extra})}),{rateKey:"local"});
}
async function read(proof){
 const r=await post(proof);assert.equal(r.status,200);assert.equal(r.headers.get("cache-control"),"no-store");return (await r.json()).snapshot;
}
async function issue(player){
 const token=randomBytes(32).toString("base64url");
 const [r]=await a`select clan_empire.issue_telegram_session(${hash(token)},${hash(randomUUID())},${player},extract(epoch from clock_timestamp())::bigint) as until`;
 assert.ok(r.until);return token;
}
try{
 const [role]=await a`select rolcanlogin,rolbypassrls,rolsuper from pg_roles where rolname='clan_empire_snapshot_owner'`;
 assert.deepEqual(role,{rolcanlogin:false,rolbypassrls:false,rolsuper:false});
 const [permissions]=await a`select
  has_function_privilege('clan_empire_snapshot_runtime','clan_empire.read_atomic_snapshot(text,text)','execute') as runtime,
  has_function_privilege('anon','clan_empire.read_atomic_snapshot(text,text)','execute') as anon,
  has_function_privilege('authenticated','clan_empire.read_atomic_snapshot(text,text)','execute') as authenticated,
  has_function_privilege('service_role','clan_empire.read_atomic_snapshot(text,text)','execute') as service,
  has_function_privilege('clan_empire_runtime','clan_empire.read_atomic_snapshot(text,text)','execute') as existing,
  pg_has_role('clan_empire_login','clan_empire_snapshot_owner','member') as owner_member,
  pg_has_role('clan_empire_login','clan_empire_snapshot_runtime','member') as runtime_member,
  has_any_column_privilege('clan_empire_snapshot_runtime','clan_empire.characters','select') as direct_read,
  has_any_column_privilege('clan_empire_snapshot_owner','clan_empire.characters','update') as write,
  has_table_privilege('clan_empire_snapshot_owner','public."Members"','select') as hq`;
 assert.deepEqual(permissions,{runtime:true,anon:false,authenticated:false,service:false,existing:false,owner_member:false,runtime_member:false,direct_read:false,write:false,hq:false});
 await assert.rejects(roleQuery("clan_empire_snapshot_runtime","select * from clan_empire.characters",[]),/permission denied/i);
 await assert.rejects(roleQuery("anon",SNAPSHOT_SQL,["a".repeat(64),subject]),/permission denied/i);
 const [{id}]=await a`select clan_empire.register_verified_identity('telegram',${subject},'CI snapshot','black') as id`;
 const foreign=String(Number(subject)+1);
 await a`select clan_empire.register_verified_identity('telegram',${foreign},'CI foreign','silver')`;
 const token=await issue(subject),peer=await issue(subject),other=await issue(foreign);
 await a`select clan_empire.apply_wallet_event(${id},'ci:snapshot:fund',200,0)`;
 const initial=await read(token);
 assert.equal(initial.wallet.gold,200);assert.equal(initial.inventory.items.length,0);
 assert.equal((await read(other)).wallet.gold,0);
 assert.equal((await post(token,{subject:foreign})).status,400);
 const wrong=await roleQuery("clan_empire_snapshot_runtime",SNAPSHOT_SQL,[hash(token),foreign]);
 assert.equal(wrong.rows[0].snapshot,null);
 // Read during a live uncommitted purchase: the old state is returned
 // without waiting for the writer's character lock. Next read sees commit.
 await b.begin(async tx=>{
  await tx`select clan_empire.purchase_shop_item('telegram',${subject},'weapon_common',${randomUUID()})`;
  const during=await Promise.race([read(peer),new Promise((_,reject)=>{const t=setTimeout(()=>reject(Error("snapshot blocked by writer")),3000);t.unref();})]);
  assert.equal(during.wallet.gold,200);assert.equal(during.inventory.items.length,0);
 });
 const committed=await read(token);
 assert.equal(committed.wallet.gold,100);assert.equal(committed.inventory.items.length,1);
 const item=committed.inventory.items[0].id;
 const before=await read(peer);
 await b.begin(async tx=>{
  await tx`update clan_empire.inventory_items set equipped=true,upgrade_rank=2 where id=${item} and account_id=${id}`;
  const old=await read(token);
  assert.deepEqual(old.inventory,before.inventory);assert.equal(old.wallet.gold,100);
 });
 const newest=await read(peer);
 assert.equal(newest.inventory.items[0].equipped,true);assert.equal(newest.inventory.items[0].upgrade,2);
 assert.ok(newest.inventory.stats.strength>committed.inventory.stats.strength);
 assert.equal(newest.wallet.gold,100);assert.equal((await read(other)).inventory.items.length,0);
 // Time is read-only: energy displayed after regeneration but stored unchanged.
 await a`update clan_empire.characters set energy=50,energy_at=clock_timestamp()-interval '6 minutes',health=0,health_at=clock_timestamp()-interval '90 seconds' where account_id=${id}`;
 const restored=await read(token);assert.equal(restored.character.energy,51);assert.equal(restored.character.health,1);
 assert.deepEqual((await a`select energy,health::int from clan_empire.characters where account_id=${id}`)[0],{energy:50,health:0});
 await sessions.logout(token);
 assert.equal((await post(token)).status,401);assert.equal((await read(peer)).wallet.gold,100);
 assert.equal((await roleQuery("clan_empire_snapshot_runtime",SNAPSHOT_SQL,[hash(token),subject])).rows[0].snapshot,null);
 // Wire the actual runtime and driver on a disposable login only; no edge route.
 await a.unsafe("grant clan_empire_snapshot_runtime to clan_empire_login");
 const driver=createPostgresDriver({host:"127.0.0.1",port,database:"empire_ci",user:"clan_empire_login",password:"ci-driver-only",localTest:true,enableSnapshot:true});
 try{
  const args={query:driver.query,botToken:randomUUID(),rateSecret:randomUUID(),allowedOrigins:[origin],allowSubject:s=>s===subject};
  const disabled=await createGameRuntime(args);
  const request=()=>new Request(origin+"/v1/snapshot/read",{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({proof:peer})});
  assert.equal((await disabled(request(),{rateKey:"snapshot-disabled"})).status,404);
  const runtime=await createGameRuntime({...args,snapshotQuery:driver.snapshotQuery});
  const response=await runtime(request(),{rateKey:"snapshot-ci"});
  assert.equal(response.status,200);
  assert.equal((await response.json()).snapshot.wallet.gold,100);
  await assert.rejects(driver.snapshotQuery("select * from clan_empire.characters",[]),/unexpected_snapshot_sql/);
  assert.throws(()=>createPostgresDriver({host:"db.example.com",user:"clan_empire_login",password:"test",ca:"-----BEGIN CERTIFICATE-----",enableSnapshot:true}),/snapshot_local_test_only/);
 }finally{await driver.close();await a.unsafe("revoke clan_empire_snapshot_runtime from clan_empire_login");}
 console.log("Atomic snapshot API: least privilege, session binding/revocation, purchase/equipment MVCC, energy and account isolation passed");
}finally{await a.end({timeout:5});await b.end({timeout:5});}
