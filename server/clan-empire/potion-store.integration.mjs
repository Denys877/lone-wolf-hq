// Disposable CI PostgreSQL only.
import postgres from "postgres";
import assert from "node:assert/strict";
import {createPotionStore} from "./potion-store.mjs";
import {createPotionService} from "./potion-service.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:4,prepare:false});
const subject="987659999772";
const store=createPotionStore({transaction:fn=>sql.begin(tx=>fn(async(statement,params)=>Array.from(await tx.unsafe(statement,params,{prepare:false}))))});
const potion=createPotionService({verifySession:async()=>({provider:"telegram",subject}),store});
try{
 const [{id}]=await sql`select clan_empire.register_verified_identity('telegram',${subject},'CI potion user','black') as id`;
 await sql`select clan_empire.apply_wallet_event(${id}::uuid,'ci:potion:seed',200,0)`;
 await sql`update clan_empire.characters set health=40,health_at=clock_timestamp() where account_id=${id}`;
 const req={proof:"synthetic",requestId:"00000000-0000-4000-8000-000000000772",id:"health",action:"buy"};
 const buys=await Promise.all(Array.from({length:8},()=>potion(req)));
 assert.ok(buys.every(r=>r.stock===1&&r.wallet.gold===100));
 await assert.rejects(potion({...req,id:"energy",requestId:"00000000-0000-4000-8000-000000000779"}),/insufficient_gold/);
 assert.deepEqual(await potion(req),buys[0]);
 const use={...req,requestId:"00000000-0000-4000-8000-000000000773",action:"use"};
 const uses=await Promise.all(Array.from({length:8},()=>potion(use)));
 assert.ok(uses.every(r=>r.stock===0&&r.health===90));
 const [w]=await sql`select gold from clan_empire.wallets where account_id=${id}`;
 assert.equal(Number(w.gold),100);
 const [c]=await sql`select health from clan_empire.characters where account_id=${id}`;
 assert.equal(Number(c.health),90);
 const [r]=await sql`select count(*)::int as n from clan_empire.potion_receipts where account_id=${id}`;
 assert.equal(r.n,2);
 console.log("Potion purchase and consumption persisted exactly once");
}finally{await sql.end({timeout:5});}
