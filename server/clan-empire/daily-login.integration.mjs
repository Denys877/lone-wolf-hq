// Disposable PostgreSQL only. Seed a previous UTC day without changing the clock.
import assert from "node:assert/strict";
import {randomUUID,randomInt} from "node:crypto";
import postgres from "postgres";
import {createDailyLoginService,createDailyLoginStore,DAILY_SQL} from "./daily-login-store.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,prepare:false,max:8});
const subject=String(randomInt(10000000000,90000000000));
let fail=false;
const driver={transaction:fn=>sql.begin(tx=>fn(async(statement,params)=>{
 if(fail&&statement===DAILY_SQL.insert)throw Error("forced_failure");
 return Array.from(await tx.unsafe(statement,params));
}))};
const claim=createDailyLoginService({store:createDailyLoginStore(driver,{enableChronicle:true}),
 verifySession:async proof=>({provider:"telegram",subject:proof})});
try{
 const [{id}]=await sql`select clan_empire.register_verified_identity('telegram',${subject},'Daily CI','black') as id`;
 const old=randomUUID(),current=randomUUID(),later=randomUUID();
 const [{day}]=await sql`insert into clan_empire.daily_login_claims(account_id,login_day,step,gold)
 values(${id},(clock_timestamp() at time zone 'UTC')::date-1,6,40) returning login_day::text as day`;
 await sql`insert into clan_empire.daily_login_receipts values(${id},${old},${day},false)`;
 const snapshot=async()=>{
  const [r]=await sql`select
   (select count(*)::int from clan_empire.daily_login_claims where account_id=${id}) as days,
   (select count(*)::int from clan_empire.daily_login_receipts where account_id=${id}) as receipts,
   (select count(*)::int from clan_empire.wallet_events where account_id=${id}) as events,
   (select count(*)::int from clan_empire.character_chronicle where account_id=${id}) as history,
   coalesce((select gold::int from clan_empire.wallets where account_id=${id}),0) as gold`;
  return r;
 };
 const before=await snapshot();
 const yesterday={day,alreadyClaimed:false,step:6,gold:40};
 assert.deepEqual(await claim(subject,old),yesterday);
 assert.deepEqual(await snapshot(),before);
 fail=true;
 await assert.rejects(claim(subject,current),/forced_failure/);
 assert.deepEqual(await snapshot(),before);
 fail=false;
 const results=await Promise.all(Array.from({length:8},()=>claim(subject,current)));
 for(const result of results)assert.deepEqual(result,results[0]);
 assert.equal(results[0].step,7);
 assert.equal(results[0].alreadyClaimed,false);
 assert.equal(results[0].gold,60);
 const second=await claim(subject,later);
 assert.deepEqual(second,{...results[0],alreadyClaimed:true});
 assert.deepEqual(await claim(subject,later),second);
 assert.deepEqual(await claim(subject,old),yesterday);
 assert.deepEqual(await claim(subject),second);
 assert.deepEqual(await snapshot(),{days:2,receipts:3,events:1,history:1,gold:60});
 const other=String(Number(subject)+1);
 await sql`select clan_empire.register_verified_identity('telegram',${other},'Daily Other','silver')`;
 const independent=await claim(other,current);
 assert.equal(independent.gold,10);
 assert.equal(independent.step,1);
 // Independent devices may submit distinct UUIDs for the same UTC day.
 // Race both players' claims, including repeated UUIDs, under real row locks.
 const pair=[String(Number(subject)+2),String(Number(subject)+3)];
 const accounts=[];
 for(const player of pair){
  const [{id:accountId}]=await sql`select clan_empire.register_verified_identity('telegram',${player},'Daily race','black') as id`;
  accounts.push(accountId);
 }
 const ids=Array.from({length:4},()=>randomUUID());
 const calls=pair.flatMap(player=>ids.flatMap(requestId=>[
  {player,requestId},{player,requestId}
 ]));
 const race=await Promise.all(calls.map(({player,requestId})=>claim(player,requestId)));
 for(const [index,accountId] of accounts.entries()){
  const outcomes=race.slice(index*8,index*8+8);
  for(let i=0;i<8;i+=2){
   assert.deepEqual(outcomes[i],outcomes[i+1]);
   assert.equal(outcomes[i].gold,10);
   assert.equal(outcomes[i].step,1);
  }
  assert.equal(outcomes.filter((r,i)=>i%2===0&&!r.alreadyClaimed).length,1);
  const [row]=await sql`select
   (select count(*)::int from clan_empire.daily_login_claims where account_id=${accountId}) as days,
   (select count(*)::int from clan_empire.daily_login_receipts where account_id=${accountId}) as receipts,
   (select count(*)::int from clan_empire.wallet_events where account_id=${accountId}) as events,
   (select count(*)::int from clan_empire.character_chronicle where account_id=${accountId}) as history,
   (select gold::int from clan_empire.wallets where account_id=${accountId}) as gold`;
  assert.deepEqual(row,{days:1,receipts:4,events:1,history:1,gold:10});
 }
 console.log("Daily UTC rollover, concurrent replay, distinct UUIDs, rollback, chronicle and account isolation passed");
}finally{await sql.end({timeout:5});}
