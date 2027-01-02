// Disposable GitHub Actions only. Owner resembles a managed PostgreSQL login,
// not postgres/superuser. Never accepts connection URLs or remote coordinates.
import {progression,DEFAULT_RULES} from "./rules.mjs";
import assert from "node:assert/strict";
import {createHmac,randomUUID,randomBytes} from "node:crypto";
import {once} from "node:events";
import {execFileSync} from "node:child_process";
import {readFile} from "node:fs/promises";
import postgres from "postgres";
import {provisionRenderAlpha} from "./render-alpha-provision.mjs";
import {applyPotionUpgrade} from "./render-alpha-potions-upgrade.mjs";
import {giftOrder,giveGift} from "./render-alpha-gift.mjs";
import {applyAlphaUpgrade,loadMigration,MIGRATIONS} from "./render-alpha-upgrade.mjs";
import {SESSION_SQL} from "./telegram-session.mjs";
import {createReferral} from "./invites.mjs";
import {createRenderAlphaDriver} from "./closed-alpha-driver.mjs";
import {createClosedAlpha} from "./closed-alpha.mjs";
import {createRenderAlphaServer} from "./render-alpha.mjs";
import {HUNT_WINS_SQL,WILD_STATE_SQL,LAIR_STATE_SQL} from "./snapshot-v2-service.mjs";
import {createBattleProbe,createBossProbe,createWildProbe,createLairProbe,createMapProbe,createStrikeProbe,createWorldBossProbe,createClanProbe,createClanWorkProbe,createClanPerkProbe,createGuardProbe,createFortProbe,createPlayerProbe,createInviteProbe,createInviterProbe,createCircleProbe,createHeroProbe,createLooksProbe,createFireProbe,createQuestProbe,createYardProbe,createPriceProbe,auditRenderRuntime,createRenderAlphaIngress} from "./render-alpha-runtime.mjs";
import {STORIES,GIFTS,PICKS} from "../../release/clan-empire-preview/guest.mjs";
import {TALES,wishes} from "../../release/clan-empire-preview/flame.mjs";
import {DISTRICT_SQL} from "./lair/map.mjs";
import {homeClash} from "../../release/clan-empire-preview/map-rules.mjs";
import {placesAt,goneAt,canLive,tooClose,bossRound as roundAt} from "../../release/clan-empire-preview/map-world.mjs";
import {createAccess,inviteCode,PLAYERS_SQL} from "./access.mjs";
import {createGameEntry} from "../../release/clan-empire-preview/game-entry.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(process.env.GITHUB_ACTIONS!=="true"||!Number.isInteger(port)||port<1||port>65535)throw Error("disposable_ci_only");
const combined=process.env.ALPHA_REHEARSAL_MODE==="combined";
const upgrade=combined||process.env.ALPHA_REHEARSAL_MODE==="upgrade";
const previous=upgrade?await import("../../previous-render-alpha/server/clan-empire/render-alpha-provision.mjs"):null;
const previousRuntime=upgrade?await import("../../previous-render-alpha/server/clan-empire/render-alpha-runtime.mjs"):null;
const provision=previous?.provisionRenderAlpha??provisionRenderAlpha;
// The corner of the district where the first lairs of this test settle.
const mapOf=e=>e.v04.map("0.0.99.99:all");
// The server remembers a district for four seconds; rows changed by hand show up after that.
const forgotten=()=>new Promise(r=>setTimeout(r,4100));
const connect=(username,password,database="empire_alpha_test")=>postgres({host:"127.0.0.1",port,database,username,password,ssl:false,max:4,prepare:false,onnotice(){}});
// All backup, restore, and mutation commands below are confined to the ephemeral
// GitHub Actions service container, and only the checked-in migration is applied.
function docker(...args){
 const container=process.env.PG_CONTAINER;
 if(!upgrade||! /^[0-9a-f]{64}$/.test(container??""))throw Error("disposable_ci_container_only");
 return execFileSync("docker",["exec",container,...args],{stdio:["ignore","pipe","pipe"]});
}
async function fingerprint(sql){
 const tables=await sql.unsafe("select tablename from pg_catalog.pg_tables where schemaname='clan_empire' order by tablename");
 assert.equal(tables.length,29);
 const result={};
 for(const {tablename} of tables){
  assert.match(tablename,/^[a-z][a-z0-9_]*$/);
  const [row]=await sql.unsafe(`select count(*)::int as n,md5(coalesce(string_agg(to_jsonb(t)::text,E'\\n' order by to_jsonb(t)::text),'')) as hash from clan_empire.${tablename} t`);
  result[tablename]=row;
 }
 return result;
}
async function migrateExistingAlpha(owner,runtime){
 const before=await fingerprint(owner);
 assert.equal(before.accounts.n,2);assert.equal(before.characters.n,2);assert.equal(before.training_receipts.n,1);
 docker("pg_dump","-U","postgres","-Fc","-f","/tmp/empire-alpha-before.dump","empire_alpha_test");
 docker("createdb","-U","postgres","-O","empire_alpha_owner","empire_alpha_restore");
 docker("pg_restore","-U","postgres","--exit-on-error","-d","empire_alpha_restore","/tmp/empire-alpha-before.dump");
 const restored=connect("empire_alpha_owner","local-owner-only","empire_alpha_restore");
 try{assert.deepEqual(await fingerprint(restored),before);}finally{await restored.end({timeout:5});}
 console.log("PASS logical backup and independent restore of 29 tables with existing two-player progress.");
 const sql=await readFile(new URL("./render-alpha-potions-upgrade.sql",import.meta.url),"utf8");
 const container=process.env.PG_CONTAINER;
 const apply=(database="empire_alpha_test")=>execFileSync("docker",["exec","-i","-e","PGPASSWORD=local-owner-only",container,"psql","-X","-h","127.0.0.1","-U","empire_alpha_owner","-d",database,"-v","ON_ERROR_STOP=1"],{input:sql,stdio:["pipe","pipe","pipe"]});
 assert.throws(()=>apply("empire_alpha_restore"));
 assert.deepEqual(await fingerprint(owner),before);
 assert.equal(await applyPotionUpgrade(owner),true);
 assert.deepEqual(await fingerprint(owner),before);
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);
 assert.throws(()=>apply());
 assert.deepEqual(await fingerprint(owner),before);
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);
 console.log("PASS exact existing Render owner upgrade; all original data unchanged; repeated upgrade refused; runtime audit passed.");
}
const owner=connect("empire_alpha_owner","local-owner-only"),password=randomBytes(32).toString("hex");
const config={sql:owner,runtimePassword:password,confirmed:true};
let runtime,server;
const extraServers=[];
const origin="https://fixture.onrender.com",token=randomUUID(),allowedIds=["12345678901","12345678902"];
function proof(id,start){
 const fields={...(start?{start_param:start}:{}),auth_date:String(Math.floor(Date.now()/1000)),query_id:randomUUID(),user:JSON.stringify({id:Number(id),first_name:"CI"})};
 const check=Object.keys(fields).sort().map(k=>k+"="+fields[k]).join("\n");
 const secret=createHmac("sha256","WebAppData").update(token).digest();
 return new URLSearchParams({...fields,hash:createHmac("sha256",secret).update(check).digest("hex")}).toString();
}
try{
 await owner.unsafe('create table public."Members"(id int)');
 await assert.rejects(provision(config),/unsafe_or_nonempty_render_database/);
 await owner.unsafe('drop table public."Members"');
 assert.deepEqual(await provision(config),{installed:true,migrations:40,accounts:0,templates:45});
 await assert.rejects(provision(config),/unsafe_or_nonempty_render_database/);
 runtime=connect("render_alpha_login",password);
 await assert.rejects(runtime.unsafe("select * from clan_empire.characters"),{code:"42501"});
 await assert.rejects(runtime.begin(tx=>tx.unsafe("set local role empire_alpha_owner")),{code:"42501"});
 const audit=previousRuntime?.auditRenderRuntime??auditRenderRuntime;
 assert.equal(await audit(runtime,{requireTls:false}),true);
 if(upgrade)await assert.rejects(auditRenderRuntime(runtime,{requireTls:false}),/runtime_audit_failed/);
 await assert.rejects(audit(runtime),/runtime_audit_failed/);
 await owner.unsafe('create table public."Members"(id int)');
 await assert.rejects(audit(runtime,{requireTls:false}),/runtime_audit_failed/);
 await owner.unsafe('drop table public."Members"');
 const driver=createRenderAlphaDriver({sql:runtime,loginRole:"render_alpha_login",database:"empire_alpha_test"});
 let saleReady=false;const rung=[];
 const gateway=async()=>{
 const handle=createClosedAlpha({post:async(...m)=>{rung.push(m);},enabled:true,botToken:token,origin,...driver,salesAvailable:async()=>saleReady,battlesAvailable:createBattleProbe(runtime),bossesAvailable:createBossProbe(runtime),wildsAvailable:createWildProbe(runtime),lairsAvailable:createLairProbe(runtime),mapAvailable:createMapProbe(runtime),strikesAvailable:createStrikeProbe(runtime),worldBossAvailable:createWorldBossProbe(runtime),clansAvailable:createClanProbe(runtime),clanWorkAvailable:createClanWorkProbe(runtime),clanPerksAvailable:createClanPerkProbe(runtime),guardsAvailable:createGuardProbe(runtime),fortsAvailable:createFortProbe(runtime),playersAvailable:createPlayerProbe(runtime),invitesAvailable:createInviteProbe(runtime),inviterAvailable:createInviterProbe(runtime),circlesAvailable:createCircleProbe(runtime),heroAvailable:createHeroProbe(runtime),fireAvailable:createFireProbe(runtime),questsAvailable:createQuestProbe(runtime),yardsAvailable:createYardProbe(runtime),pricesAvailable:createPriceProbe(runtime),invite:inviteCode("ci-secret"),extended:true,random:()=>0,rateSecret:randomUUID(),allowSubject:s=>allowedIds.includes(s)});
 const ingress=createRenderAlphaIngress({handle,origin,botToken:token,allowSubject:s=>allowedIds.includes(s),roleQuery:driver.roleQuery,refer:createReferral({roleQuery:driver.roleQuery,available:createInviteProbe(runtime)})});
 const next=createRenderAlphaServer({enabled:true,origin,handle:ingress,deriveRateKey:()=> "authenticated-ingress"});
 next.listen(0,"127.0.0.1");await once(next,"listening");
 return next;
 };
 server=await gateway();
 let local="http://127.0.0.1:"+server.address().port;
 const launch=async(id,name,form,start)=>{
  const entry=createGameEntry({apiOrigin:origin,getTelegramProof:()=>proof(id,start),enableV04:true,enableTraining:true,enableAtomicSnapshotV2:true,onState(){},
   fetchImpl:(url,options)=>fetch(local+new URL(url).pathname,{...options,headers:{...options.headers,origin}})});
  await entry.enter();
  if(name){assert.equal(entry.getState().phase,"new",JSON.stringify(entry.getState()));await entry.register(name,form);}
  assert.equal(entry.getState().phase,"ready",JSON.stringify(entry.getState()));
  return entry;
 };
 const a=await launch(allowedIds[0],"Wolf CI","black"),b=await launch(allowedIds[0]),other=await launch(allowedIds[1],"Silver CI","silver");
 // Two devices of one player count once; another player adds one.
 assert.deepEqual([(await a.v04.online()).online,(await b.v04.online()).online,(await other.v04.online()).online],[1,1,2]);
 console.log("PASS online counter: one player on two devices counts once, another player adds one.");
 // Not in the backup rehearsal, which expects exactly two players.
 // The invite link on the real database: a stranger is refused, the link lets
 // them create a wolf, and afterwards they return without it.
 if(!upgrade){
  const code=inviteCode("ci-secret"),blocked=new Set();let seats=50;
  const access=()=>createAccess({listed:()=>false,blocked:x=>blocked.has(x),invite:code,limit:seats,roleQuery:driver.roleQuery,countPlayers:async()=>(await runtime.unsafe(PLAYERS_SQL))[0]?.players});
  const open=async()=>{
   const g=access(),handle=createClosedAlpha({enabled:true,botToken:token,origin,...driver,rateSecret:randomBytes(32).toString("hex"),extended:true,invite:code,allowSubject:g.allow});
   const s=createRenderAlphaServer({enabled:true,origin,handle:createRenderAlphaIngress({handle,origin,botToken:token,allowSubject:g.allow,admit:g.admit,roleQuery:driver.roleQuery}),deriveRateKey:()=>"authenticated-ingress"});
   s.listen(0,"127.0.0.1");await once(s,"listening");extraServers.push(s);return "http://127.0.0.1:"+s.address().port;
  };
  const go=async(base,id,start)=>{
   let refusal=null;
   const e=createGameEntry({apiOrigin:origin,getTelegramProof:()=>proof(id,start),enableV04:true,enableTraining:true,enableAtomicSnapshotV2:true,onState(){},fetchImpl:async(u,o)=>{
    const r=await fetch(base+new URL(u).pathname,{...o,headers:{...o.headers,origin}});if(r.status===401)refusal=(await r.clone().json()).reason;return r;}});
   await e.enter();return {e,phase:e.getState().phase,refusal};
  };
  let base=await open();const guest="12345678955";
  assert.equal((await go(base,guest)).refusal,"INVITE");assert.equal((await go(base,guest,"wrong")).refusal,"INVITE");
  const g=await go(base,guest,code);assert.equal(g.phase,"new");await g.e.register("Guest CI","black");
  assert.deepEqual(await g.e.v04.online(),{online:1,invite:code});
  base=await open();assert.equal((await go(base,guest)).phase,"ready");
  blocked.add(guest);assert.equal((await go(base,guest,code)).refusal,"INVITE");blocked.clear();
  let players=0;for(let i=0;i<40&&players<3;i++){players=(await runtime.unsafe(PLAYERS_SQL))[0].players;if(players<3)await new Promise(r=>setTimeout(r,250));}
  assert.equal(players,3);
  seats=3;base=await open();assert.equal((await go(base,"12345678956",code)).refusal,"FULL");
  seats=4;base=await open();assert.equal((await go(base,"12345678956",code)).phase,"new");
  await owner.unsafe("delete from clan_empire.rate_windows");
  console.log("PASS invite link: stranger refused, friend creates a wolf and returns without the link, block and seat limit hold.");
 }
 const initial=await a.readSnapshot(),otherInitial=await other.readSnapshot();
 assert.equal(initial.version,2);assert.equal(initial.character.gameId,(await b.readSnapshot()).character.gameId);
 const requestId=randomUUID();
 const result=await Promise.all([a.training.train(requestId),b.training.train(requestId)]);
 assert.deepEqual(result[0],result[1]);assert.equal(result[0].xp,5);
 const after=await a.readSnapshot(),second=await b.readSnapshot(),foreign=await other.readSnapshot();
 assert.equal(after.character.totalXp,initial.character.totalXp+5);
 assert.equal(second.character.totalXp,after.character.totalXp);
 assert.equal(foreign.character.totalXp,otherInitial.character.totalXp);
 const [receipt]=await owner.unsafe("select count(*)::int as n from clan_empire.training_receipts");
 assert.equal(receipt.n,1);
 // Actual gateway, two authenticated sessions for one account, and a foreign account. 
 const [account]=await owner.unsafe("select account_id from clan_empire.identities where provider='telegram' and subject=$1",[allowedIds[0]]);
 await owner.unsafe("select clan_empire.apply_wallet_event($1::uuid,'ci:potion:seed',300,0)",[account.account_id]);
 await owner.unsafe("update clan_empire.characters set health=20,energy=20,health_at=clock_timestamp(),energy_at=clock_timestamp() where account_id=$1",[account.account_id]);
 if(combined){
  // The exact one-command upgrade used on Render, from the deployed schema.
  const names=["potions","sale","battle","bosses","wilds","lair","map","strikes","world-boss","clans","friends","referrals","inviter","welcome","raid-loot","circles","hero","memories","looks","quests","yard","prices","marked","forts","district","clan-levels","clan-work","guards","burning","clan-hosts","market","forge","sets","npc","remedies","curve"],before=await fingerprint(owner);
  await assert.rejects(applyAlphaUpgrade(owner,{beforeCommit:async(tx,applied)=>{assert.deepEqual(applied,names);throw Error("stop_before_commit");}}),/stop_before_commit/);
  assert.deepEqual(await fingerprint(owner),before);
  assert.equal(await previousRuntime.auditRenderRuntime(runtime,{requireTls:false}),true);
  await assert.rejects(applyAlphaUpgrade(owner,{beforeCommit:async()=>{throw Error("player_data_changed");}}),/player_data_changed/);
  await assert.rejects(applyAlphaUpgrade(runtime),/wrong_database_identity/);
  assert.deepEqual(await applyAlphaUpgrade(owner),names);
  assert.deepEqual(await applyAlphaUpgrade(owner),[]);
  assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);
  saleReady=true;
  await owner.unsafe("delete from clan_empire.rate_windows");
  const now=await a.readSnapshot();
  assert.equal(now.character.gameId,initial.character.gameId);assert.equal(now.character.totalXp,after.character.totalXp);
  assert.equal(now.wilds.run,null);assert.deepEqual(now.lair,{founded:false,clans:true});assert.deepEqual((await other.readSnapshot()).character.gameId,otherInitial.character.gameId);
  assert.equal((await a.v04.potion("health","buy",randomUUID())).stock,1);
  console.log("PASS one-command upgrade from the deployed schema: rollback leaves the old server working, sixteen migrations commit together, repeat changes nothing, players keep their progress.");
  await runtime.end({timeout:5});await owner.end({timeout:5});server.closeAllConnections();server.close();process.exit(0);
 }
 if(upgrade){
  // Migrate only after both pre-existing players and training data are persisted.
  await migrateExistingAlpha(owner,runtime);
  assert.equal((await a.readSnapshot()).character.gameId,initial.character.gameId);
  assert.equal((await a.readSnapshot()).character.totalXp,after.character.totalXp);
  // Refresh only fixture clocks, so a slow backup runner cannot add regen ticks
  // to the deterministic potion effect assertions below.
  await owner.unsafe("update clan_empire.characters set health_at=clock_timestamp(),energy_at=clock_timestamp() where account_id=$1",[account.account_id]);
 }
 for(const [id,price,value] of [["health",100,70],["energy",200,70]]){
  const before=await a.readSnapshot(),buyId=randomUUID();
  const buys=await Promise.all([a.v04.potion(id,"buy",buyId),b.v04.potion(id,"buy",buyId)]);
  assert.deepEqual(buys[0],buys[1]);assert.equal(buys[0].stock,1);assert.equal(buys[0].wallet.gold,before.wallet.gold-price);
  const useId=randomUUID();
  const uses=await Promise.all([a.v04.potion(id,"use",useId),b.v04.potion(id,"use",useId)]);
  assert.deepEqual(uses[0],uses[1]);assert.equal(uses[0][id],value);assert.equal(uses[0].stock,0);
  assert.equal((await a.readSnapshot()).potions[id],0);
 }
 assert.deepEqual((await other.readSnapshot()).potions,otherInitial.potions);
 // Bag sale: the owner migration, then concurrent sales through the real gateway.
 const unthrottle=()=>owner.unsafe("delete from clan_empire.rate_windows");
 await unthrottle();
 const sale=(await readFile(new URL("./render-alpha-sale.sql",import.meta.url),"utf8")).replace(/^begin;$/m,"").replace(/^commit;$/m,"");
 await owner.begin(tx=>tx.unsafe(sale).simple());
 saleReady=true;
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);
 await owner.unsafe("select clan_empire.apply_wallet_event($1::uuid,'ci:sale:seed',300,0)",[account.account_id]);
 const purchaseId=randomUUID(),former=await a.shop.catalog();assert.deepEqual([former[0].gold,former[0].saleGold],[100,25]);
 assert.equal((await a.shop.purchase("helmet_common",purchaseId)).goldPaid,100);await a.shop.purchase("armor_common",randomUUID());
 const owned=(await a.readSnapshot()).inventory.items,idOf=template=>owned.find(i=>i.templateId===template).id;
 const bought=idOf("helmet_common"),kept=idOf("armor_common");
 await a.inventory.change(kept,"equip");
 const held=await a.readSnapshot(),foreignBefore=await other.readSnapshot();
 await unthrottle();
 const refused=e=>{assert.ok(!["rate_limited","authentication_required"].includes(e.message),e.message);return true;};
 await assert.rejects(other.inventory.change(bought,"sell"),refused);
 await assert.rejects(a.inventory.change(kept,"sell"),refused);
 assert.equal((await a.readSnapshot()).wallet.gold,held.wallet.gold);
 await unthrottle();
 const sales=await Promise.allSettled([a.inventory.change(bought,"sell"),b.inventory.change(bought,"sell")]);
 assert.deepEqual(sales.map(r=>r.status).sort(),["fulfilled","rejected"],JSON.stringify(sales.map(r=>r.reason?.message)));
 await unthrottle();
 const sold=await a.readSnapshot();
 assert.equal(sold.wallet.gold,held.wallet.gold+25);
 assert.deepEqual(sold.inventory.items.map(i=>i.id),held.inventory.items.map(i=>i.id).filter(id=>id!==bought));
 await assert.rejects(a.inventory.change(bought,"equip"),refused);
 // Replaying the original purchase returns its receipt without a refund or a new item.
 await a.shop.purchase("helmet_common",purchaseId);
 const replayed=await a.readSnapshot();
 assert.equal(replayed.wallet.gold,sold.wallet.gold);assert.deepEqual(replayed.inventory.items,sold.inventory.items);
 assert.deepEqual((await other.readSnapshot()).wallet,foreignBefore.wallet);
 console.log("PASS bag sale migration: one credit for concurrent sales, no foreign or equipped sale, replay-safe purchase, runtime audit.");
 await unthrottle();
 // Battle save: same rows before and after, then a fight across a server restart.
 const rowsBefore=await owner.unsafe("select to_jsonb(c) as row from clan_empire.characters c order by account_id");
 const battleSql=(await readFile(new URL("./render-alpha-battle.sql",import.meta.url),"utf8")).replace(/^begin;$/m,"").replace(/^commit;$/m,"");
 await owner.begin(tx=>tx.unsafe(battleSql).simple());
 assert.deepEqual((await owner.unsafe("select to_jsonb(c)-'active_hunt' as row from clan_empire.characters c order by account_id")).map(r=>r.row),rowsBefore.map(r=>r.row));
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);
 await owner.unsafe("update clan_empire.characters set health=100,energy=100,health_at=clock_timestamp(),energy_at=clock_timestamp() where account_id=$1",[account.account_id]);
 await a.v04.potion("health","buy",randomUUID());
 const fightId=randomUUID(),opening=await a.hunt.resolve("forest_beast:0:1",fightId);
 assert.equal(opening.ongoing,true);
 extraServers.push(server);server=await gateway();local="http://127.0.0.1:"+server.address().port;
 await unthrottle();
 assert.deepEqual(await b.hunt.resolve("forest_beast:0:1",randomUUID()),opening);
 await assert.rejects(a.v04.potion("health","use",randomUUID()),refused);
 assert.equal((await other.readSnapshot()).character.gameId,otherInitial.character.gameId);
 const retreat=await a.hunt.resolve("forest_beast:3:2:"+fightId,randomUUID());
 assert.equal(retreat.escaped,true);
 const [ended]=await owner.unsafe("select active_hunt,(select count(*)::int from clan_empire.hunt_receipts where account_id=$1) as receipts from clan_empire.characters where account_id=$1",[account.account_id]);
 assert.equal(ended.active_hunt,null);assert.equal(ended.receipts,1);
 await unthrottle();
 console.log("PASS battle save migration: rows unchanged, a fight survives a server restart, one receipt, no potion mid-fight.");
 // Bosses: refused before the owner migration, then settled once through the gateway.
 await owner.unsafe("update clan_empire.characters set total_xp=30000,health=300,energy=100,health_at=clock_timestamp(),energy_at=clock_timestamp() where account_id=$1",[account.account_id]);
 assert.equal((await a.readSnapshot()).bosses,undefined);
 await assert.rejects(a.hunt.resolve("forest_guardian:0:1",randomUUID()),/hunt_unavailable/);
 const receiptsBefore=await owner.unsafe("select to_jsonb(h) as row from clan_empire.hunt_receipts h order by request_id");
 const bossSql=(await readFile(new URL("./render-alpha-bosses.sql",import.meta.url),"utf8")).replace(/^begin;$/m,"").replace(/^commit;$/m,"");
 await owner.begin(tx=>tx.unsafe(bossSql).simple());
 await assert.rejects(owner.begin(tx=>tx.unsafe(bossSql).simple()));
 assert.deepEqual(await owner.unsafe("select to_jsonb(h) as row from clan_empire.hunt_receipts h order by request_id"),receiptsBefore);
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);
 await assert.rejects(runtime.unsafe("select clan_empire.read_hunt_wins_v1('x','1')"),{code:"42501"});
 const [forged]=(await driver.roleQuery("clan_empire_snapshot_v2_runtime",HUNT_WINS_SQL,["0".repeat(64),allowedIds[0]])).rows;
 assert.equal(forged.wins,null);
 await unthrottle();
 const beforeBoss=await a.readSnapshot();
 assert.equal(beforeBoss.bosses.forest_guardian,0);
 const bossFight=randomUUID();
 let bossRound=await a.hunt.resolve("forest_guardian:0:1",bossFight),bossTurn=1,finalId,finalCommand;
 assert.equal(bossRound.enemyMax,200);
 while(bossRound.ongoing){
  finalId=randomUUID();finalCommand="forest_guardian:"+(bossRound.intent==="rush"?1:bossRound.intent==="open"?2:0)+":"+(++bossTurn)+":"+bossFight;
  // Both devices press at once: the same round is played only once.
  const [x,y]=await Promise.all([a.hunt.resolve(finalCommand,finalId),b.hunt.resolve(finalCommand,randomUUID())]);
  assert.deepEqual(x,y);bossRound=x;
 }
 assert.equal(bossRound.victory,true);
 await a.hunt.resolve(finalCommand,finalId);
 await unthrottle();
 const afterBoss=await b.readSnapshot();
 assert.equal(afterBoss.bosses.forest_guardian,1);
 assert.equal(afterBoss.wallet.gold,beforeBoss.wallet.gold+45);
 // The dark moon may add one more, and then the answer says so.
 assert.equal(bossRound.materials.essence,bossRound.moon?2:1);assert.equal(afterBoss.materials.essence,beforeBoss.materials.essence+bossRound.materials.essence);
 assert.equal(afterBoss.character.totalXp,beforeBoss.character.totalXp+90);
 assert.equal(afterBoss.character.energy,beforeBoss.character.energy-20);
 assert.equal((await other.readSnapshot()).bosses.forest_guardian,0);
 const [chronicle]=await owner.unsafe("select count(*)::int as n from clan_empire.character_chronicle where event_type='boss_win' and details->>'bossId'='forest_guardian'");
 assert.equal(chronicle.n,1);
 await owner.unsafe("update clan_empire.characters set total_xp=$2,health=100 where account_id=$1",[account.account_id,after.character.totalXp]);
 await unthrottle();
 console.log("PASS boss migration: receipts unchanged, refused before and settled once after, trophies per account, runtime audit.");
 // Wild hunts: hidden before the owner migration, then one settled hunt per account.
 await owner.unsafe("update clan_empire.characters set total_xp=30000,health=300,energy=100,health_at=clock_timestamp(),energy_at=clock_timestamp() where account_id=$1",[account.account_id]);
 assert.equal((await a.readSnapshot()).wilds,undefined);
 await assert.rejects(a.hunt.resolve("wild:start:1",randomUUID()),/hunt_unavailable/);
 const wildBefore=await owner.unsafe("select to_jsonb(c) as row,(select jsonb_agg(m order by m.account_id,m.material_id) from clan_empire.material_stock m) as stock from clan_empire.characters c order by account_id");
 const wildSql=(await readFile(new URL("./render-alpha-wilds.sql",import.meta.url),"utf8")).replace(/^begin;$/m,"").replace(/^commit;$/m,"");
 await owner.begin(tx=>tx.unsafe(wildSql).simple());
 await assert.rejects(owner.begin(tx=>tx.unsafe(wildSql).simple()));
 assert.deepEqual(await owner.unsafe("select to_jsonb(c)-'wild_state' as row,(select jsonb_agg(m order by m.account_id,m.material_id) from clan_empire.material_stock m) as stock from clan_empire.characters c order by account_id"),wildBefore);
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);
 await assert.rejects(runtime.unsafe("select clan_empire.read_wild_state_v1('x','1')"),{code:"42501"});
 const [forgedState]=(await driver.roleQuery("clan_empire_snapshot_v2_runtime",WILD_STATE_SQL,["0".repeat(64),allowedIds[0]])).rows;
 assert.equal(forgedState.state,null);
 await unthrottle();
 const beforeWild=await a.readSnapshot();
 assert.deepEqual([beforeWild.wilds.xp,beforeWild.wilds.run,beforeWild.materials.meat],[0,null,0]);
 const wildId=randomUUID(),found=await a.hunt.resolve("wild:start:1",wildId);
 assert.equal(found.run,wildId);
 // Another device joins the same trail. Classic hunts and potions wait.
 assert.equal((await b.hunt.resolve("wild:start:2",randomUUID())).run,wildId);
 assert.equal((await b.readSnapshot()).wilds.run.run,wildId);
 await assert.rejects(a.hunt.resolve("forest_beast:0:1",randomUUID()),/hunt_unavailable/);
 let wildRun=found,wildRequest,wildCommand;
 while(wildRun.ongoing){
  wildRequest=randomUUID();
  wildCommand="wild:"+(wildRun.phase==="fight"?"move:"+(wildRun.fight.intent==="flee"&&wildRun.fight.traps?"trap":"strike"):"choose:0")+":"+wildRun.step+":"+wildId;
  // Both devices press at once: the hunt advances exactly one step.
  const [x,y]=await Promise.all([a.hunt.resolve(wildCommand,wildRequest),b.hunt.resolve(wildCommand,randomUUID())]);
  assert.deepEqual(x,y);wildRun=x;await unthrottle();
 }
 // With this fixed random source the first scenario is a won hare hunt.
 assert.equal(wildRun.outcome,"win");
 await a.hunt.resolve(wildCommand,wildRequest);
 const afterWild=await b.readSnapshot();
 assert.equal(afterWild.wilds.run,null);assert.equal(afterWild.wilds.species,1);assert.equal(afterWild.wilds.xp,5);
 assert.equal(afterWild.wallet.gold,beforeWild.wallet.gold+wildRun.reward.gold);
 assert.equal(afterWild.character.totalXp,beforeWild.character.totalXp+wildRun.xp);
 assert.equal(afterWild.character.energy,beforeWild.character.energy-10);
 assert.equal(afterWild.materials.meat,wildRun.materials.meat);
 assert.equal((await other.readSnapshot()).wilds.xp,0);
 const [wildRows]=await owner.unsafe("select (select count(*)::int from clan_empire.hunt_receipts where request_id=$1) as receipts,(select count(*)::int from clan_empire.character_chronicle where event_key=$2) as chronicle",[wildId,"hunt:"+wildId]);
 assert.deepEqual({...wildRows},{receipts:1,chronicle:1});
 // Camp supplies are spent once, even when the answer is lost.
 await owner.unsafe("update clan_empire.material_stock set quantity=5 where account_id=$1 and material_id='meat'",[account.account_id]);
 await owner.unsafe("update clan_empire.characters set health=50,health_at=clock_timestamp() where account_id=$1",[account.account_id]);
 const mealId=randomUUID(),meal=await a.hunt.resolve("wild:camp:cook",mealId);
 assert.deepEqual(await a.hunt.resolve("wild:camp:cook",mealId),meal);
 const fed=await a.readSnapshot();
 assert.equal(fed.materials.meat,0);assert.equal(fed.character.health,50+meal.healed);
 await assert.rejects(a.hunt.resolve("wild:camp:cook",randomUUID()),/hunt_unavailable/);
 await owner.unsafe("update clan_empire.characters set total_xp=$2,health=100 where account_id=$1",[account.account_id,after.character.totalXp]);
 await unthrottle();
 // The night guest needs no migration. The day is moved back instead of waiting.
 const guestPay={gold:0,xp:0};
 for(let n=1;n<=STORIES;n++){
  await unthrottle();
  const before=await a.readSnapshot();assert.equal(before.wilds.guest.story,n);
  const pick=PICKS[(n+1)%3],command="wild:guest:"+n+pick,id=randomUUID(),[id0,amount]=Object.entries(GIFTS[n-1][(n+1)%3])[0];
  // Two devices choose at the same moment: one story, one gift.
  const both=await Promise.allSettled([a.hunt.resolve(command,id),b.hunt.resolve("wild:guest:"+n+"a",randomUUID())]);
  assert.equal(both.filter(x=>x.status==="fulfilled").length,1);
  const won=both[0].status==="fulfilled",after=await b.readSnapshot();assert.equal(after.wilds.guest.story,null);
  if(won){assert.deepEqual(await a.hunt.resolve(command,id),both[0].value);
   const seen=s=>id0==="gold"?s.wallet.gold:id0==="xp"?s.character.totalXp:s.materials[id0];assert.equal(seen(after)-seen(before),amount);guestPay[id0]=(guestPay[id0]??0)+amount;}
  await owner.unsafe("update clan_empire.characters set wild_state=jsonb_set(wild_state,'{guest,day}','1') where wild_state#>'{guest,day}' is not null");
 }
 assert.deepEqual((await a.readSnapshot()).wilds.guest,{story:null,next:null});assert.equal((await other.readSnapshot()).wilds.guest.story,1);
 console.log("PASS night guest: fourteen stories in order, one gift across devices, nothing after the last.");
 // The camp fire lives in the same value: two devices, one gift, nothing lost beside it.
 await unthrottle();
 {
  const seen=x=>({gold:x.wallet.gold,xp:x.character.totalXp,...x.materials}),before=await a.readSnapshot(),f=before.wilds.flame;assert.equal(f.tale,1);
  const id=randomUUID(),both=await Promise.allSettled([a.hunt.resolve("wild:flame:t1a",id),b.hunt.resolve("wild:flame:t1a",randomUUID())]);
  assert.equal(both.filter(x=>x.status==="fulfilled").length,1);
  await a.hunt.resolve("wild:flame:w"+f.wish,randomUUID());const blessed=await b.hunt.resolve("wild:flame:mxp",randomUUID());
  await unthrottle();
  for(const x of ["t2a","wgold","mgold"])await assert.rejects(a.hunt.resolve("wild:flame:"+x,randomUUID()),/hunt_unavailable/);
  const after=await b.readSnapshot(),was=seen(before),now=seen(after);
  assert.equal(now.gold-was.gold,TALES[0][0].gold);assert.equal(now[f.wish]-was[f.wish],wishes(f.next-1)[f.wish][f.wish]);
  assert.deepEqual(after.wilds.flame,{tale:null,wish:null,moon:false,bless:blessed.bless,food:{left:3,pot:null,stock:{},full:false},next:f.next});
  assert.deepEqual(after.wilds.guest,{story:null,next:null});assert.equal((await other.readSnapshot()).wilds.flame.tale,1);
  guestPay.gold+=TALES[0][0].gold;
  // Food: two devices put the pot on, one pays. The clock is moved instead of waiting.
  await owner.unsafe("update clan_empire.material_stock set quantity=20 where account_id=$1 and material_id='meat'",[account.account_id]);
  await owner.unsafe("update clan_empire.characters set energy=40,energy_at=clock_timestamp() where account_id=$1",[account.account_id]);
  const full=await a.readSnapshot(),pots=await Promise.allSettled([a.hunt.resolve("wild:flame:cstew",randomUUID()),b.hunt.resolve("wild:flame:cstew",randomUUID())]);
  assert.equal(pots.filter(x=>x.status==="fulfilled").length,1);
  await assert.rejects(a.hunt.resolve("wild:flame:take",randomUUID()),/hunt_unavailable/);
  await owner.unsafe("update clan_empire.characters set wild_state=jsonb_set(wild_state,'{flame,pot,ready}','1') where account_id=$1",[account.account_id]);
  await unthrottle();
  const took=await Promise.allSettled([a.hunt.resolve("wild:flame:take",randomUUID()),b.hunt.resolve("wild:flame:take",randomUUID())]);assert.equal(took.filter(x=>x.status==="fulfilled").length,1);
  const ate=await Promise.allSettled([a.hunt.resolve("wild:flame:estew",randomUUID()),b.hunt.resolve("wild:flame:estew",randomUUID())]);assert.equal(ate.filter(x=>x.status==="fulfilled").length,1);
  const fedUp=await b.readSnapshot();assert.equal(fedUp.materials.meat,16);assert.equal(full.wallet.gold-fedUp.wallet.gold,25);assert.equal(fedUp.character.energy,60);
  assert.deepEqual(fedUp.wilds.flame.food,{left:2,pot:null,stock:{},full:false});
  // The kitchen leaves everything as the later steps expect it.
  await owner.unsafe("update clan_empire.material_stock set quantity=$2 where account_id=$1 and material_id='meat'",[account.account_id,after.materials.meat]);
  await owner.unsafe("update clan_empire.characters set energy=100,energy_at=clock_timestamp() where account_id=$1",[account.account_id]);
  guestPay.gold-=25;await unthrottle();
 }
 {
  // Fire pits: two devices buy one, crystals go once; the look is set for free and survives a new session.
  const [{crystals:had}]=await owner.unsafe("select crystals::int from clan_empire.wallets where account_id=$1",[account.account_id]);
  const gems=async n=>{
   const [{crystals}]=await owner.unsafe("select crystals::int from clan_empire.wallets where account_id=$1",[account.account_id]);
   if(n!==crystals)await owner.unsafe("select clan_empire.apply_wallet_event($1::uuid,$2,0,$3::bigint)",[account.account_id,"ci:pit:"+randomUUID(),n-crystals]);
  };
  await gems(2);await assert.rejects(a.hunt.resolve("wild:pit:belders",randomUUID()),/hunt_unavailable/);
  let now=await a.readSnapshot();assert.equal(now.wallet.crystals,2);assert.deepEqual(now.wilds.pits,{own:["common"],on:"common"});
  await gems(8);const id=randomUUID(),buys=await Promise.allSettled([a.hunt.resolve("wild:pit:belders",id),b.hunt.resolve("wild:pit:belders",randomUUID())]);
  assert.equal(buys.filter(x=>x.status==="fulfilled").length,1);
  await a.hunt.resolve("wild:pit:selders",randomUUID());await assert.rejects(b.hunt.resolve("wild:pit:belders",randomUUID()),/hunt_unavailable/);
  now=await b.readSnapshot();assert.equal(now.wallet.crystals,5);assert.deepEqual(now.wilds.pits,{own:["common","elders"],on:"elders"});
  await gems(had);await unthrottle();
 }
 console.log("PASS fire pits: bought once across devices, set for free, nothing taken on refusal.");
 console.log("PASS camp fire: tale, wish and blessing once a day, one pot, one dish and one meal across devices.");
 console.log("PASS wild hunt migration: rows unchanged, hidden before, one step per press across devices, one settlement, camp idempotent, runtime audit.");
 // Personal lair: exactly the step the deployed alpha will take.
 assert.equal((await a.readSnapshot()).lair,undefined);
 await assert.rejects(a.v04.lair("found",randomUUID()),/lair_unavailable/);
 const lairRows="select to_jsonb(c)-'lair_state' as row from clan_empire.characters c order by account_id",beforeLair=await owner.unsafe(lairRows);
 const lairSql=await loadMigration(MIGRATIONS.find(m=>m.name==="lair"));await owner.begin(tx=>tx.unsafe(lairSql).simple());
 assert.deepEqual(await owner.unsafe(lairRows),beforeLair);
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);
 await assert.rejects(runtime.unsafe("select clan_empire.read_lair_state_v1('x','1')"),{code:"42501"});
 assert.equal((await driver.roleQuery("clan_empire_snapshot_v2_runtime",LAIR_STATE_SQL,["0".repeat(64),allowedIds[0]])).rows[0].state,null);
 assert.deepEqual((await a.readSnapshot()).lair,{founded:false});
 await Promise.all([a.v04.lair("found",randomUUID()),b.v04.lair("found",randomUUID())]);
 await owner.unsafe("update clan_empire.characters set total_xp=1000,health=50,health_at=clock_timestamp() where account_id=$1",[account.account_id]);
 await owner.unsafe("insert into clan_empire.material_stock(account_id,material_id,quantity) values($1,'hide',5) on conflict(account_id,material_id) do update set quantity=5",[account.account_id]);
 const [{gold:purse}]=await owner.unsafe("select gold::int from clan_empire.wallets where account_id=$1",[account.account_id]);
 await owner.unsafe("select clan_empire.apply_wallet_event($1::uuid,'ci:lair:poor',$2::bigint,0)",[account.account_id,99-purse]);
 await assert.rejects(a.v04.lair("build:den:2",randomUUID()),/insufficient_gold/);
 const poor=await a.readSnapshot();
 assert.deepEqual([poor.wallet.gold,poor.materials.hide,poor.lair.wood,poor.lair.build],[99,5,50,null]);
 await owner.unsafe("select clan_empire.apply_wallet_event($1::uuid,'ci:lair:rich',151,0)",[account.account_id]);
 await unthrottle();
 // Two devices press at once: one is paid for, the other is refused.
 const lairId=randomUUID(),lairRace=await Promise.allSettled([a.v04.lair("build:den:2",lairId),b.v04.lair("build:den:2",lairId),b.v04.lair("build:den:2",randomUUID())]);
 assert.ok(lairRace.some(x=>x.status==="fulfilled"));
 for(const x of lairRace)if(x.status==="rejected")assert.match(x.reason.message,/lair_unavailable/);
 const built=await b.readSnapshot();
 assert.deepEqual([built.wallet.gold,built.materials.hide,built.lair.wood,built.lair.build.id],[150,2,20,"den"]);
 const [{n:lairPaid}]=await owner.unsafe("select count(*)::int as n from clan_empire.wallet_events where account_id=$1 and event_key like 'lair:%'",[account.account_id]);
 assert.equal(lairPaid,1);
 // The finished building is there on the next read, without any worker.
 await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(jsonb_set(lair_state,'{build,start}','1'),'{build,end}','2') where account_id=$1",[account.account_id]);
 assert.deepEqual([(await a.readSnapshot()).lair.build,(await a.readSnapshot()).lair.buildings[0].level],[null,2]);
 await owner.unsafe("update clan_empire.characters set energy=40,energy_at=now() where account_id=$1",[account.account_id]);
 const restId=randomUUID(),rested=await a.v04.lair("rest",restId);
 assert.deepEqual(await a.v04.lair("rest",restId),rested);
 await assert.rejects(b.v04.lair("rest",randomUUID()),/lair_unavailable/);
 assert.equal((await b.readSnapshot()).character.health,50+rested.healed);assert.deepEqual([rested.energy,(await b.readSnapshot()).character.energy],[20,60]);
 assert.deepEqual((await other.readSnapshot()).lair,{founded:false});
 // Barracks and squad use the same column, so they need no further migration.
 await owner.unsafe("update clan_empire.characters set lair_state=lair_state||'{\"wood\":90}'::jsonb where account_id=$1",[account.account_id]);
 await owner.unsafe("select clan_empire.apply_wallet_event($1::uuid,'ci:army:gold',350,0)",[account.account_id]);
 await owner.unsafe("insert into clan_empire.material_stock(account_id,material_id,quantity) values($1,'bone',5),($1,'meat',5) on conflict(account_id,material_id) do update set quantity=5",[account.account_id]);
 await unthrottle();
 await a.v04.lair("build:barracks:1",randomUUID());
 // Crystals: refused when short, and two devices pay for the speed-up only once.
 const [{crystals:gems}]=await owner.unsafe("select crystals::int from clan_empire.wallets where account_id=$1",[account.account_id]);
 if(gems)await owner.unsafe("select clan_empire.apply_wallet_event($1::uuid,'ci:lair:nogems',0,$2::bigint)",[account.account_id,-gems]);
 await assert.rejects(a.v04.lair("speed:barracks:1",randomUUID()),/insufficient_crystals/);
 await owner.unsafe("select clan_empire.apply_wallet_event($1::uuid,'ci:lair:gems',0,5)",[account.account_id]);
 const lairBefore=(await owner.unsafe("select lair_state from clan_empire.characters where account_id=$1",[account.account_id]))[0].lair_state;
 const hurry=await Promise.allSettled([a.v04.lair("speed:barracks:1",randomUUID()),b.v04.lair("speed:barracks:1",randomUUID())]);
 assert.equal(hurry.filter(x=>x.status==="fulfilled").length,1);
 const hurried=await a.readSnapshot();
 assert.deepEqual([hurried.wallet.crystals,hurried.lair.build,hurried.lair.army.barracks.level],[4,null,1]);
 await owner.unsafe("update clan_empire.characters set lair_state=$2::jsonb where account_id=$1",[account.account_id,lairBefore]);
 await unthrottle();
 // Resources, health and energy for crystals: paid once by two devices, nothing without crystals.
 const buyId=randomUUID(),was=await a.readSnapshot(),buys=await Promise.all([a.v04.lair("buy:claw.1:10",buyId).catch(e=>e),b.v04.lair("buy:gold.1:4",randomUUID()).catch(e=>e)]);
 assert.match(buys[0].message,/insufficient_crystals/);assert.match(buys[1].message,/lair_unavailable/);
 await owner.unsafe("select clan_empire.apply_wallet_event($1::uuid,'ci:goods:gems',0,30)",[account.account_id]);
 const goldId=randomUUID();await Promise.allSettled([a.v04.lair("buy:gold.2:10",goldId),b.v04.lair("buy:gold.2:10",goldId)]);
 await a.v04.lair("buy:trophy.1:10",randomUUID());
 const featherId=randomUUID();await Promise.allSettled([a.v04.lair("buy:feather.1:3",featherId),b.v04.lair("buy:feather.1:3",featherId)]);
 await assert.rejects(a.v04.lair("haste:feather:1",randomUUID()),/lair_unavailable/);
 await owner.unsafe("update clan_empire.characters set energy=10,energy_at=now() where account_id=$1",[account.account_id]);await unthrottle();
 await a.v04.lair("buy:energy.1:4",randomUUID());await assert.rejects(b.v04.lair("buy:energy.1:4",randomUUID()),/lair_unavailable/);await assert.rejects(b.v04.lair("buy:energy.1:8",randomUUID()),/already_full/);
 const stocked=await a.readSnapshot();
 assert.deepEqual(stocked.lair.haste,{horn:0,feather:1,rain:0,left:3});
 assert.deepEqual(stocked.lair.prices.restore,{health:2,energy:8,next:15});
 assert.deepEqual([stocked.wallet.crystals-was.wallet.crystals,stocked.wallet.gold-was.wallet.gold,stocked.materials.trophy-(was.materials.trophy??0),stocked.character.energy],[3,1000,1,stocked.character.maxEnergy]);
 await owner.unsafe("select clan_empire.apply_wallet_event($1::uuid,'ci:goods:undo',-1000,-3)",[account.account_id]);
 await owner.unsafe("update clan_empire.material_stock set quantity=quantity-1 where account_id=$1 and material_id='trophy'",[account.account_id]);
 await owner.unsafe("update clan_empire.characters set lair_state=$2::jsonb,energy=$3,energy_at=now() where account_id=$1",[account.account_id,lairBefore,was.character.energy]);
 {
 // Two energy potions a day: one was drunk above, the second works, the third waits, and the page knows it.
 await owner.unsafe("insert into clan_empire.potion_stock(account_id,potion_id,quantity) values($1,'energy',2) on conflict(account_id,potion_id) do update set quantity=2",[account.account_id]);
 const [{n:drunk}]=await owner.unsafe("select count(*)::int as n from clan_empire.potion_receipts where account_id=$1 and potion_id='energy' and action='use'",[account.account_id]);
 assert.equal(drunk,1);await unthrottle();
 const tired=()=>owner.unsafe("update clan_empire.characters set energy=1,energy_at=clock_timestamp() where account_id=$1",[account.account_id]);await tired();
 if((await a.readSnapshot()).wilds)assert.equal((await a.readSnapshot()).wilds.sips,1);
 const [sip,late]=await Promise.allSettled([a.v04.potion("energy","use",randomUUID()),b.v04.potion("energy","use",randomUUID())]);
 assert.equal([sip,late].filter(x=>x.status==="fulfilled").length,1);await tired();await unthrottle();
 await assert.rejects(a.v04.potion("energy","use",randomUUID()),/potion_unavailable/);
 const sober=await a.readSnapshot();assert.equal(sober.potions.energy,1);if(sober.wilds)assert.equal(sober.wilds.sips,0);
 await owner.unsafe("update clan_empire.potion_receipts set created_at=created_at-interval '1 day' where account_id=$1",[account.account_id]);await unthrottle();
 assert.equal((await b.v04.potion("energy","use",randomUUID())).stock,0);
 await owner.unsafe("update clan_empire.characters set energy=$2,energy_at=clock_timestamp() where account_id=$1",[account.account_id,was.character.energy]);await unthrottle();
 console.log("PASS energy potions: two a day, counted from receipts, a new day begins again.");
 }
 console.log("PASS goods for crystals: one debit for two devices, refusals take nothing, full energy, resources delivered.");
 await unthrottle();
 const done=path=>owner.unsafe(`update clan_empire.characters set lair_state=jsonb_set(jsonb_set(lair_state,'{${path},start}','1'),'{${path},end}','2') where account_id=$1`,[account.account_id]);
 await done("build");
 await Promise.allSettled([a.v04.lair("train:scout:5",randomUUID()),b.v04.lair("train:scout:5",randomUUID())]);
 const hired=await a.readSnapshot();
 assert.ok(hired.lair.army.bonus.attack>0&&hired.lair.army.bonus.places>0);
 assert.deepEqual([hired.lair.army.train.n,hired.wallet.gold,hired.materials.meat,hired.lair.army.barracks.level],[5,150,0,1]);
 await done("army,train");await unthrottle();
 await assert.rejects(a.v04.lair("return",randomUUID()),/lair_unavailable/);
 await a.v04.lair("raid:grove",randomUUID());await done("army,raid");
 const atHome=await a.readSnapshot(),homeId=randomUUID();
 const back=await a.v04.lair("return",homeId);assert.deepEqual(await b.v04.lair("return",homeId),back);
 await assert.rejects(b.v04.lair("return",randomUUID()),/lair_unavailable/);
 const settled=await b.readSnapshot();
 assert.deepEqual([settled.wallet.gold-atHome.wallet.gold,settled.lair.wood-atHome.lair.wood,settled.lair.army.used,settled.lair.army.raid],[back.loot.gold,back.loot.wood,5,null]);
 // A commander needs a real victory from this player's own receipts.
 await owner.unsafe("select clan_empire.apply_wallet_event($1::uuid,'ci:leader:gold',900,0)",[account.account_id]);
 await owner.unsafe("insert into clan_empire.material_stock(account_id,material_id,quantity) values($1,'claw',10),($1,'meat',10),($1,'fang',15) on conflict(account_id,material_id) do update set quantity=excluded.quantity",[account.account_id]);
 await unthrottle();
 const known=await a.readSnapshot(),granite=known.lair.army.leaders[1],hasWin=known.bosses.forest_guardian>0;
 assert.equal(granite.block,hasWin?null:"boss");
 await assert.rejects(a.v04.lair("recruit:snarl",randomUUID()),/lair_unavailable/);
 if(hasWin)await a.v04.lair("recruit:granite",randomUUID());else await assert.rejects(a.v04.lair("recruit:granite",randomUUID()),/lair_unavailable/);
 await owner.unsafe("insert into clan_empire.hunt_receipts(account_id,request_id,enemy_id,result) values($1,$2::uuid,'blood_fang','{\"enemyId\":\"blood_fang\",\"victory\":false}'::jsonb)",[account.account_id,randomUUID()]);
 await assert.rejects(a.v04.lair("recruit:snarl",randomUUID()),/lair_unavailable/);
 await unthrottle();
 await Promise.allSettled([a.v04.lair("recruit:wind",randomUUID()),b.v04.lair("recruit:wind",randomUUID())]);
 const guided=await a.readSnapshot();
 assert.equal(guided.lair.army.leaders[0].hired,true);assert.equal(known.wallet.gold-guided.wallet.gold,300+(hasWin?600:0));assert.equal(guided.materials.meat,0);
 await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(jsonb_set(lair_state,'{army,hurt}','[]'),'{army,units,scout}','5') where account_id=$1",[account.account_id]);
 await a.v04.lair("raid:grove:wind",randomUUID());await done("army,raid");
 const led=await a.v04.lair("return",randomUUID());assert.deepEqual([led.lead,led.xp],["wind",1]);
 assert.equal((await b.readSnapshot()).lair.army.leaders[0].xp,1);
 console.log("PASS commanders without a migration: own boss victory required, one payment across devices, experience saved, boss victory known: "+hasWin+".");
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);
 await unthrottle();
 console.log("PASS barracks without a migration: one hire across devices, one raid settlement, loot credited, runtime audit.");
 // World map: two players and two devices on the database the alpha will have.
 assert.equal((await a.readSnapshot()).lair.map,undefined);
 await assert.rejects(a.v04.lair("settle",randomUUID()),/lair_unavailable/);await assert.rejects(mapOf(a),/lair_unavailable/);
 const mapRows="select to_jsonb(c) as row from clan_empire.characters c order by account_id",beforeMap=await owner.unsafe(mapRows);
 // Clans and everything after them are hidden until the same upgrade.
 assert.equal((await a.readSnapshot()).lair.clans,undefined);await assert.rejects(a.v04.lair("clan-found:1:3:Ночная стая",randomUUID()),/lair_unavailable/);await assert.rejects(a.v04.clan());await assert.rejects(a.v04.fire());assert.equal((await a.readSnapshot()).wilds.fire,undefined);assert.equal((await a.readSnapshot()).wilds.quests,undefined);await assert.rejects(a.v04.quest("daily_hunts",randomUUID()),/quests_unavailable/);await assert.rejects(a.v04.players(),/players_unavailable/);
 const rest=MIGRATIONS.slice(MIGRATIONS.findIndex(m=>m.name==="map")).map(m=>m.name);
 assert.deepEqual(await applyAlphaUpgrade(owner),rest);assert.deepEqual(await applyAlphaUpgrade(owner),[]);await unthrottle();
 assert.deepEqual(await owner.unsafe(mapRows),beforeMap);
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);
 for(const q of ["select clan_empire.read_district_v1('x','1',1)","select clan_empire.lock_homes_v1('"+account.account_id+"',1)","select * from clan_empire.map_before"])await assert.rejects(runtime.unsafe(q),{code:"42501"});
 assert.equal((await driver.roleQuery("clan_empire_snapshot_v2_runtime",DISTRICT_SQL,["0".repeat(64),allowedIds[0],1])).rows[0].world,null);
 await assert.rejects(runtime.begin(async tx=>{await tx.unsafe("set local role render_alpha_hunt");await tx.unsafe("select set_config('clan_empire.alpha_account',$1,true)",[randomUUID()]);await tx.unsafe("select clan_empire.lock_homes_v1($1::uuid,1)",[account.account_id]);}),{code:"42501"});
 assert.deepEqual((await a.readSnapshot()).lair.map,{home:null});assert.deepEqual((await mapOf(a)).players,[]);
 // random is fixed at zero: both want the very same cell at the same moment.
 await other.v04.lair("found",randomUUID());
 await Promise.all([a.v04.lair("settle",randomUUID()),other.v04.lair("settle",randomUUID())]);
 const shared=await mapOf(a),[mine,theirs]=[true,undefined].map(me=>shared.players.find(p=>p.me===me));
 assert.equal(shared.players.length,2);assert.notEqual(mine.home,theirs.home);assert.equal(theirs.name,"Silver CI");
 assert.deepEqual(Object.keys(theirs).sort(),["home","level","name"]);
 await assert.rejects(owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(lair_state,'{map,home}',to_jsonb($2::int)) where account_id=$1",[account.account_id,theirs.home]),{code:"23505"});
 const otherAccount=(await owner.unsafe("select account_id from clan_empire.identities where provider='telegram' and subject=$1",[allowedIds[1]]))[0].account_id;
 for(const x of [account.account_id,otherAccount])await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(jsonb_set(lair_state,'{levels,barracks}','5'),'{army}','{\"units\":{\"scout\":9,\"guard\":9,\"fang\":0},\"train\":null,\"raid\":null,\"hurt\":[],\"leaders\":{}}') where account_id=$1",[x]);
 // Places of the last minutes of a wave would vanish in the middle of the check.
 const placeOf=kind=>placesAt(Date.now()).find(p=>p.kind===kind&&goneAt(p.id)>Date.now()+1200000).id,spot=placeOf("wood"),marchId=randomUUID();
 // Everybody rushes to one place: a single squad gets it, however often it is sent.
 const rush=await Promise.allSettled([a.v04.lair(`march:${spot}:5.0.0`,marchId),b.v04.lair(`march:${spot}:5.0.0`,marchId),other.v04.lair(`march:${spot}:5.0.0`,randomUUID())]);
 const going=(await mapOf(b)).players.filter(p=>p.march);assert.equal(going.length,1);
 for(const x of rush)if(x.status==="rejected")assert.match(x.reason.message,/lair_unavailable|place_taken/);
 const [winner,loser,who]=going[0].me?[a,other,account.account_id]:[other,a,otherAccount];
 assert.deepEqual(Object.keys(going[0].march).sort(),["end","leave","p","start","there"]);
 await assert.rejects(loser.v04.lair(`march:${spot}:3.0.0`,randomUUID()),/place_taken/);
 await assert.rejects(winner.v04.lair("collect",randomUUID()),/lair_unavailable/);
 await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(jsonb_set(lair_state,'{army,march,start}','1'),'{army,march,end}','2') where account_id=$1",[who]);
 const preLoot=await winner.readSnapshot(),lootId=randomUUID(),got=await winner.v04.lair("collect",lootId);
 assert.deepEqual(await winner.v04.lair("collect",lootId),got);await assert.rejects(winner.v04.lair("collect",randomUUID()),/lair_unavailable/);
 const postLoot=await winner.readSnapshot();
 assert.deepEqual([got.won,got.wounded,postLoot.lair.wood-preLoot.lair.wood,postLoot.lair.army.units[0].ready],[true,0,got.loot.wood,9]);assert.ok(got.loot.wood>0);
 assert.ok((await mapOf(loser)).closed.some(([id])=>id===spot));
 const beast=placeOf("beast"),tired=await a.readSnapshot();
 await a.v04.lair(`march:${beast}:4.4.0`,randomUUID());assert.ok(tired.character.energy-(await a.readSnapshot()).character.energy>=9);
 await owner.unsafe("update clan_empire.characters set lair_state=null where account_id=$1",[otherAccount]);
 await unthrottle();
 console.log("PASS world map migration: rows unchanged, hidden before, one home per cell, one squad per place, loot paid once, strength private, runtime audit.");
 // Raids: two neighbours, both looking at the battle at the same moment.
 await a.v04.lair("found",randomUUID()).catch(()=>{});await other.v04.lair("found",randomUUID());await other.v04.lair("settle",randomUUID());
 const homeOf=async e=>(await e.readSnapshot()).lair.map.home,ha=await homeOf(a),ho=await homeOf(other);
 for(const x of [account.account_id,otherAccount])await owner.unsafe("update clan_empire.characters set energy=100,lair_state=jsonb_set(jsonb_set(jsonb_set(lair_state,'{levels}','{\"den\":4,\"sawmill\":1,\"store\":4,\"barracks\":5}'),'{wood}','1200'),'{army}','{\"units\":{\"scout\":0,\"guard\":3,\"fang\":30},\"train\":null,\"raid\":null,\"hurt\":[],\"leaders\":{}}') where account_id=$1",[x]);
assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);
 const asHunter=(who,q,p)=>runtime.begin(async tx=>{await tx.unsafe("set local role render_alpha_hunt");await tx.unsafe("select set_config('clan_empire.alpha_account',$1,true)",[who]);return tx.unsafe(q,p);});
 for(const q of ["lock_target_v1($1::uuid,1,5)","read_strikes_v1($1::uuid)"]){await assert.rejects(runtime.unsafe("select clan_empire."+q,[account.account_id]),{code:"42501"});await assert.rejects(asHunter(randomUUID(),"select clan_empire."+q,[account.account_id]),{code:"42501"});}
 await assert.rejects(asHunter(otherAccount,"select clan_empire.lock_rival_v1($1::uuid,$2::uuid)",[account.account_id,otherAccount]),{code:"42501"});
 const intrude=()=>asHunter(account.account_id,"select clan_empire.save_rival_v1($1::uuid,$2::uuid,'{}'::jsonb)",[account.account_id,otherAccount]);
 await assert.rejects(intrude(),{code:"42501"});
 const spied=(await a.v04.lair("spy:"+ho,randomUUID())).spy;assert.deepEqual(spied.units,[0,3,30]);
 // The neighbour has asked the bot for messages, in French.
 const ringing=async n=>{for(let i=0;i<60&&rung.length<n;i++)await new Promise(r=>setTimeout(r,100));};
 assert.equal((await other.v04.lair("bell:fr",randomUUID())).bell,"fr");assert.equal((await other.readSnapshot()).lair.bell,"fr");assert.deepEqual(rung,[]);
 const strikeId=randomUUID(),order=`strike:${ho}:0.0.30`;
 const started=await Promise.all([a.v04.lair(order,strikeId),b.v04.lair(order,strikeId)]);assert.deepEqual(started[0],started[1]);
 await ringing(1);assert.equal(rung.length,1);assert.deepEqual(rung[0].slice(0,2),[allowedIds[1],"fr"]);assert.ok(rung[0][2].includes(initial.character.nickname));assert.ok(!JSON.stringify(started[0]).includes(allowedIds[1]));
 await assert.rejects(intrude(),{code:"42501"});await assert.rejects(a.v04.lair("regroup",randomUUID()),/lair_unavailable/);
 const warned=(await other.readSnapshot()).lair.map;assert.equal(warned.threats.length,1);assert.equal(warned.threats[0].name,initial.character.nickname);
 assert.equal((await mapOf(other)).players.find(p=>p.me).busy,true);assert.ok(!JSON.stringify(await mapOf(other)).includes(account.account_id));
 // Arrival and return a moment ago; one certain victory.
 await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(lair_state,'{army,strike,start}','1'),'{army,strike,there}',to_jsonb($2::bigint)),'{army,strike,leave}',to_jsonb($2::bigint)),'{army,strike,end}',to_jsonb($2::bigint)),'{army,strike,attack}','9999') where account_id=$1",[account.account_id,Date.now()-70000]);
 for(let i=0;i<9&&rung.length<2;i++){await mapOf(other);await new Promise(r=>setTimeout(r,700));}
 assert.equal(rung.length,2);assert.match(rung[1][2],/pillé/);
 // The store keeps a quarter of its room safe, so the neighbour needs more gold than that.
 await owner.unsafe("insert into clan_empire.wallets(account_id,gold,crystals) values($1,5000,0) on conflict(account_id) do update set gold=wallets.gold+5000",[otherAccount]);
 const richest=(await owner.unsafe("select gold from clan_empire.wallets where account_id=$1",[otherAccount]))[0].gold;
 const backId=randomUUID(),[r1,r2]=await Promise.all([a.v04.lair("regroup",backId),b.v04.lair("regroup",backId),other.v04.lair(`march:${placeOf("mine")}:0.0.3`,randomUUID()),other.readSnapshot()]);
 assert.deepEqual(r1,r2);assert.equal(r1.won,true);assert.ok(r1.loot.wood>0&&r1.loot.gold>0);
 assert.equal(Number(richest)-Number((await owner.unsafe("select gold from clan_empire.wallets where account_id=$1",[otherAccount]))[0].gold),r1.loot.gold);
 await assert.rejects(a.v04.lair("regroup",randomUUID()),/lair_unavailable/);
 const hitView=(await other.readSnapshot()).lair,own=(await a.readSnapshot()).lair;
 assert.deepEqual([hitView.map.log.length,hitView.map.log[0].wood,own.map.log[0].wood,hitView.map.threats],[1,r1.loot.wood,r1.loot.wood,[]]);
 assert.ok(hitView.map.shield>Date.now()+7*3600000&&hitView.army.march);await assert.rejects(a.v04.lair(`strike:${ho}:0.0.3`,randomUUID()),/lair_unavailable/);
 assert.equal(ha,await homeOf(a));await assert.rejects(intrude(),{code:"42501"});
 await owner.unsafe("update clan_empire.characters set lair_state=null where account_id=$1",[otherAccount]);
 await unthrottle();
 console.log("PASS raids migration: rows unchanged, hidden before, one battle for both sides, nobody else's lair within reach, shield afterwards, the bot warns the neighbour once and tells the result once, runtime audit.");
 // World boss: the clock decides whether it is awake, so both cases are checked.
 await other.v04.lair("found",randomUUID());await other.v04.lair("settle",randomUUID());
 for(const x of [account.account_id,otherAccount])await owner.unsafe("update clan_empire.characters set energy=100,lair_state=jsonb_set(jsonb_set(lair_state,'{levels,barracks}','5'),'{army}','{\"units\":{\"scout\":0,\"guard\":3,\"fang\":30},\"train\":null,\"raid\":null,\"hurt\":[],\"leaders\":{}}') where account_id=$1",[x]);
assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);
 await assert.rejects(runtime.unsafe("select clan_empire.read_hunters_v1($1::uuid)",[account.account_id]),{code:"42501"});await assert.rejects(asHunter(randomUUID(),"select clan_empire.read_hunters_v1($1::uuid)",[account.account_id]),{code:"42501"});
 const huntId=randomUUID(),hunts=await Promise.allSettled([a.v04.lair("hunt:0.0.20",huntId),b.v04.lair("hunt:0.0.20",huntId)]),sent=hunts.every(x=>x.status==="fulfilled");
 if(sent){assert.deepEqual(hunts[0].value,hunts[1].value);assert.equal((await b.readSnapshot()).lair.map.boss.tries,1);assert.ok((await mapOf(other)).players.some(p=>p.hunt));}
 else{for(const x of hunts)assert.match(x.reason?.message??"",/lair_unavailable/);const r=roundAt(Date.now());assert.ok(Date.now()>r.until-3600000);}
 // Last round: two hunters, one common stage, one payment across devices.
 const last=roundAt(Date.now()-48*3600000);
 for(const [x,dmg] of [[account.account_id,600],[otherAccount,2500]])await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(lair_state,'{map,boss}',$2::text::jsonb) where account_id=$1",[x,JSON.stringify({n:last.n,hits:[[last.from+1000,dmg]],paid:false})]);
 await forgotten();assert.deepEqual((await mapOf(a)).boss.reward,{n:last.n,stage:2,own:600});
 const goldBefore=(await a.readSnapshot()).wallet.gold,trophyId=randomUUID(),trophy="trophy:"+last.n;
 const paid=await Promise.all([a.v04.lair(trophy,trophyId),b.v04.lair(trophy,trophyId)]);assert.deepEqual(paid[0],paid[1]);assert.equal(paid[0].loot.gold,160);
 assert.equal((await a.readSnapshot()).wallet.gold-goldBefore,160);await assert.rejects(b.v04.lair(trophy,randomUUID()),/lair_unavailable/);
 assert.equal((await other.v04.lair(trophy,randomUUID())).stage,2);
 await owner.unsafe("update clan_empire.characters set lair_state=null where account_id=$1",[otherAccount]);
 await unthrottle();
 console.log("PASS world boss migration: rows unchanged, hidden before, shared health, one march and one reward across devices, runtime audit; awake: "+sent+".");
 // Clans: three tables of their own, nothing else changes.
 {
 allowedIds.push("12345678904");const third=await launch(allowedIds[2],"Grey CI","black");
 const thirdAccount=(await owner.unsafe("select account_id from clan_empire.identities where provider='telegram' and subject=$1",[allowedIds[2]]))[0].account_id;
 for(const e of [other,third])await e.v04.lair("found",randomUUID());
 for(const e of [other,third])await e.v04.lair("settle",randomUUID());
 for(const x of [account.account_id,otherAccount,thirdAccount]){
  await owner.unsafe("update clan_empire.characters set energy=100,lair_state=jsonb_set(jsonb_set(jsonb_set(lair_state,'{levels}','{\"den\":4,\"sawmill\":1,\"store\":4,\"barracks\":5}'),'{wood}','900'),'{army}','{\"units\":{\"scout\":0,\"guard\":3,\"fang\":30},\"train\":null,\"raid\":null,\"hurt\":[],\"leaders\":{}}') where account_id=$1",[x]);
  await owner.unsafe("insert into clan_empire.wallets(account_id,gold,crystals) values($1,2000,30) on conflict(account_id) do update set gold=2000,crystals=30",[x]);
 }
 const clan=(e,c)=>e.v04.lair("clan-"+c,randomUUID()),refused=(e,c,why=/lair_unavailable/)=>assert.rejects(clan(e,c),why),page=e=>e.v04.clan();
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);
 for(const q of ["read_clanmates_v1($1::uuid)","change_clan_v1($1::uuid,'leave','{}'::jsonb)"]){await assert.rejects(runtime.unsafe("select clan_empire."+q,[account.account_id]),{code:"42501"});await assert.rejects(asHunter(randomUUID(),"select clan_empire."+q,[account.account_id]),{code:"42501"});}
 await assert.rejects(asHunter(account.account_id,"select * from clan_empire.clans",[]),{code:"42501"});
 // One clan and one payment across devices, whoever presses first.
 const foundId=randomUUID(),both=await Promise.all([a.v04.lair("clan-found:1:3:Ночная стая",foundId),b.v04.lair("clan-found:1:3:Ночная стая",foundId)]);assert.deepEqual(both[0],both[1]);
 assert.deepEqual((await a.readSnapshot()).wallet,{gold:1500,crystals:27});assert.equal((await a.readSnapshot()).lair.clans,true);
 const before3=(await other.readSnapshot()).wallet.gold;await refused(other,"found:2:3:НОЧНАЯ_СТАЯ",/clan_name_taken/);await refused(other,"found:2:3:хуйня",/clan_name_rude/);assert.equal((await other.readSnapshot()).wallet.gold,before3);
 await clan(other,"found:3:3:Red Moon");
 // Four services for crystals: every refusal is free, every order is paid once.
 {
 const gems=async e=>(await e.readSnapshot()).wallet.crystals,set=(id,n)=>owner.unsafe("update clan_empire.wallets set crystals=$2::int where account_id=$1",[id,n]);
 const hero=(e,arg,id=randomUUID())=>e.hunt.resolve("wild:hero:"+arg,id),rest=async()=>owner.unsafe("select c.account_id,to_jsonb(c)-'nickname'-'form'-'wild_state' as rest from clan_empire.characters c order by account_id");
 await refused(a,"found:2:3:Вторая стая");await set(thirdAccount,2);await refused(third,"found:4:3:Бедная стая",/insufficient_crystals/);await refused(third,"found:4:2:Бедная стая");
 assert.deepEqual((await third.readSnapshot()).wallet,{gold:2000,crystals:2});assert.equal((await page(third)).mine,null);await set(thirdAccount,30);
 await owner.unsafe("update clan_empire.wallets set gold=499 where account_id=$1",[thirdAccount]);await refused(third,"found:4:3:Бедная стая",/insufficient_gold/);assert.deepEqual((await third.readSnapshot()).wallet,{gold:499,crystals:30});
 await owner.unsafe("update clan_empire.wallets set gold=2000 where account_id=$1",[thirdAccount]);await unthrottle();
 assert.equal(await createLooksProbe(runtime)(),true);await assert.rejects(runtime.unsafe("select 'clan_empire.characters'::regclass"),{code:"42501"});
 const same=await rest(),was=(await a.readSnapshot()).character,nameId=randomUUID();assert.deepEqual((await a.readSnapshot()).wilds.hero,{name:2,form:2});
 await Promise.all([hero(a,"n2.Седой: <b>",nameId),hero(b,"n2.Седой: <b>",nameId)]);assert.equal(await gems(a),25);assert.equal((await b.readSnapshot()).character.nickname,"Седой: <b>");
 for(const arg of ["n2.хуйня","n2.a\u202eb"])await assert.rejects(hero(a,arg),/name_rejected/);for(const arg of ["n2.Седой: <b>","n1.Другой","f2."+was.form])await assert.rejects(hero(a,arg),/hunt_unavailable/,arg);
 await unthrottle();assert.equal(await gems(a),25);
 await set(account.account_id,29);for(const form of ["black","silver","shadow","marked"].filter(f=>f!==was.form).concat(was.form)){await hero(a,"f2."+form);assert.equal((await b.readSnapshot()).character.form,form);}
 assert.equal(await gems(a),21);await set(account.account_id,1);await assert.rejects(hero(a,"n2.Нищий"),/hunt_unavailable/);const poor=await a.readSnapshot();assert.deepEqual([poor.wallet.crystals,poor.character.nickname],[1,"Седой: <b>"]);await set(account.account_id,21);await unthrottle();
 assert.deepEqual(await rest(),same,"level, energy, gear and lair are untouched");
 await forgotten();assert.ok((await mapOf(third)).players.some(p=>p.name==="Седой: <b>"));assert.ok((await page(a)).mine.members.some(m=>m.name==="Седой: <b>"));
 await assert.rejects(runtime.unsafe("select clan_empire.change_hero_v1($1::uuid,'Чужой',null)",[account.account_id]),{code:"42501"});await assert.rejects(asHunter(randomUUID(),"select clan_empire.change_hero_v1($1::uuid,'Чужой',null)",[account.account_id]),{code:"42501"});
 await assert.rejects(asHunter(account.account_id,"update clan_empire.characters set nickname='X' where account_id=$1",[account.account_id]),{code:"42501"});await hero(a,"n2."+was.nickname);
 // Two wolves pay for the same free cell: one moves, the other keeps the crystals.
 const taken=new Set((await owner.unsafe("select (lair_state->'map'->>'home')::int as h from clan_empire.characters where lair_state is not null")).map(r=>r.h)),free=[...Array(40000).keys()].filter(c=>c%200<60&&c%200%6===1&&Math.floor(c/200)%6===1&&canLive(c)&&!homeClash(c)&&!tooClose(c,[...taken]));
 for(const x of [account.account_id,otherAccount])await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(lair_state,'{map,moved}','true') where account_id=$1",[x]);
 await set(account.account_id,9);await set(otherAccount,9);const move=(e,c,id=randomUUID())=>e.v04.lair("move:"+c+":5",id),before=await owner.unsafe("select account_id,lair_state-'map'-'last'-'clanLevel' as rest from clan_empire.characters order by account_id");
 await assert.rejects(move(a,await homeOf(other)),/cell_taken/);await assert.rejects(a.v04.lair("move:"+free[0],randomUUID()),/lair_unavailable/);assert.equal(await gems(a),9);
 const race=await Promise.allSettled([move(a,free[0]),move(other,free[0])]);assert.deepEqual(race.map(x=>x.status).sort(),["fulfilled","rejected"]);assert.deepEqual([await gems(a),await gems(other)].sort(),[4,9]);
 const winner=race[0].status==="fulfilled"?a:other,loser=winner===a?other:a;assert.equal(await homeOf(winner),free[0]);await unthrottle();
 await assert.rejects(move(winner,free[1]),/insufficient_crystals/);const moveId=randomUUID();await move(loser,free[1],moveId);await move(loser,free[1],moveId);assert.equal(await gems(loser),4);
 const calm=(await winner.readSnapshot()).lair.map.calm;assert.ok(calm>Date.now()+7*3600000);await assert.rejects(winner.v04.lair("strike:"+free[1]+":0.0.5",randomUUID()),/lair_unavailable/);
 assert.deepEqual(await owner.unsafe("select account_id,lair_state-'map'-'last'-'clanLevel' as rest from clan_empire.characters order by account_id"),before,"buildings, wood and warriors stay");
 const kinds=(await owner.unsafe("select split_part(event_key,':',1) k,count(*)::int n,sum(crystals_delta)::int c from clan_empire.wallet_events where event_key ~ '^(name|form|clan|move):' group by 1 order by 1")).map(r=>[r.k,r.n,r.c]);
 assert.deepEqual(kinds,[["clan",2,-6],["form",4,-8],["move",2,-10],["name",2,-4]]);
 for(const x of [account.account_id,otherAccount])await owner.unsafe("update clan_empire.characters set lair_state=lair_state #- '{map,calm}' where account_id=$1",[x]);await unthrottle();
 console.log("PASS four services for crystals: paid once across devices, free refusals, one winner for a cell, nothing else changes, journal by kind, other accounts out of reach.");
 }
 // The notes of the board: real hunts, gold and experience only, once per period.
 {
 const quest=async(e,id)=>(await e.readSnapshot()).quests.find(q=>q.id===id),who=thirdAccount,mark=[];
 const hunt=async(won,at="clock_timestamp()")=>{const id=randomUUID();mark.push(id);await owner.unsafe("insert into clan_empire.hunt_receipts(account_id,request_id,enemy_id,result,created_at) values($1,$2,'forest_beast',jsonb_build_object('enemyId','forest_beast','victory',$3::boolean),"+at+")",[who,id,won]);};
 const third2=await launch(allowedIds[2]);await unthrottle();
 {
  // The gift of the day needs the check-in of the same day, and two devices get one of each.
  const day=Math.floor(Date.now()/86400000),start=await third.readSnapshot();assert.deepEqual([start.lair.gifts.n,start.lair.gifts.week],[0,false]);
  if(!start.daily.lastClaim){await assert.rejects(third.v04.lair("week:"+day,randomUUID()),/lair_unavailable/);await third.v04.daily(randomUUID());}
  const {lastClaim}=(await third.readSnapshot()).daily;await unthrottle();
  const week=await Promise.allSettled([third.v04.lair("week:"+day,randomUUID()),third2.v04.lair("week:"+day,randomUUID())]);assert.equal(week.filter(r=>r.status==="fulfilled").length,1,JSON.stringify(week.map(r=>r.reason?.message)));
  const paid=week.find(r=>r.status==="fulfilled").value,had=await third.readSnapshot();assert.equal(paid.gifts[0].gold,start.character.level*lastClaim.step);assert.equal(had.lair.gifts.week,true);
  const chest=await Promise.allSettled([third.v04.lair("chest:0",randomUUID()),third2.v04.lair("chest:0",randomUUID())]);assert.equal(chest.filter(r=>r.status==="fulfilled").length,1);
  assert.equal((await third.readSnapshot()).lair.gifts.n,1);await unthrottle();
 }
 assert.equal((await third.readSnapshot()).wilds.quests,true);assert.equal((await quest(third,"daily_hunts")).progress,0);
 await hunt(true);await hunt(false);await hunt(true,"clock_timestamp()-interval '15 days'");
 await assert.rejects(third.v04.quest("daily_hunts",randomUUID()),/quest_incomplete/);await assert.rejects(third.v04.quest("daily_wins",randomUUID()),/quest_incomplete/);await assert.rejects(third.v04.quest("toString",randomUUID()));
 await hunt(false);assert.deepEqual([(await quest(third,"daily_hunts")).progress,(await quest(third,"daily_wins")).progress],[3,1]);
 // One step below level ten: the reward crosses it and opens the title.
 const [saved]=await owner.unsafe("select total_xp::text as xp from clan_empire.characters where account_id=$1",[who]),ten=(await third.readSnapshot()).character;
 let border=0;for(let xp=0;progression(xp,DEFAULT_RULES).level<10;xp+=5)border=xp;
 await owner.unsafe("update clan_empire.characters set total_xp=$2 where account_id=$1",[who,border]);await owner.unsafe("delete from clan_empire.character_achievements where account_id=$1 and achievement_id='level_10'",[who]);
 const old=await third.readSnapshot(),dusty=old.lair.dust,paid=await Promise.all([third.v04.quest("daily_hunts",randomUUID()),third2.v04.quest("daily_hunts",randomUUID())]);
 assert.deepEqual(paid.map(r=>r.alreadyClaimed).sort(),[false,true]);for(const r of paid)assert.deepEqual(r.reward,{gold:15,crystals:0,xp:30,dust:{q:1}});
 const now=await third.readSnapshot();assert.deepEqual([now.wallet.gold-old.wallet.gold,now.wallet.crystals-old.wallet.crystals,now.character.totalXp-old.character.totalXp],[15,0,30]);assert.equal((await quest(third2,"daily_hunts")).claimed,true);
 assert.deepEqual([old.character.level,now.character.level],[9,10]);assert.ok(now.achievements.includes("level_10"));
 // A week of hunting: its crystals are not paid, wherever the catalog still names them.
 for(let i=0;i<17;i++)await hunt(true);await unthrottle();const week=await third.v04.quest("weekly_hunts",randomUUID());assert.deepEqual(week.reward,{gold:100,crystals:0,xp:150,dust:{h:1}});await third.v04.quest("weekly_wins",randomUUID());
 const [{dust}]=await owner.unsafe("select lair_state->'dust' as dust from clan_empire.characters where account_id=$1",[who]);assert.deepEqual([dust.q-dusty.q,dust.h-dusty.h],[1,2],"moon dust once per claim");
 const end=await third.readSnapshot();assert.deepEqual([end.wallet.gold-now.wallet.gold,end.wallet.crystals-now.wallet.crystals,end.character.totalXp-now.character.totalXp],[250,0,350]);assert.equal((await quest(other,"daily_hunts")).claimed,false);
 const log=await owner.unsafe("select event_type,count(*)::int as n from clan_empire.character_chronicle where account_id=$1 and event_key like 'quest%' group by 1 order by 1",[who]);assert.equal(log.find(r=>r.event_type==="quest_claim").n,3);
 // Nobody claims for another wolf, and no role pays itself.
 const asTrainer=(as,q,args)=>runtime.begin(async tx=>{await tx.unsafe("select set_config('clan_empire.alpha_account',$1,true)",[as]);await tx.unsafe("set local role render_alpha_training");return tx.unsafe(q,args);});
 await assert.rejects(asTrainer(otherAccount,"select clan_empire.claim_quest_v1($1::uuid,'daily_wins')",[who]),{code:"42501"});await assert.rejects(runtime.unsafe("select clan_empire.claim_quest_v1($1::uuid,'daily_wins')",[who]),{code:"42501"});
 for(const q of ["select clan_empire.claim_quest('"+who+"','daily_wins')","select * from clan_empire.quest_claims","insert into clan_empire.quest_claims(account_id,quest_id,period_start,reward) values('"+who+"','daily_wins',now(),'{}')","select clan_empire.apply_wallet_event('"+who+"','x',1,0)"])await assert.rejects(asTrainer(who,q,[]),{code:"42501"});
 await owner.unsafe("delete from clan_empire.hunt_receipts where request_id=any($1::uuid[])",[mark]);await owner.unsafe("update clan_empire.characters set total_xp=$2 where account_id=$1",[who,saved.xp]);
 await owner.unsafe("update clan_empire.wallets set gold=gold-265 where account_id=$1",[who]);await owner.unsafe("delete from clan_empire.wallet_events where account_id=$1 and event_key like 'quest:%'",[who]);await owner.unsafe("delete from clan_empire.quest_claims where account_id=$1",[who]);await unthrottle();
 console.log("PASS quest rewards: real hunts only, once across devices, gold and experience without crystals, level title opened, other accounts out of reach.");
 }
 const ours=(await page(a)).clans.find(c=>c.name==="Ночная стая").id,theirs=(await page(a)).clans.find(c=>c.name==="Red Moon").id;
 assert.equal((await page(third)).mine,null);await unthrottle();
 // A wolf asked for by two clans at the same moment ends up in exactly one.
 await clan(third,"ask:"+ours);const h3=(await third.readSnapshot()).lair.map.home;await clan(other,"invite:"+h3);
 const ask=(await page(a)).mine.asks;assert.equal(ask.length,1);assert.deepEqual((await page(third)).invites.map(c=>c.id),[theirs]);{const [{leader,by}]=(await page(third)).invites;assert.ok(leader&&by.name===leader&&by.role==="leader");assert.ok((await page(third)).clans.every(c=>c.leader));}
 const race=await Promise.allSettled([clan(a,"take:"+ask[0].key),clan(third,"join:"+theirs)]);assert.deepEqual(race.map(x=>x.status).sort(),["fulfilled","rejected"]);
 assert.equal((await owner.unsafe("select count(*)::int n from clan_empire.clan_members where account_id=$1",[thirdAccount]))[0].n,1);assert.equal((await owner.unsafe("select count(*)::int n from clan_empire.clan_offers"))[0].n,0);
 await clan(third,"leave");await clan(third,"ask:"+ours);await clan(a,"take:"+(await page(a)).mine.asks[0].key);await unthrottle();
 // Clanmates cannot be raided, strangers can; ordinary members manage nobody.
 const h1=await homeOf(a),h2=await homeOf(other);await assert.rejects(a.v04.lair("spy:"+h3,randomUUID()),/lair_unavailable/);await a.v04.lair("spy:"+h2,randomUUID());
 const seenMap=await mapOf(third);assert.equal(seenMap.clan.role,"member");assert.deepEqual(seenMap.players.find(p=>p.home===h1).clan,{name:"Ночная стая",crest:1,mine:true});assert.equal(seenMap.players.find(p=>p.home===h2).clan.mine,undefined);
 const wolf=async(e,name)=>(await page(e)).mine.members.find(name),chief=(await wolf(third,m=>m.role==="leader")).key;
 await refused(third,"kick:"+chief);await refused(third,"invite:"+h2);await refused(third,"link:+abcdef");await refused(a,"leave");assert.deepEqual((await page(third)).mine.asks,[]);
 // Gold and wood reach the treasury once.
 const giveId=randomUUID(),old=await third.readSnapshot();await third.v04.lair("clan-give:100.50",giveId);await third.v04.lair("clan-give:100.50",giveId);const paidNow=await third.readSnapshot(),safe=(await page(a)).mine;
 assert.equal(old.wallet.gold-paidNow.wallet.gold,100);assert.ok(paidNow.lair.wood<old.lair.wood);assert.deepEqual([safe.gold,safe.wood],[100,50]);
 await refused(third,"give:1000000.0",/insufficient_gold/);await refused(third,"give:0.1000000",/insufficient_materials/);assert.equal((await page(a)).mine.gold,100);await unthrottle();
 // The palace: one squad across devices, one battle for everybody, paid to the treasury once.
 {
 const keep=await owner.unsafe("select account_id,lair_state from clan_empire.characters"),forts=async e=>(await mapOf(e)).forts,rows=()=>owner.unsafe("select id,state from clan_empire.forts order by id");
 await owner.unsafe("update clan_empire.characters set energy=100,energy_at=clock_timestamp()");for(const q of ["select * from clan_empire.forts","update clan_empire.forts set state='{}'","select clan_empire.forts_world_v1('"+thirdAccount+"')"])await assert.rejects(asHunter(thirdAccount,q,[]),{code:"42501"});
 for(const q of ["lock_forts_v2($1::uuid,true)","save_forts_v1($1::uuid,'{}'::jsonb)"])await assert.rejects(asHunter(randomUUID(),"select clan_empire."+q,[account.account_id]),{code:"42501"});
 assert.ok((await forts(a)).list.every(f=>f.owner===null));assert.equal((await rows()).length,4);
 for(const x of [account.account_id,otherAccount,thirdAccount])await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(lair_state,'{army,units}','{\"scout\":0,\"guard\":0,\"fang\":300}') where account_id=$1",[x]);
 const goId=randomUUID(),sent=await Promise.all([a.v04.lair("fort-send:1:0.0.150",goId),b.v04.lair("fort-send:1:0.0.150",goId)]);assert.deepEqual(sent[0],sent[1]);
 await Promise.all([third.v04.lair("fort-send:1:0.0.100",randomUUID())]);await unthrottle();
 await assert.rejects(a.v04.lair("fort-send:1:0.0.151",randomUUID()),/lair_unavailable/);await assert.rejects(a.v04.lair("fort-home",randomUUID()),/lair_unavailable/);
 assert.deepEqual((await rows()).map(r=>(r.state.coming??[]).length),[2,0,0,0]);await forgotten();const way=await forts(other);assert.equal(way.moving.length,2);assert.equal(way.me,null);
 // Three hours pass: dice that win are put into the saved squads.
 const past=async(ms,win)=>{for(const r of await rows()){if(!r.state.coming)continue;const back=l=>l.map(x=>({...x,...(x.start!==undefined?{start:x.start-ms,there:x.there-ms,...(win?{r:3}:{})}:{at:x.at-ms})}));
  await owner.unsafe("update clan_empire.forts set state=$2::text::jsonb where id=$1",[r.id,JSON.stringify({...r.state,since:Math.max(0,r.state.since-ms),paid:Math.max(0,r.state.paid-ms),truce:Math.max(0,r.state.truce-ms),coming:back(r.state.coming),squads:back(r.state.squads),gone:back(r.state.gone)})]);}};
 await past(3*3600000+600000,true);await forgotten();rung.length=0;await owner.unsafe("update clan_empire.forts set state=state-'told' where id=1");const seen=await forts(a),same=await forts(other);
 for(let i=0;i<40&&rung.length<2;i++)await new Promise(r=>setTimeout(r,50));
 assert.deepEqual(seen.list.map(f=>f.owner?.name??null),["Ночная стая"]);assert.deepEqual([same.list[0].hidden,same.list[0].squads,same.list[0].coming],[true,[],[]],"another clan sees no defenders");assert.equal(seen.list[0].hidden,undefined);assert.equal(seen.list[0].squads.length,2);assert.equal(seen.me.phase,"in");
 for(const x of [account.account_id,thirdAccount,otherAccount,ours,theirs])assert.ok(!JSON.stringify(seen).includes(x));
 // The bot tells the whole clan of the taken palace, once, however many read the map; the report is for the clans that fought.
 {const e=seen.list[0].log[0];assert.equal(e.report.side,"atk");assert.equal(e.report.duels[0].won,true);assert.equal(same.list[0].log[0].report,undefined);
  if(Date.now()-e.at<1700000){assert.equal(new Set(rung.map(m=>m[0])).size,2);assert.equal(rung.length,2);}
  else{assert.deepEqual(rung,[],"too old to tell");await owner.unsafe("update clan_empire.forts set state=state||$1::text::jsonb where id=1",[JSON.stringify({log:[{at:Date.now()-60000,name:"W",clan:"Ночная стая",won:true,c:ours,o:null,foe:null,n:9,a:9,duels:[{d:9,won:true}],left:1}]})]);await forgotten();await forts(a);await forts(third);for(let i=0;i<40&&rung.length<2;i++)await new Promise(r=>setTimeout(r,50));await forgotten();await forts(a);await new Promise(r=>setTimeout(r,200));
   assert.equal(rung.length,2);assert.equal(new Set(rung.map(m=>m[0])).size,2);assert.ok(rung.every(m=>m[2].includes("🏆")));assert.ok((await rows())[0].state.told>0);}
 }
 // Scouts for crystals: two devices, one payment; the clan inside has nothing to buy.
 {await unthrottle();await owner.unsafe("insert into clan_empire.wallets(account_id,gold,crystals) values($1,0,0) on conflict do nothing",[otherAccount]);const purse=async()=>Number((await owner.unsafe("select crystals from clan_empire.wallets where account_id=$1",[otherAccount]))[0].crystals),had=await purse();
  if(had<25){await assert.rejects(other.v04.lair("fort-spy:25",randomUUID()),/insufficient_crystals/);await owner.unsafe("select clan_empire.apply_wallet_event($1::uuid,'ci:scout',0,25)",[otherAccount]);}const full=await purse();await unthrottle();
  const scoutId=randomUUID(),two=await Promise.all([other.v04.lair("fort-spy:25",scoutId),other.v04.lair("fort-spy:25",scoutId)]);assert.deepEqual(two[0],two[1]);assert.equal(await purse(),full-25);await unthrottle();await assert.rejects(a.v04.lair("fort-spy:25",randomUUID()),/lair_unavailable/);
  const {scout}=(await other.readSnapshot()).lair.map;assert.deepEqual([scout.clan,scout.n,scout.wolves,scout.defense],["Ночная стая",2,seen.list[0].squads.reduce((n,s)=>n+s.n,0),seen.list[0].squads.reduce((n,s)=>n+s.defense,0)]);await unthrottle();
  if(full===had)await owner.unsafe("select clan_empire.apply_wallet_event($1::uuid,'ci:scout:back',0,25)",[otherAccount]);assert.equal(await purse(),had);}
 // A second squad of the same wolf follows the first and comes home with it.
 await unthrottle();const extra=randomUUID(),more=await Promise.all([a.v04.lair("fort-send:1:0.0.50",extra),b.v04.lair("fort-send:1:0.0.50",extra)]);assert.deepEqual(more[0],more[1]);assert.equal((await a.readSnapshot()).lair.army.more.length,1);await past(3*3600000+600000,true);await forgotten();assert.deepEqual((await forts(a)).mine.map(m=>m.phase),["in","in"]);
 assert.equal((await a.v04.lair("herald:uk",randomUUID())).herald,"uk");assert.equal((await a.readSnapshot()).lair.herald,"uk");await unthrottle();
 // The prize: two devices, one payment; the other clan gets nothing; a second try is refused.
 {await unthrottle();assert.ok(seen.prize>Date.now());assert.equal(same.prize,undefined);const was=(await a.readSnapshot()).wallet,prizeId=randomUUID(),two=await Promise.all([a.v04.lair("fort-prize",prizeId),b.v04.lair("fort-prize",prizeId)]);assert.deepEqual(two[0],two[1]);await unthrottle();
  for(const e of [a,b,other])await assert.rejects(e.v04.lair("fort-prize",randomUUID()),/lair_unavailable/);const then=await a.readSnapshot();assert.deepEqual([then.wallet.gold-was.gold,then.wallet.crystals-was.crystals,then.lair.palace],[1000,15,true]);
  await owner.unsafe("select clan_empire.apply_wallet_event($1::uuid,'ci:prize:back',-1000,-15)",[account.account_id]);await unthrottle();}
 const pending=(await page(third)).mine;assert.deepEqual(pending.forts,[1]);assert.ok(pending.gold>100&&(pending.gold-100)%80===0,"earned "+pending.gold);
 const backId=randomUUID(),called=await Promise.all([a.v04.lair("fort-back",backId),b.v04.lair("fort-back",backId)]);assert.deepEqual(called[0],called[1]);await unthrottle();await assert.rejects(other.v04.lair("fort-send:1:0.0.150",randomUUID()),/lair_unavailable/,"the truce");await unthrottle();
 const kept=(await page(third)).mine;assert.deepEqual([kept.gold,kept.wood],[pending.gold,pending.wood]);assert.equal(Number((await owner.unsafe("select gold from clan_empire.clans where id=$1",[ours]))[0].gold),kept.gold);
 await assert.rejects(a.v04.lair("fort-home",randomUUID()),/lair_unavailable/);await past(3600000,false);
 const homeId=randomUUID(),came=await Promise.all([a.v04.lair("fort-home",homeId),b.v04.lair("fort-home",homeId)]);assert.deepEqual(came[0],came[1]);assert.equal(came[0].why,"recall");assert.equal((await forts(a)).me,null);
 const army=(await a.readSnapshot()).lair.army;assert.equal(army.fort,undefined);assert.equal(army.units[2].ready+army.units[2].hurt,300);
 for(const x of keep)if(x.lair_state)await owner.unsafe("update clan_empire.characters set lair_state=$2::text::jsonb where account_id=$1",[x.account_id,JSON.stringify(x.lair_state)]);
 // The treasury raises the level: only the leader, one level at a time, one payment for two devices.
 {
 const bank=async()=>(await owner.unsafe("select level,gold::int,wood::int from clan_empire.clans where id=$1",[ours]))[0];await owner.unsafe("update clan_empire.forts set state='{}'");await unthrottle();
 await owner.unsafe("update clan_empire.clans set gold=4999,wood=9000,level=1 where id=$1",[ours]);await refused(a,"grow:2",/clan_treasury_low/);await owner.unsafe("update clan_empire.clans set gold=30000 where id=$1",[ours]);
 await refused(third,"grow:2");await refused(a,"grow:3");const lift=await Promise.allSettled([clan(a,"grow:2"),clan(b,"grow:2")]);assert.deepEqual(lift.map(x=>x.status).sort(),["fulfilled","rejected"]);
 assert.deepEqual(await bank(),{level:2,gold:25000,wood:7000});await clan(a,"grow:3");assert.deepEqual(await bank(),{level:3,gold:5000,wood:1000});assert.equal((await page(a)).mine.level,3);await unthrottle();
 }
 await owner.unsafe("update clan_empire.forts set state='{}'");await owner.unsafe("update clan_empire.clans set gold=100,wood=50 where id=$1",[ours]);await unthrottle();
 console.log("PASS palace: hidden before, one battle for every device, a second squad, one message to each of the clan, a truce for the other clan, treasury paid once, everybody home, tables out of reach.");
 }
 // The fire: real events with their own dates, once across devices, for the pack only.
 {
 const fire=e=>e.v04.fire(),kinds=p=>p.voices.map(v=>v.kind),memory=(p,kind)=>p.memories.find(m=>m.kind===kind);assert.equal((await a.readSnapshot()).wilds.fire,true);
 const early=await fire(a);assert.equal(memory(early,"clan").detail,"Ночная стая");assert.equal(memory(early,"den").at,null,"an old upgrade has no invented day");assert.ok(memory(early,"hunt").at>0);
 const [win]=await owner.unsafe("select floor(extract(epoch from min(created_at))*1000)::bigint as at from clan_empire.hunt_receipts where account_id=$1 and result->>'victory'='true' and enemy_id not in ('forest_guardian','blood_fang','cursed_werewolf','ancient_alpha','dark_lord')",[account.account_id]);assert.equal(memory(early,"hunt").at,Number(win.at));
 assert.deepEqual(kinds(early).slice(0,2),["gift","joined"]);assert.equal(early.voices[0].detail,"100.50");assert.equal(kinds(early).at(-1),"founded");
 // Building work that ended an hour ago, a squad at the gate and a fallen giant.
 // The level this test wrote by hand is not a day to remember.
 await owner.unsafe("delete from clan_empire.wolf_memories where account_id=$1 and kind='den'",[thirdAccount]);await owner.unsafe("delete from clan_empire.clan_events where kind='den'");
 const hour=Date.now()-3600000,round=roundAt(Date.now()-48*3600000),keep=await owner.unsafe("select account_id,lair_state from clan_empire.characters");
 for(const x of [account.account_id,thirdAccount])await owner.unsafe("update clan_empire.characters set lair_state=(lair_state || $2::text::jsonb) || jsonb_build_object('map',(lair_state->'map') || $3::text::jsonb) where account_id=$1",[x,JSON.stringify({levels:{den:1,sawmill:1,store:4,barracks:5},build:{id:"den",to:2,start:hour-1000,end:hour},
  army:{units:{scout:0,guard:0,fang:0},train:null,raid:{id:"grove",units:{scout:0,guard:3,fang:30},start:hour-1000,end:hour,chance:1,loot:{gold:10,wood:1,materials:{}}},hurt:[],leaders:{}}}),JSON.stringify({boss:{n:round.n,hits:[[round.from+1000,15000]],paid:false}})]);
 const homeRun=randomUUID();await Promise.all([a.v04.lair("return",homeRun),b.v04.lair("return",homeRun)]);await third.v04.lair("return",randomUUID());
 await assert.rejects(third.v04.lair("return",randomUUID()),/lair_unavailable/);assert.equal((await third.v04.lair("trophy:"+round.n,randomUUID())).stage,5);
 await owner.unsafe("insert into clan_empire.material_stock(account_id,material_id,quantity) values($1,'meat',10) on conflict(account_id,material_id) do update set quantity=clan_empire.material_stock.quantity+10",[thirdAccount]);await owner.unsafe("update clan_empire.wallets set gold=gold+300 where account_id=$1",[thirdAccount]);
 await third.v04.lair("recruit:wind",randomUUID());await unthrottle();
 const beastId=randomUUID();await owner.unsafe("insert into clan_empire.hunt_receipts(account_id,request_id,enemy_id,result) values($1,$2,'blood_fang','{\"enemyId\":\"blood_fang\",\"victory\":true}')",[account.account_id,beastId]);
 const now=await fire(third),mine=await fire(a);assert.deepEqual(await fire(b),mine);
 assert.deepEqual([memory(now,"den").at,memory(now,"den").detail,memory(now,"raid").detail,memory(now,"raid").first,memory(now,"leader").detail,memory(now,"world").first],[hour,"2","grove",true,"wind",true]);
 assert.equal(memory(mine,"raid").first,false,"raids before the records are not denied");
 assert.deepEqual(kinds(now).slice(0,5),["beast","leader","world","raid","raid"]);assert.equal(now.voices.length,10);assert.equal(kinds(now).filter(k=>k==="raid").length,2);assert.deepEqual(now.voices.map(v=>v.at),now.voices.map(v=>v.at).sort((x,y)=>y-x));
 assert.equal(now.voices.find(v=>v.kind==="beast").name,mine.voices.find(v=>v.kind==="beast").name);
 // A second raid replaces the voice, never the memory; a refusal leaves no trace.
 const first=memory(now,"raid").at;await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(lair_state,'{army,raid}',$2::text::jsonb) where account_id=$1",[thirdAccount,JSON.stringify({id:"pass",units:{scout:0,guard:3,fang:0},start:hour-1000,end:hour,chance:1,loot:{gold:10,wood:1,materials:{}}})]);
 await third.v04.lair("return",randomUUID());await refused(third,"give:1000000.0",/insufficient_gold/);const again=await fire(third);assert.equal(memory(again,"raid").at,first);assert.equal(again.voices[0].detail,"pass");assert.equal(kinds(again).filter(k=>k==="raid").length,2);
 // Thirty rows at most, nobody else hears them, no role may write or read them.
 for(let i=0;i<40;i++)await owner.unsafe("select clan_empire.tell_clan_v1($1,$2,'leader','wind',clock_timestamp()-interval '1 day')",[ours,thirdAccount]);
 assert.equal((await owner.unsafe("select count(*)::int as n from clan_empire.clan_events where clan_id=$1",[ours]))[0].n,30);
 assert.ok((await fire(other)).voices.every(v=>["founded","joined","left"].includes(v.kind)));for(const p of [now,mine])for(const x of [account.account_id,thirdAccount,otherAccount,ours])assert.ok(!JSON.stringify(p).includes(x));
 for(const q of ["select * from clan_empire.clan_events","select * from clan_empire.wolf_memories","insert into clan_empire.wolf_memories(account_id,kind) values('"+thirdAccount+"','world')","select clan_empire.tell_clan_v1('"+ours+"','"+thirdAccount+"','raid','',now())"])await assert.rejects(asHunter(thirdAccount,q,[]),{code:"42501"});
 await owner.unsafe("delete from clan_empire.hunt_receipts where request_id=$1",[beastId]);
 for(const x of keep)if([account.account_id,thirdAccount].includes(x.account_id))await owner.unsafe("update clan_empire.characters set lair_state=$2::text::jsonb where account_id=$1",[x.account_id,JSON.stringify(x.lair_state)]);
 await unthrottle();console.log("PASS camp fire: true dates or none, one event across devices, the first stays, thirty voices at most, heard by the own pack only, tables out of reach.");
 }
 // Leadership moves, the old leader leaves, the last wolf closes the clan.
 const key3=(await wolf(a,m=>!m.me)).key;await clan(a,"raise:"+key3);assert.equal((await page(third)).mine.role,"officer");await refused(third,"lead:"+chief);await clan(a,"link:+abcdef");await clan(a,"lead:"+key3);
 const moved=(await page(third)).mine;assert.deepEqual([moved.role,moved.link,moved.members.length],["leader","+abcdef",2]);await clan(third,"lower:"+chief);await clan(third,"kick:"+chief);assert.equal((await page(a)).mine,null);
 {const v=(await third.v04.fire()).voices.map(x=>x.kind);assert.deepEqual(v.slice(0,2),["left","lead"]);const gone=await a.v04.fire();assert.deepEqual([gone.clan,gone.voices],[null,[]]);assert.ok(gone.memories.some(m=>m.kind==="clan"));}
 await clan(third,"leave");assert.deepEqual((await page(a)).clans.map(c=>c.name),["Red Moon"]);assert.equal((await owner.unsafe("select count(*)::int as n from clan_empire.clan_events where clan_id=$1",[ours]))[0].n,0);
 // Twenty is twenty, even when two last places are taken at once.
 const dummies=[];for(let i=0;i<18;i++){const [d]=await owner.unsafe("insert into clan_empire.accounts default values returning id").catch(e=>{throw e;});dummies.push(d.id);await owner.unsafe("insert into clan_empire.clan_members(account_id,clan_id,role) values($1,$2,'member')",[d.id,theirs]);}
 await clan(a,"ask:"+theirs);await clan(third,"ask:"+theirs);
 const queue=await owner.unsafe("select key from clan_empire.clan_offers where clan_id=$1",[theirs]),last2=await Promise.allSettled(queue.map(o=>clan(other,"take:"+o.key)));
 assert.deepEqual(last2.map(x=>x.status).sort(),["fulfilled","rejected"]);assert.match(last2.find(x=>x.reason).reason.message,/clan_full/);
 await owner.unsafe("delete from clan_empire.clans");for(const id of dummies)await owner.unsafe("delete from clan_empire.wolf_memories where account_id=$1",[id]);for(const id of dummies)await owner.unsafe("delete from clan_empire.accounts where id=$1",[id]);
 for(const x of [otherAccount,thirdAccount])await owner.unsafe("update clan_empire.characters set lair_state=null where account_id=$1",[x]);
 await unthrottle();
 console.log("PASS clans migration: rows unchanged, hidden before, one clan per wolf, one payment, no raids between clanmates, twenty at most, tables out of reach, runtime audit.");
 }
 // The panel of players: one list for two devices, only names and looks leave.
 {
 await other.v04.online();const seen=await a.v04.players(),find=(p,name)=>p.players.find(x=>x.name===name),silver=find(seen,"Silver CI");
 assert.equal(seen.total,seen.players.length);assert.equal(seen.players[0].me,true);assert.equal(seen.players[0].online,undefined);
 assert.equal(silver.online,true);assert.equal(silver.friend,undefined);assert.equal(silver.form,"silver");
 const ids=await owner.unsafe("select account_id::text as id,subject from clan_empire.identities");for(const {id,subject} of ids)for(const secret of [id,subject])assert.ok(!JSON.stringify(seen).includes(secret));
 for(const role of ["clan_empire_runtime","clan_empire_snapshot_v2_runtime"])for(const q of ["select * from clan_empire.friends","select clan_empire.player_key_v1(gen_random_uuid())"])await assert.rejects(runtime.begin(async tx=>{await tx.unsafe("set local role "+role);await tx.unsafe(q);}),{code:"42501"});
 const [r1,r2]=await Promise.all([a.v04.friend(silver.key,true),b.v04.friend(silver.key,true)]);assert.deepEqual(r1,r2);assert.equal(r1.friend,true);
 assert.equal((await owner.unsafe("select count(*)::int as n from clan_empire.friends"))[0].n,1);
 assert.equal(find(await b.v04.players(),"Silver CI").friend,true);assert.ok((await other.v04.players()).players.every(p=>!p.friend));
 await assert.rejects(a.v04.friend(seen.players[0].key,true),/player_unavailable/);await assert.rejects(a.v04.friend("0".repeat(32),true),/player_unavailable/);await assert.rejects(a.v04.friend("x",true),/service_unavailable/);
 const crowd=[];for(let i=0;i<99;i++){const [d]=await owner.unsafe("insert into clan_empire.accounts default values returning id");crowd.push(d.id);await owner.unsafe("insert into clan_empire.friends(account_id,friend_id) values($1,$2)",[account.account_id,d.id]);}
 const grey=find(await a.v04.players(),"Grey CI").key;await assert.rejects(a.v04.friend(grey,true),/friends_full/);assert.equal((await a.v04.friend(silver.key,true)).friend,true);
 assert.equal((await a.v04.friend(silver.key,false)).friend,false);assert.equal((await a.v04.friend(silver.key,false)).friend,false);
 const last=await Promise.allSettled([a.v04.friend(grey,true),b.v04.friend(silver.key,true)]);assert.deepEqual(last.map(x=>x.status).sort(),["fulfilled","rejected"]);
 await owner.unsafe("delete from clan_empire.friends");for(const id of crowd)await owner.unsafe("delete from clan_empire.accounts where id=$1",[id]);
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);await unthrottle();
 console.log("PASS players migration: hidden before, one friend across devices, a hundred at most, no ids in the answer, tables out of reach, runtime audit.");
 }
 // The camp of any other wolf, friend or not: what can be seen, never what scouts are paid for.
 {
 const page=await a.v04.players(),silver=page.players.find(x=>x.name==="Silver CI");assert.equal(page.yards,true);assert.equal(silver.friend,undefined);
 const [keep]=await owner.unsafe("select lair_state,wild_state from clan_empire.characters where account_id=$1",[otherAccount]);
 const lay=(l,w)=>owner.unsafe("update clan_empire.characters set lair_state=nullif($2::text::jsonb,'null'::jsonb),wild_state=nullif($3::text::jsonb,'null'::jsonb) where account_id=$1",[otherAccount,JSON.stringify(l),JSON.stringify(w)]);
 await lay(null,null);const bare=await a.v04.yard(silver.key);assert.deepEqual([bare.form,bare.levels,bare.pit],["silver",null,"common"]);
 await lay({v:1,levels:{den:4,sawmill:3,store:2,barracks:5},build:{id:"den",to:5,start:1,end:2},wood:777,army:{units:{fang:33}}},{pit:{own:["moon"],on:"moon"},xp:5});
 const worn=await owner.unsafe("select t.slot,t.rarity from clan_empire.inventory_items i join clan_empire.item_templates t on t.id=i.template_id where i.account_id=$1 and i.equipped order by 1",[otherAccount]);
 const [x,y]=await Promise.all([a.v04.yard(silver.key),b.v04.yard(silver.key)]);assert.deepEqual(x,y);assert.deepEqual(x,{key:silver.key,form:"silver",levels:{den:5,sawmill:3,store:2,barracks:5},pit:"moon",worn:worn.filter(r=>!["ring","artifact"].includes(r.slot)).map(r=>({...r}))});
 for(const secret of ["777","33","wood","army",otherAccount,allowedIds[1]])assert.ok(!JSON.stringify({...x,key:""}).includes(secret));
 await assert.rejects(a.v04.yard("0".repeat(32)),/player_unavailable/);await assert.rejects(a.v04.yard("x"),/service_unavailable/);
 await assert.rejects(runtime.unsafe("select clan_empire.read_yard_v1('x','1','x')"),{code:"42501"});
 assert.equal((await runtime.begin(async tx=>{await tx.unsafe("set local role clan_empire_snapshot_v2_runtime");return tx.unsafe("select clan_empire.read_yard_v1('x','1',$1) as y",[silver.key]);}))[0].y,null,"no session, no yard");
 await lay(keep.lair_state,keep.wild_state);
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);await unthrottle();
 console.log("PASS yards: any wolf, friend or not, the same for two devices, finished work counted, no stock, warriors or ids, sessions only.");
 }
 // New prices: what the shop shows is what is paid, a former receipt is not touched, the sale and the forge stay.
 {
 await owner.unsafe("select clan_empire.apply_wallet_event($1::uuid,'ci:prices:seed',2000,0)",[account.account_id]);await unthrottle();
 const rows=await a.shop.catalog(),row=id=>rows.find(r=>r.templateId===id),had=await a.readSnapshot(),id=randomUUID();
 assert.deepEqual(["helmet_common","gloves_uncommon","shield_rare","ring_epic","weapon_legendary"].map(x=>[row(x).gold,row(x).saleGold,row(x).minLevel]),[[150,25,1],[525,87,10],[1800,300,25],[6750,1125,50],[27000,4500,100]]);
 const [one,two]=await Promise.all([a.shop.purchase("gloves_common",id),b.shop.purchase("gloves_common",id)]);
 assert.deepEqual(one,two);assert.equal(one.goldPaid,150);assert.equal(one.goldAfter,had.wallet.gold-150);
 assert.equal((await a.shop.purchase("helmet_common",purchaseId)).goldPaid,100);
 await assert.rejects(a.shop.purchase("weapon_legendary",randomUUID()),/purchase_rejected/);
 await a.inventory.change(one.itemId,"sell");assert.equal((await a.readSnapshot()).wallet.gold,had.wallet.gold-125);
 const [paid]=await owner.unsafe("select sum(-gold_delta)::int as n from clan_empire.wallet_events where account_id=$1 and event_key=$2",[account.account_id,"shop:"+id]);assert.equal(paid.n,150);
 await assert.rejects(runtime.unsafe("select clan_empire.debit_shop_gold($1,$2,'helmet_common')",[account.account_id,randomUUID()]),{code:"42501"});
 const owners=await owner.unsafe("select p.proname,pg_get_userbyid(p.proowner) as o from pg_proc p where p.proname in ('debit_shop_gold','purchase_shop_item') order by 1");assert.equal(owners[1].o,"clan_empire_shop_owner");
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);await unthrottle();
 console.log("PASS prices: half as much again in the shop, former receipts, sale prices, levels and owners kept, one debit for two devices, runtime audit.");
 }
 // A present from the owner: one resource of one wolf grows, once, nothing else moves.
 {
 const all=()=>owner.unsafe("select (select jsonb_agg(m order by m.account_id,m.material_id) from clan_empire.material_stock m) as stock,(select jsonb_agg(w order by w.account_id) from clan_empire.wallets w) as purse,(select md5(string_agg(c::text,'' order by c.account_id)) from clan_empire.characters c) as wolves");
 const wolf=(await other.readSnapshot()).character.gameId,order=giftOrder(wolf+" bone 1"),[was]=await all();
 const bones=s=>Number(s.stock.find(m=>m.account_id===otherAccount&&m.material_id==="bone")?.quantity??0),rest=s=>[s.purse,s.wolves,s.stock.filter(m=>m.account_id!==otherAccount||m.material_id!=="bone")];
 await assert.rejects(giveGift(owner,{...order,wolf:randomUUID()}),/gift_unknown_wolf/);await assert.rejects(giveGift(runtime,order),/wrong_database_identity/);assert.deepEqual((await all())[0],was);
 assert.equal(await giveGift(owner,order),"given");assert.equal(await giveGift(owner,order),"already_given");
 const [now]=await all();assert.equal(bones(now),bones(was)+1);assert.deepEqual(rest(now),rest(was));
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);await unthrottle();
 console.log("PASS present: one resource of one wolf, once, purse and other wolves unchanged.");
 }
 // Invitations: only a new account through a personal link, paid once, after growing.
 {
 const mine=await a.v04.invites(),link=mine.link,xp=(subject,n)=>owner.unsafe("update clan_empire.characters set total_xp=$2 where account_id=(select account_id from clan_empire.identities where subject=$1)",[subject,n]);
 const act=(e,c,id=randomUUID())=>e.v04.lair(c,id),guests=[];
 const kept=await owner.unsafe("select account_id,lair_state,total_xp from clan_empire.characters where account_id=$1",[account.account_id]);
 await owner.unsafe("update clan_empire.characters set lair_state=null");await act(a,"found");await unthrottle();
 // Existing players and the inviter do not count, whatever link they open.
 await launch(allowedIds[0],undefined,undefined,link);await launch(allowedIds[1],undefined,undefined,link);
 // Only a few logins fit into ten minutes; the checks below need that place.
 await owner.unsafe("delete from clan_empire.telegram_sessions where token_hash=(select token_hash from clan_empire.telegram_sessions where subject=$1 order by issued_at desc limit 1)",[allowedIds[1]]);
 assert.equal((await owner.unsafe("select count(*)::int as n from clan_empire.referrals"))[0].n,0);
 for(let i=0;i<5;i++){
  const id="2234567890"+i;allowedIds.push(id);await unthrottle();
  // The first link wins: a later one from somebody else changes nothing.
  const peek=await fetch(local+"/v1/session/login",{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({proof:proof(id,link)})});assert.equal(peek.status,200);
  guests.push({id,e:await launch(id,"Guest "+"ABCDE"[i],i?"black":"shadow",(await other.v04.invites()).link)});
 }
 assert.equal((await other.v04.invites()).count,0);
 let page=await a.v04.invites();assert.deepEqual([page.count,page.grown,page.today,page.total],[5,0,0,0]);assert.equal(page.friends[0].name,"Guest E");
 const keyOf=async n=>(await a.v04.invites()).friends.find(f=>f.name==="Guest "+n).key,first=await keyOf("A"),g=guests[0].e;
 await assert.rejects(act(a,`pack-reward:${first}:5`),/lair_unavailable/);await assert.rejects(act(a,"pack-gift:1"),/lair_unavailable/);await assert.rejects(act(g,"pack-gift:1"),/lair_unavailable/);
 const gold=async e=>(await e.readSnapshot()).wallet.gold,had=await gold(g);assert.equal((await act(g,"found")).welcome,100);assert.equal((await g.v04.invites()).gift.name,"Wolf CI");
 await act(g,"found");await assert.rejects(act(g,"pack-gift:1"),/lair_unavailable/);await assert.rejects(act(g,"pack-gift:5"),/lair_unavailable/);assert.equal(await gold(g),had+100);
 await xp(guests[0].id,999);await assert.rejects(act(a,`pack-reward:${first}:5`),/lair_unavailable/);
 for(const x of guests)await xp(x.id,1000);await unthrottle();
 assert.equal(await gold(g),had+200);await assert.rejects(act(g,"pack-gift:5"),/lair_unavailable/);assert.equal(await gold(g),had+200);assert.equal((await a.v04.players()).players[0].leader,true);assert.ok((await a.v04.players()).players.slice(1).every(p=>!p.leader));
 // Two devices, one payment; somebody else's friend pays nothing.
 const before=await gold(a),race=await Promise.allSettled([act(a,`pack-reward:${first}:5`),act(b,`pack-reward:${first}:5`)]);assert.deepEqual(race.map(x=>x.status).sort(),["fulfilled","rejected"]);assert.equal(await gold(a),before+150);
 await act(other,"found");await assert.rejects(act(other,`pack-reward:${first}:5`),/lair_unavailable/);
 const second=await keyOf("B"),third=await keyOf("C"),fourth=await keyOf("D"),same=randomUUID(),paid=await act(a,`pack-reward:${second}:5`,same);assert.deepEqual(await act(a,`pack-reward:${second}:5`,same),paid);
 // The third and the fourth together: the limit of the day holds for both devices.
 const rush=await Promise.allSettled([act(a,`pack-reward:${third}:5`),act(b,`pack-reward:${fourth}:5`)]);assert.deepEqual(rush.map(x=>x.status).sort(),["fulfilled","rejected"]);assert.match(rush.find(x=>x.reason).reason.message,/reward_limit/);
 assert.equal(await gold(a),before+450);await owner.unsafe("update clan_empire.referrals set friend5_at=friend5_at-interval '1 day'");await xp(guests[0].id,10500);await unthrottle();
 const ore=(await a.readSnapshot()).materials.ore??0;await act(a,`pack-reward:${first}:15`);assert.equal((await a.readSnapshot()).materials.ore,ore+3);assert.equal(await gold(a),before+750);
 page=await a.v04.invites();assert.deepEqual([page.today,page.total,page.grown],[1,4,5]);
 // Thirty in all, even on another day.
 for(let i=0;i<26;i++)await owner.unsafe("insert into clan_empire.referrals(subject,inviter_id,friend5_at) values($1,$2,now()-interval '3 days')",[String(9000+i),account.account_id]);
 await assert.rejects(act(a,`pack-reward:${await keyOf("E")}:5`),/reward_limit/);
 const ids=await owner.unsafe("select account_id::text as id,subject from clan_empire.identities");for(const {id,subject} of ids)for(const secret of [id,subject])assert.ok(!JSON.stringify(page).includes(secret));
 for(const role of ["clan_empire_runtime","clan_empire_snapshot_v2_runtime","render_alpha_hunt"])for(const q of ["select * from clan_empire.referrals","select clan_empire.claim_referral_v1(gen_random_uuid(),null,1)"])await assert.rejects(runtime.begin(async tx=>{await tx.unsafe("set local role "+role);await tx.unsafe(q);}),{code:"42501"});
 // Friends of friends. The chain is Wolf CI > A > B > C > D; twelve more wolves came by A.
 {
 const who=await owner.unsafe("select account_id::text as id,subject from clan_empire.identities"),idOf=subject=>who.find(x=>x.subject===subject).id,extra=Array.from({length:12},(_,i)=>String(7000+i));
 await owner.unsafe("delete from clan_empire.referrals where subject like '90__'");
 for(let i=1;i<4;i++)await owner.unsafe("update clan_empire.referrals set inviter_id=$2,created_at=now()-interval '1 hour' where subject=$1",[guests[i].id,idOf(guests[i-1].id)]);
 const circles=async e=>(await e.v04.invites()).circles,coins=async()=>Number((await owner.unsafe("select gold from clan_empire.wallets where account_id=$1",[account.account_id]))[0].gold);
 await unthrottle();assert.deepEqual(await circles(a),{count:2,ready:2,today:0,total:0});assert.deepEqual(await circles(other),{count:0,ready:0,today:0,total:0});
 await assert.rejects(act(other,"pack-circles"),/lair_unavailable/);
 // B is too young: only C pays. Two devices, one payment, and a repeated answer pays nothing more.
 await xp(guests[1].id,999);assert.equal((await circles(a)).ready,1);const start=await coins(),id=randomUUID();
 const twice=await Promise.allSettled([act(a,"pack-circles",id),act(b,"pack-circles")]);assert.deepEqual(twice.map(x=>x.status).sort(),["fulfilled","rejected"]);assert.equal(await coins(),start+50);
 if(twice[0].value)assert.deepEqual(await act(a,"pack-circles",id),twice[0].value);assert.equal(await coins(),start+50);
 // A has a chain too: C and D. The same wolf C pays both of its inviters, each once.
 assert.deepEqual(await circles(g),{count:2,ready:2,today:0,total:0});assert.equal((await act(g,"pack-circles")).loot.gold,100);
 // Ten a day, then the rest, at most a hundred in all.
 for(const subject of extra){await owner.unsafe("select clan_empire.register_verified_identity('telegram',$1,'Extra','black')",[subject]);await owner.unsafe("insert into clan_empire.referrals(subject,inviter_id) values($1,$2)",[subject,idOf(guests[0].id)]);await xp(subject,1000);}
 await xp(guests[1].id,1000);await unthrottle();assert.deepEqual(await circles(a),{count:14,ready:13,today:1,total:1});
 assert.equal((await act(a,"pack-circles")).loot.gold,450);assert.equal(await coins(),start+500);await assert.rejects(act(a,"pack-circles"),/reward_limit/);
 await owner.unsafe("update clan_empire.referrals set circle2_at=circle2_at-interval '1 day',circle3_at=circle3_at-interval '1 day'");
 await unthrottle();assert.deepEqual(await circles(a),{count:14,ready:4,today:0,total:10});assert.equal((await act(a,"pack-circles")).loot.gold,200);assert.equal(await coins(),start+700);
 await assert.rejects(act(a,"pack-circles"),/lair_unavailable/);
 for(const role of ["clan_empire_runtime","clan_empire_snapshot_v2_runtime","render_alpha_hunt"])for(const q of ["select * from clan_empire.pack_circles_v1(gen_random_uuid())","select clan_empire.claim_circles_v1(gen_random_uuid())"])await assert.rejects(runtime.begin(async tx=>{await tx.unsafe("set local role "+role);await tx.unsafe(q);}),{code:"42501"});
 const gone=(await owner.unsafe("select account_id::text as id from clan_empire.identities where subject=any($1::text[])",[extra])).map(x=>x.id);
 for(const table of ["characters","identities"])await owner.unsafe(`delete from clan_empire.${table} where account_id=any($1::uuid[])`,[gone]);
 await owner.unsafe("delete from clan_empire.accounts where id=any($1::uuid[])",[gone]);
 console.log("PASS friends of friends: two circles and no third, grown wolves only, one payment across devices, ten a day, numbers only.");
 }
 await owner.unsafe("delete from clan_empire.referrals");for(const x of guests)allowedIds.splice(allowedIds.indexOf(x.id),1);
 await owner.unsafe("update clan_empire.characters set lair_state=null");for(const k of kept)await owner.unsafe("update clan_empire.characters set lair_state=$2,total_xp=$3 where account_id=$1",[k.account_id,k.lair_state,k.total_xp]);
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);await unthrottle();
 console.log("PASS invitations: old players never count, the first link wins, one payment across devices, three a day and thirty in all, gifts for the newcomer, tables out of reach, runtime audit.");
 }
 // Old players name their inviter once; only an earlier wolf. The next snapshot repairs the old gift markers.
 {
 await owner.unsafe("create or replace function clan_empire.inviter_question_until_v1() returns timestamptz language sql immutable security invoker set search_path='' as $$ select '2099-01-01T00:00:00Z'::timestamptz $$");
 const age=(id,at)=>owner.unsafe("update clan_empire.accounts set created_at=$2::text::timestamptz where id=$1",[id,at]);
 await owner.unsafe("update clan_empire.accounts set created_at='2026-12-28T00:00:00Z'");await unthrottle();
 assert.equal((await other.v04.invites()).ask,undefined);
 await age(account.account_id,"2026-12-01T00:00:00Z");await age(otherAccount,"2026-12-02T00:00:00Z");
 assert.equal((await a.v04.invites()).ask,undefined);
 const page=await other.v04.invites();assert.deepEqual(page.ask.wolves.map(w=>w.name),["Wolf CI"]);const chief=page.ask.wolves[0].key,own=page.link.slice(17);
 // Neither oneself, nor a younger wolf, nor an older one after the question is closed to them.
 await assert.rejects(other.v04.inviter(own),/answer_unavailable/);await assert.rejects(a.v04.inviter(own),/answer_unavailable/);await assert.rejects(other.v04.inviter("0".repeat(32)),/answer_unavailable/);
 await other.v04.lair("found",randomUUID());
 const welcomeBefore=(await other.readSnapshot()).wallet.gold;
 const twice=await Promise.allSettled([other.v04.inviter(chief),other.v04.inviter(chief)]);assert.deepEqual(twice.map(x=>x.status).sort(),["fulfilled","rejected"]);
 await assert.rejects(other.v04.inviter("none"),/answer_unavailable/);
 const repaired=await other.readSnapshot(),after=await other.v04.invites();assert.equal(after.ask,undefined);
 assert.deepEqual(after.gift.paid,repaired.character.level>=5?[1,5]:[1]);
 assert.equal(repaired.wallet.gold,welcomeBefore+100*after.gift.paid.length);
 assert.equal((await other.readSnapshot()).wallet.gold,repaired.wallet.gold);
 assert.deepEqual((await a.v04.invites()).friends.map(f=>f.name),["Silver CI"]);
 const saved=await owner.unsafe("select account_id,lair_state,total_xp from clan_empire.characters");await owner.unsafe("update clan_empire.characters set lair_state=null");await unthrottle();
 await a.v04.lair("found",randomUUID());await other.v04.lair("found",randomUUID());await owner.unsafe("update clan_empire.characters set total_xp=1000 where account_id=$1",[otherAccount]);
 await a.v04.lair(`pack-reward:${own}:5`,randomUUID());await assert.rejects(other.v04.lair("pack-gift:1",randomUUID()),/lair_unavailable/);
 for(const k of saved)await owner.unsafe("update clan_empire.characters set lair_state=$2,total_xp=$3 where account_id=$1",[k.account_id,k.lair_state,k.total_xp]);
 // "Nobody" is final too, and the question ends with its date.
 await owner.unsafe("delete from clan_empire.referrals");await owner.unsafe("delete from clan_empire.referral_answers");await other.v04.inviter("none");assert.equal((await other.v04.invites()).ask,undefined);assert.equal((await a.v04.invites()).count,0);
 await owner.unsafe("delete from clan_empire.referral_answers");await owner.unsafe("create or replace function clan_empire.inviter_question_until_v1() returns timestamptz language sql immutable security invoker set search_path='' as $$ select '2026-12-02T00:00:00Z'::timestamptz $$");
 assert.equal((await other.v04.invites()).ask,undefined);await assert.rejects(other.v04.inviter(chief),/answer_unavailable/);
 for(const role of ["clan_empire_runtime","clan_empire_snapshot_v2_runtime"])for(const q of ["select * from clan_empire.referral_answers","select clan_empire.inviter_question_v1('x','1')"])await assert.rejects(runtime.begin(async tx=>{await tx.unsafe("set local role "+role);await tx.unsafe(q);}),{code:"42501"});
 assert.equal(await auditRenderRuntime(runtime,{requireTls:false}),true);await unthrottle();
 console.log("PASS inviter question: old players only, an earlier wolf only, one answer from two devices, automatic gift repair, ends on time, tables out of reach, runtime audit.");
 }
 // Damage hides only the lair; the rest of the game keeps loading.
 await owner.unsafe("update clan_empire.characters set lair_state='{\"v\":9}' where account_id=$1",[account.account_id]);
 const partial=await a.readSnapshot();assert.equal(partial.lair,undefined);assert.equal(partial.character.gameId,initial.character.gameId);
 await owner.unsafe("update clan_empire.characters set lair_state=null,total_xp=$2,health=100 where account_id=$1",[account.account_id,after.character.totalXp]);
 await unthrottle();
 console.log("PASS lair migration: rows unchanged, hidden before, one payment across devices, offline completion, rest once, damage isolated, runtime audit.");
 const denied=await fetch(local+"/v1/session/login",{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({proof:proof("12345678903")})});
 assert.equal(denied.status,401);
 const login=async proof=>fetch(local+"/v1/session/login",{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({proof})});
 const fresh=()=>proof(allowedIds[1]);
 const used=fresh();
 assert.equal((await login(used)).status,200);
 const replay=await login(used);
 assert.equal(replay.status,409);
 assert.deepEqual(await replay.json(),{error:"session_unavailable",reason:"REPLAY"});
 for(let i=0;i<3;i++)assert.equal((await login(fresh())).status,200);
 const live=()=>owner.unsafe(`select token_hash from clan_empire.telegram_sessions
  where subject=$1 and revoked_at is null and expires_at>clock_timestamp() order by issued_at,token_hash`,[allowedIds[1]]);
 const before=await live();
 assert.equal(before.length,5);
 const limited=await login(fresh());
 assert.equal(limited.status,409);
 assert.deepEqual(await limited.json(),{error:"session_unavailable",reason:"WINDOW",minutes:10});
 assert.deepEqual(await live(),before);
 // Age only this disposable account beyond the issuance window.
 await owner.unsafe(`update clan_empire.telegram_sessions set issued_at=issued_at-interval '11 minutes',
  expires_at=expires_at-interval '11 minutes' where subject=$1`,[allowedIds[1]]);
 assert.equal((await login(used)).status,409);
 assert.deepEqual(await live(),before);
 // A token collision after selecting the oldest session must roll back its revocation.
 await assert.rejects(driver.roleQuery("clan_empire_runtime",SESSION_SQL.issue,
  [before[0].token_hash,randomBytes(32).toString("hex"),allowedIds[1],Math.floor(Date.now()/1000)]),/session_unavailable/);
 assert.deepEqual(await live(),before);
 const replacement=await launch(allowedIds[1]);
 assert.equal((await replacement.readSnapshot()).character.gameId,otherInitial.character.gameId);
 const rotated=await live();
 assert.equal(rotated.length,5);
 assert.deepEqual(rotated.slice(0,4),before.slice(1));
 await assert.rejects(other.readSnapshot(),/authentication_required/);
 const same=fresh();
 const race=await Promise.all([login(same),login(same),login(fresh())]);
 assert.deepEqual(race.map(r=>r.status).sort(),[200,200,409]);
 const final=await live();
 assert.equal(final.length,5);
 assert.deepEqual(final.slice(0,3),rotated.slice(2));
 assert.equal((await a.readSnapshot()).character.totalXp,after.character.totalXp);
 assert.equal((await b.readSnapshot()).character.gameId,initial.character.gameId);
 console.log("PASS full session rotation, window and replay protection, concurrent logins and account isolation.");
 console.log("PASS read-only runtime audit, reject HQ fixture and non-TLS; verified actor rate keys, two sessions and separate account.");
 console.log("PASS managed non-superuser provision: 40 migrations, 45 templates, empty start; reject HQ fixture and repeat, deny direct/login owner access; 2 independent sessions, separate player and one training receipt via HTTP.");
}finally{
 for(const s of [server,...extraServers])if(s)await new Promise(r=>{s.close(r);s.closeAllConnections();});
 if(runtime)await runtime.end({timeout:5});
 await owner.end({timeout:5});
}
