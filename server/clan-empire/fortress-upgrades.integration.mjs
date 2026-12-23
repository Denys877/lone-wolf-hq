// Disposable DB only; fixture prices are not gameplay balance decisions.
import assert from "node:assert/strict";
import {randomInt,randomUUID} from "node:crypto";
import postgres from "postgres";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:8,prepare:false});
try{
 const base=randomInt(10000000000,90000000000);
 async function player(i){return (await sql`select clan_empire.register_verified_identity('telegram',${String(base+i)},'CI upgrade','black') as id`)[0].id;}
 const [leader,member]=await Promise.all([player(0),player(1)]);
 const clan=(await sql`select clan_empire.create_clan(${leader},${"Upgrade "+base}) as id`)[0].id;
 const [{id:join}]=await sql`select clan_empire.request_clan_join(${member},${clan},${randomUUID()}) as id`;
 await sql`select clan_empire.decide_clan_join(${leader},${join},true)`;
 await sql`select clan_empire.set_clan_member_role(${leader},${clan},${member},${randomUUID()},'officer')`;
 const [{id:personal}]=await sql`select clan_empire.create_personal_fortress(${leader}) as id`;
 const [{id:common}]=await sql`select clan_empire.create_clan_fortress(${leader},${clan}) as id`;
 await sql`select clan_empire.apply_wallet_event(${leader},'ci:upgrade:gold',200,0)`;
 await sql`select clan_empire.donate_clan_gold(${leader},${clan},${randomUUID()},70)`;
 const upgrade=async(actor,request,level)=>(await sql`select clan_empire.upgrade_personal_fortress(${actor},${request},${level}) as result`)[0].result;
 const clanUpgrade=async(actor,request,level)=>(await sql`select clan_empire.upgrade_clan_fortress(${actor},${clan},${request},${level}) as result`)[0].result;
 await assert.rejects(upgrade(leader,randomUUID(),1),/upgrade_unavailable/);
 await assert.rejects(clanUpgrade(leader,randomUUID(),1),/upgrade_unavailable/);
 // Explicit isolated prices; production draft contains no rows.
 await sql`insert into clan_empire.fortress_upgrade_costs values('personal',1,30),('personal',2,80),('personal',3,50),('clan',1,40),('clan',2,50)`;
 const key=randomUUID();
 const results=await Promise.all(Array.from({length:8},()=>upgrade(leader,key,1)));
 assert.ok(results.every(r=>JSON.stringify(r)===JSON.stringify(results[0])));
 assert.deepEqual(results[0],{fortressId:personal,level:2,goldPaid:30});
 await assert.rejects(upgrade(leader,key,2),/request_conflict/);
 // Separate requests based on same observed level cannot both advance.
 const race=await Promise.allSettled([upgrade(leader,randomUUID(),2),upgrade(leader,randomUUID(),2)]);
 assert.equal(race.filter(r=>r.status==="fulfilled").length,1);
 assert.equal(race.filter(r=>r.status==="rejected"&&/fortress_level_conflict/.test(r.reason.message)).length,1);
 assert.deepEqual(await upgrade(leader,key,1),results[0]);
 await assert.rejects(upgrade(leader,randomUUID(),3),/insufficient_gold/);
 const ck=randomUUID();
 await assert.rejects(clanUpgrade(member,ck,1),/forbidden/);
 const clanResults=await Promise.all(Array.from({length:8},()=>clanUpgrade(leader,ck,1)));
 for(const result of clanResults)assert.deepEqual(result,{fortressId:common,level:2,goldPaid:40});
 await assert.rejects(clanUpgrade(leader,randomUUID(),2),/insufficient_gold/);
 const [row]=await sql`select
  (select level from clan_empire.personal_fortresses where id=${personal}) as personal_level,
  (select level from clan_empire.clan_fortresses where id=${common}) as clan_level,
  (select gold::int from clan_empire.wallets where account_id=${leader}) as wallet,
  (select gold::int from clan_empire.clan_treasuries where clan_id=${clan}) as treasury,
  (select count(*)::int from clan_empire.personal_fortress_upgrades where account_id=${leader}) as personal_receipts,
  (select count(*)::int from clan_empire.clan_fortress_upgrades where clan_id=${clan}) as clan_receipts,
  (select count(*)::int from clan_empire.wallet_events where account_id=${leader}) as wallet_events,
  (select sum(amount)::int from clan_empire.clan_donations where clan_id=${clan})-(select sum(gold_paid)::int from clan_empire.clan_fortress_upgrades where clan_id=${clan}) as reconciled`;
 assert.deepEqual(row,{personal_level:3,clan_level:2,wallet:20,treasury:30,personal_receipts:2,clan_receipts:1,wallet_events:4,reconciled:30});
 const [rights]=await sql`select
  has_function_privilege('authenticated','clan_empire.upgrade_personal_fortress(uuid,uuid,integer)','execute') as personal,
  has_function_privilege('clan_empire_runtime','clan_empire.upgrade_clan_fortress(uuid,uuid,uuid,integer)','execute') as clan,
  has_table_privilege('anon','clan_empire.clan_fortress_upgrades','select') as read,
  (select relrowsecurity from pg_class where oid='clan_empire.clan_fortress_upgrades'::regclass) as rls`;
 assert.deepEqual(rights,{personal:false,clan:false,read:false,rls:true});
 console.log("Fortress upgrades: configured costs only, stale-level rejection, replay, insufficient funds rollback and clan ledger reconciliation passed");
}finally{await sql.end({timeout:5});}
