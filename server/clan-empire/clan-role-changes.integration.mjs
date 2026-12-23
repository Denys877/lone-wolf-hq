// Disposable PostgreSQL only. Test trusted internal role mutation, not public API.
import assert from "node:assert/strict";
import {randomUUID,randomInt} from "node:crypto";
import postgres from "postgres";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:8,prepare:false});
try{
 const base=randomInt(10000000000,90000000000);
 async function player(i){return (await sql`select clan_empire.register_verified_identity('telegram',${String(base+i)},'CI roles','black') as id`)[0].id;}
 const [leader,member,otherMember,outsider]=await Promise.all(Array.from({length:4},(_,i)=>player(i)));
 const clan=(await sql`select clan_empire.create_clan(${leader},${"Roles "+base}) as id`)[0].id;
 const foreign=(await sql`select clan_empire.create_clan(${outsider},${"Foreign "+base}) as id`)[0].id;
 for(const target of [member,otherMember]){
  const [{id}]=await sql`select clan_empire.request_clan_join(${target},${clan},${randomUUID()}) as id`;
  await sql`select clan_empire.decide_clan_join(${leader},${id},true)`;
 }
 const assign=async(actor,clanId,target,request,role)=>(await sql`select clan_empire.set_clan_member_role(${actor},${clanId},${target},${request},${role}) as role`)[0].role;
 const first=randomUUID();
 const results=await Promise.all(Array.from({length:8},()=>assign(leader,clan,member,first,"officer")));
 assert.ok(results.every(r=>r==="officer"));
 await assert.rejects(assign(leader,clan,otherMember,first,"officer"),/request_conflict/);
 await assert.rejects(assign(leader,clan,member,first,"member"),/request_conflict/);
 await assert.rejects(assign(member,clan,otherMember,randomUUID(),"officer"),/forbidden/);
 await assert.rejects(assign(outsider,clan,member,randomUUID(),"member"),/forbidden/);
 await assert.rejects(assign(leader,foreign,outsider,randomUUID(),"officer"),/forbidden/);
 await assert.rejects(assign(leader,clan,leader,randomUUID(),"member"),/forbidden/);
 await assert.rejects(assign(leader,clan,member,randomUUID(),"leader"),/invalid_role_request/);
 const revoke=randomUUID();
 assert.equal(await assign(leader,clan,member,revoke,"member"),"member");
 assert.equal(await assign(leader,clan,member,first,"officer"),"officer");
 assert.equal((await sql`select role from clan_empire.clan_members where account_id=${member}`)[0].role,"member");
 assert.equal((await sql`select count(*)::int as n from clan_empire.clan_role_receipts where actor_id=${leader}`)[0].n,2);
 // Conflicting UUID on separate targets: exactly one side applies.
 const race=randomUUID();
 const outcomes=await Promise.allSettled([assign(leader,clan,member,race,"officer"),assign(leader,clan,otherMember,race,"officer")]);
 assert.equal(outcomes.filter(r=>r.status==="fulfilled").length,1);
 assert.equal(outcomes.filter(r=>r.status==="rejected"&&/request_conflict/.test(r.reason.message)).length,1);
 const [row]=await sql`select count(*)::int as n from clan_empire.clan_members where clan_id=${clan} and role='officer'`;
 assert.equal(row.n,1);
 const [rights]=await sql`select
  has_function_privilege('authenticated','clan_empire.set_clan_member_role(uuid,uuid,uuid,uuid,text)','execute') as auth,
  has_function_privilege('clan_empire_runtime','clan_empire.set_clan_member_role(uuid,uuid,uuid,uuid,text)','execute') as runtime,
  has_table_privilege('anon','clan_empire.clan_role_receipts','select') as read,
  (select relrowsecurity from pg_class where oid='clan_empire.clan_role_receipts'::regclass) as rls`;
 assert.deepEqual(rights,{auth:false,runtime:false,read:false,rls:true});
 console.log("Clan roles: leader-only promotion/demotion, old receipt safe, concurrent conflict and closed grants passed");
}finally{await sql.end({timeout:5});}
