// Opt-in 10+ minute mixed soak; isolated loopback PostgreSQL, never production capacity.
// Disposable loopback database, actual limiter, session, training and snapshot stores.
import assert from "node:assert/strict";
import {randomUUID,randomBytes,randomInt,createHash} from "node:crypto";
import {performance} from "node:perf_hooks";
import {setTimeout as delay} from "node:timers/promises";
import postgres from "postgres";
import {createRateLimiter} from "./runtime.mjs";
import {createCharacterApi} from "./character-api.mjs";
import {createTelegramSessionService,createTelegramSessionStore} from "./telegram-session.mjs";
import {createTrainingService} from "./training-service.mjs";
import {createTrainingStore} from "./training-store.mjs";
import {createSnapshotV2Service} from "./snapshot-v2-service.mjs";
import {createSessionShop} from "./shop-purchase-adapter.mjs";
import {createDailyLoginService,createDailyLoginStore} from "./daily-login-store.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:10,prepare:false});
const origin="https://alpha.example.com",secret=randomUUID(),key=randomUUID();
const hash=s=>createHash("sha256").update(s).digest("hex");
async function roleQuery(role,statement,params){
 return sql.begin(async tx=>{await tx.unsafe("set local role "+role);await tx.unsafe("set local statement_timeout='5s'");return {rows:Array.from(await tx.unsafe(statement,params))};});
}
const runtimeQuery=(statement,params)=>roleQuery("clan_empire_runtime",statement,params);
const allowed=new Set();
const sessions=createTelegramSessionService({botToken:randomUUID(),store:createTelegramSessionStore(runtimeQuery),allowSubject:s=>allowed.has(s)});
const trainingService=createTrainingService({verifySession:sessions.verify,store:createTrainingStore({transaction:fn=>sql.begin(async tx=>{
 await tx.unsafe("set local role clan_empire_training_runtime");await tx.unsafe("set local statement_timeout='5s'");
 return fn(async(statement,params)=>Array.from(await tx.unsafe(statement,params)));
})})});
const snapshotService=createSnapshotV2Service({verifySession:sessions.verify,query:(statement,params)=>roleQuery("clan_empire_snapshot_v2_runtime",statement,params)});
const shopService=createSessionShop({sessions,query:(s,p)=>roleQuery("clan_empire_shop_runtime",s,p)});
// Daily remains owner-only on this disposable DB. This is not a hosted role audit.
const dailyLoginService=createDailyLoginService({verifySession:sessions.verify,store:createDailyLoginStore({transaction:fn=>sql.begin(async tx=>{
 await tx.unsafe("set local statement_timeout='5s'");return fn(async(s,p)=>Array.from(await tx.unsafe(s,p)));
})})});
const rateLimit=createRateLimiter(runtimeQuery,secret);
const servers=[0,1].map(()=>createCharacterApi({service:{get:async()=>null,register:async()=>null},allowedOrigins:[origin],rateLimit,trainingService,snapshotV2Service:snapshotService,shopService,dailyLoginService}));
let responses=0;const timings=[];
async function send(i,tab,path,proof,requestId){
 const start=performance.now();
 const r=await servers[tab](new Request(origin+"/v1/"+path,{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({proof,...(requestId?{requestId}:{}),...(path==="shop/purchase"?{templateId:"weapon_common"}:{})})}),{rateKey:key+"-"+i+"-"+tab});
 assert.equal(r.status,200,path);
 const body=await r.json();timings.push(performance.now()-start);responses++;return body;
}
async function windowState(){
 const [r]=await sql`with t as (select extract(epoch from clock_timestamp()) as ts)
 select (60000-mod(ts*1000,60000))::int as remaining,coalesce((select hits from clan_empire.rate_windows where bucket='global' and minute=floor(ts/60)),0) as hits from t`;
 return r;
}
try{
 const base=randomInt(10000000000,90000000000),players=[];
 for(let i=0;i<4;i++){
  const subject=String(base+i);allowed.add(subject);
  const [{id}]=await sql`select clan_empire.register_verified_identity('telegram',${subject},'CI soak','black') as id`;
  const proofs=[];
  for(let tab=0;tab<2;tab++){
   const proof=randomBytes(32).toString("base64url");
   const [r]=await sql`select clan_empire.issue_telegram_session(${hash(proof)},${hash(randomUUID())},${subject},extract(epoch from clock_timestamp())::bigint) as until`;
   assert.ok(r.until);proofs.push(proof);
  }
  await sql`select clan_empire.apply_wallet_event(${id},'ci:long-soak:fund',1500,0)`;
  await sql`insert into clan_empire.material_stock(account_id,material_id,quantity) values(${id},'bone',4)`;
  players.push({id,proofs,dailyId:randomUUID()});
 }
 // Avoid consuming leftover traffic from the previous CI burst, never reset counters.
 const ready=await windowState();if(ready.hits>60)await delay(ready.remaining+150);
 const started=performance.now(),rounds=20;
 for(let round=0;round<rounds;round++){
  await Promise.all(players.map(async ({proofs,dailyId},i)=>{
   const requestId=randomUUID();
   const path=round%2===0?"training/resolve":"shop/purchase";
   const receipts=await Promise.all(proofs.map((proof,tab)=>send(i,tab,path,proof,requestId)));
   assert.deepEqual(receipts[0],receipts[1]);
   const daily=await Promise.all(proofs.map((proof,tab)=>send(i,tab,"daily/claim",proof,dailyId)));
   assert.deepEqual(daily[0],daily[1]);
   const reads=await Promise.all(proofs.map((proof,tab)=>send(i,tab,"snapshot/read-v2",proof)));
   for(const {snapshot:s} of reads){
    assert.equal(s.version,2);
    assert.equal(s.character.totalXp,Math.ceil((round+1)/2)*5);
    assert.ok(s.character.energy>=100-Math.ceil((round+1)/2)*5&&s.character.energy<=100);
    assert.equal(s.wallet.gold,1510-Math.floor((round+1)/2)*100);
    assert.equal(s.inventory.items.length,Math.floor((round+1)/2));
    assert.deepEqual(s.materials,{hide:0,bone:4,fang:0,ore:0,essence:0});
    assert.deepEqual(s.potions,{health:0,energy:0});
    assert.deepEqual(s.achievements,[]);assert.ok(s.quests.every(q=>q.progress===0&&!q.claimed));
    assert.equal(s.daily.lastClaim.step,1);assert.equal(s.daily.lastClaim.gold,10);
   }
   assert.equal(reads[0].snapshot.character.gameId,reads[1].snapshot.character.gameId);
  }));
  if((round+1)%5===0)console.log("Extended soak rounds: "+(round+1)+"/"+rounds+"; requests="+responses);
  if(round<rounds-1)await delay(32000);
 }
 assert.equal(responses,rounds*24);
 for(const {id} of players){
  const [row]=await sql`select total_xp::int as xp,energy,
   (select count(*)::int from clan_empire.training_receipts where account_id=${id}) as receipts,
   (select count(*)::int from clan_empire.shop_receipts where account_id=${id}) as shops,
   (select count(*)::int from clan_empire.daily_login_receipts where account_id=${id}) as daily,
   (select count(*)::int from clan_empire.daily_login_claims where account_id=${id}) as claims,
   (select count(*)::int from clan_empire.inventory_items where account_id=${id}) as items,
   (select gold::int from clan_empire.wallets where account_id=${id}) as gold
   from clan_empire.characters where account_id=${id}`;
  assert.ok(row.energy>=50&&row.energy<=100);
  delete row.energy;
  assert.deepEqual(row,{xp:50,receipts:10,shops:10,daily:1,claims:1,items:10,gold:510});
 }
 const elapsed=Math.round(performance.now()-started);
 const sorted=timings.sort((a,b)=>a-b),pct=p=>Math.round(sorted[Math.ceil(sorted.length*p)-1]);
 assert.ok(elapsed>=600000);
 console.log("Extended mixed soak: 4 accounts / 8 sessions / "+responses+" HTTP requests / 84 unique receipts, "+elapsed+" ms, p50 "+pct(.5)+" ms, p95 "+pct(.95)+" ms, no unexpected HTTP errors or mixed snapshots");
 assert.ok(pct(.95)<=250,"proposed isolated p95 gate exceeded");
}finally{await sql.end({timeout:5});}

