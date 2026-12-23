// Review-only isolated SQL integration: no HTTP endpoint, no hosted access.
import assert from "node:assert/strict";
import {randomUUID,randomInt} from "node:crypto";
import postgres from "postgres";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:8,prepare:false});
try{
 const base=randomInt(10000000000,90000000000);
 async function player(i){return (await sql`select clan_empire.register_verified_identity('telegram',${String(base+i)},'CI membership','black') as id`)[0].id;}
 const [leader,officer,applicant,outsider,second,third]=await Promise.all(Array.from({length:6},(_,i)=>player(i)));
 const clan=(await sql`select clan_empire.create_clan(${leader},${"Pack "+base}) as id`)[0].id;
 const other=(await sql`select clan_empire.create_clan(${outsider},${"Other "+base}) as id`)[0].id;
 await sql`insert into clan_empire.clan_members(account_id,clan_id,role) values(${officer},${clan},'officer')`;
 const apply=async(actor,target,key)=>(await sql`select clan_empire.request_clan_join(${actor},${target},${key}) as id`)[0].id;
 const decide=async(actor,id,accept)=>(await sql`select clan_empire.decide_clan_join(${actor},${id},${accept}) as status`)[0].status;
 const withdraw=async(actor,id)=>(await sql`select clan_empire.withdraw_clan_join(${actor},${id}) as status`)[0].status;
 const key=randomUUID();
 const ids=await Promise.all(Array.from({length:8},()=>apply(applicant,clan,key)));
 assert.equal(new Set(ids).size,1);const id=ids[0];
 await assert.rejects(apply(applicant,other,key),/request_conflict/);
 await assert.rejects(apply(applicant,other,randomUUID()),/join_already_pending/);
 await assert.rejects(decide(outsider,id,true),/forbidden/);
 await assert.rejects(decide(applicant,id,true),/forbidden/);
 await assert.rejects(withdraw(outsider,id),/forbidden/);
 const decisions=await Promise.all(Array.from({length:8},(_,i)=>decide(i%2?leader:officer,id,true)));
 assert.ok(decisions.every(s=>s==="accepted"));
 assert.equal(await apply(applicant,clan,key),id);
 await assert.rejects(decide(leader,id,false),/request_conflict/);
 await assert.rejects(apply(applicant,other,randomUUID()),/already_in_clan/);
 const memberships=await sql`select clan_id,role from clan_empire.clan_members where account_id=${applicant}`;
 assert.deepEqual(Array.from(memberships),[{clan_id:clan,role:"member"}]);
 const request2=await apply(second,clan,randomUUID());
 await assert.rejects(decide(applicant,request2,true),/forbidden/);
 assert.equal(await decide(officer,request2,false),"rejected");
 assert.equal(await decide(leader,request2,false),"rejected");
 const request3=await apply(second,other,randomUUID());
 assert.equal(await withdraw(second,request3),"withdrawn");
 assert.equal(await withdraw(second,request3),"withdrawn");
 await assert.rejects(decide(outsider,request3,true),/request_conflict/);
 // Race clan creation against admission to another clan: only one membership may win.
 const request4=await apply(third,clan,randomUUID());
 const conflict=await Promise.allSettled([decide(leader,request4,true),sql`select clan_empire.create_clan(${third},${"Third "+base})`]);
 assert.equal(conflict.filter(r=>r.status==="fulfilled").length,1);
 assert.equal(conflict.filter(r=>r.status==="rejected"&&/already_in_clan/.test(r.reason.message)).length,1);
 assert.equal((await sql`select count(*)::int as n from clan_empire.clan_members where account_id=${third}`)[0].n,1);
 const [rights]=await sql`select
  has_function_privilege('authenticated','clan_empire.request_clan_join(uuid,uuid,uuid)','execute') as apply,
  has_function_privilege('anon','clan_empire.decide_clan_join(uuid,uuid,boolean)','execute') as decide,
  has_function_privilege('clan_empire_runtime','clan_empire.withdraw_clan_join(uuid,uuid)','execute') as withdraw,
  has_table_privilege('authenticated','clan_empire.clan_join_requests','select') as read,
  (select relrowsecurity from pg_class where oid='clan_empire.clan_join_requests'::regclass) as rls`;
 assert.deepEqual(rights,{apply:false,decide:false,withdraw:false,read:false,rls:true});
 console.log("Clan admission: duplicate applications, officer/leader authorization, accept/reject/withdraw, concurrent creation and closed grants passed");
}finally{await sql.end({timeout:5});}
