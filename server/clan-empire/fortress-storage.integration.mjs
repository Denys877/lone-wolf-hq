// Disposable database only. Fortress provisioning has no economy side effects.
import assert from "node:assert/strict";
import {randomInt,randomUUID} from "node:crypto";
import postgres from "postgres";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:8,prepare:false});
try{
 const base=randomInt(10000000000,90000000000);
 async function player(i){return (await sql`select clan_empire.register_verified_identity('telegram',${String(base+i)},'CI fortress','black') as id`)[0].id;}
 const [leader,member,outsider]=await Promise.all([player(0),player(1),player(2)]);
 const clan=(await sql`select clan_empire.create_clan(${leader},${"Fort "+base}) as id`)[0].id;
 const foreign=(await sql`select clan_empire.create_clan(${outsider},${"Fort other "+base}) as id`)[0].id;
 const [{id:join}]=await sql`select clan_empire.request_clan_join(${member},${clan},${randomUUID()}) as id`;
 await sql`select clan_empire.decide_clan_join(${leader},${join},true)`;
 await sql`select clan_empire.apply_wallet_event(${leader},'ci:fortress:fund',100,0)`;
 await sql`select clan_empire.donate_clan_gold(${leader},${clan},${randomUUID()},30)`;
 const balances=async()=>(await sql`select (select gold from clan_empire.wallets where account_id=${leader})::int as personal,
  (select gold from clan_empire.clan_treasuries where clan_id=${clan})::int as treasury,
  (select count(*)::int from clan_empire.wallet_events where account_id=${leader}) as events`)[0];
 const before=await balances();assert.deepEqual(before,{personal:70,treasury:30,events:2});
 const personal=async actor=>(await sql`select clan_empire.create_personal_fortress(${actor}) as id`)[0].id;
 const common=async(actor,target)=>(await sql`select clan_empire.create_clan_fortress(${actor},${target}) as id`)[0].id;
 const p=await Promise.all(Array.from({length:8},()=>personal(leader)));
 assert.equal(new Set(p).size,1);assert.notEqual(await personal(member),p[0]);
 assert.equal((await sql`select level from clan_empire.personal_fortresses where account_id=${leader}`)[0].level,1);
 await assert.rejects(personal(randomUUID()),/invalid_player/);
 await assert.rejects(common(member,clan),/forbidden/);
 await assert.rejects(common(outsider,clan),/forbidden/);
 await sql`select clan_empire.set_clan_member_role(${leader},${clan},${member},${randomUUID()},'officer')`;
 await assert.rejects(common(member,clan),/forbidden/);
 const c=await Promise.all(Array.from({length:8},()=>common(leader,clan)));
 assert.equal(new Set(c).size,1);
 assert.notEqual(await common(outsider,foreign),c[0]);
 assert.equal((await sql`select level from clan_empire.clan_fortresses where clan_id=${clan}`)[0].level,1);
 assert.deepEqual(await balances(),before);
 const [rights]=await sql`select
  has_function_privilege('authenticated','clan_empire.create_personal_fortress(uuid)','execute') as personal,
  has_function_privilege('clan_empire_runtime','clan_empire.create_clan_fortress(uuid,uuid)','execute') as clan,
  has_table_privilege('anon','clan_empire.personal_fortresses','select') as read,
  (select relrowsecurity from pg_class where oid='clan_empire.clan_fortresses'::regclass) as rls`;
 assert.deepEqual(rights,{personal:false,clan:false,read:false,rls:true});
 console.log("Fortress provisioning: personal/clan uniqueness, leader-only permissions, no ledger side effects and closed grants passed");
}finally{await sql.end({timeout:5});}
