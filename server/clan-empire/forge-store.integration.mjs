// Disposable CI PostgreSQL only.
import postgres from "postgres";
import assert from "node:assert/strict";
import {createForgeStore,createForgeService} from "./forge-service.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:4,prepare:false});
const subject="987659999774";
const store=createForgeStore({transaction:fn=>sql.begin(tx=>fn(async(statement,params)=>Array.from(await tx.unsafe(statement,params,{prepare:false}))))},{enableChronicle:true});
const upgrade=createForgeService({verifySession:async proof=>({provider:"telegram",subject:proof}),store});
try{
 const [{id}]=await sql`select clan_empire.register_verified_identity('telegram',${subject},'CI forge user','black') as id`;
 const [{id:itemId}]=await sql`insert into clan_empire.inventory_items(account_id,template_id,slot,equipped) values (${id},'weapon_common','weapon',false) returning id`;
 const req={proof:subject,itemId,requestId:"00000000-0000-4000-8000-000000000774"};
 await assert.rejects(upgrade(req),/insufficient_gold/);
 await sql`select clan_empire.apply_wallet_event(${id}::uuid,'ci:forge:seed',1000,0)`;
 const results=await Promise.all(Array.from({length:8},()=>upgrade(req)));
 assert.ok(results.every(r=>r.upgrade===1&&r.goldPaid===50&&r.goldAfter===950));
 for(let rank=2;rank<=5;rank++){
  const r=await upgrade({...req,requestId:"00000000-0000-4000-8000-00000000078"+rank});
  assert.equal(r.upgrade,rank);assert.equal(r.goldPaid,50*rank);
 }
 await assert.rejects(upgrade({...req,requestId:"00000000-0000-4000-8000-000000000786"}),/upgrade_unavailable/);
 const [w]=await sql`select gold from clan_empire.wallets where account_id=${id}`;
 assert.equal(Number(w.gold),250);
 const [i]=await sql`select upgrade_rank from clan_empire.inventory_items where id=${itemId}`;
 assert.equal(i.upgrade_rank,5);
 const [c]=await sql`select count(*)::int as n from clan_empire.character_chronicle where account_id=${id} and event_type='forge'`;
 assert.equal(c.n,5);
 console.log("Forge persistence, replay, rank cap and chronicle passed");
}finally{await sql.end({timeout:5});}
