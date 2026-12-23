// Bounded 65-second cross-window smoke/soak; not a production capacity claim.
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
import {createSnapshotService} from "./snapshot-service.mjs";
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
const snapshotService=createSnapshotService({verifySession:sessions.verify,query:(statement,params)=>roleQuery("clan_empire_snapshot_runtime",statement,params)});
const rateLimit=createRateLimiter(runtimeQuery,secret);
const servers=[0,1].map(()=>createCharacterApi({service:{get:async()=>null,register:async()=>null},allowedOrigins:[origin],rateLimit,trainingService,snapshotService}));
let responses=0;const timings=[];
async function send(i,tab,path,proof,requestId){
 const start=performance.now();
 const r=await servers[tab](new Request(origin+"/v1/"+path,{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({proof,...(requestId?{requestId}:{})})}),{rateKey:key+"-"+i+"-"+tab});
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
  players.push({id,proofs});
 }
 // Avoid consuming leftover traffic from the previous CI burst, never reset counters.
 const ready=await windowState();if(ready.hits>60)await delay(ready.remaining+150);
 const started=performance.now(),rounds=14;
 for(let round=0;round<rounds;round++){
  await Promise.all(players.map(async ({proofs},i)=>{
   const requestId=randomUUID();
   const receipts=await Promise.all(proofs.map((proof,tab)=>send(i,tab,"training/resolve",proof,requestId)));
   assert.deepEqual(receipts[0],receipts[1]);
   const reads=await Promise.all(proofs.map((proof,tab)=>send(i,tab,"snapshot/read",proof)));
   for(const {snapshot:s} of reads){
    assert.equal(s.character.totalXp,(round+1)*5);
    assert.equal(s.character.energy,100-(round+1)*5);
    assert.equal(s.wallet.gold,0);assert.equal(s.inventory.items.length,0);
   }
   assert.equal(reads[0].snapshot.character.gameId,reads[1].snapshot.character.gameId);
  }));
  if(round<rounds-1)await delay(5000);
 }
 assert.equal(responses,rounds*16);
 for(const {id} of players){
  const [row]=await sql`select total_xp::int as xp,energy,
   (select count(*)::int from clan_empire.training_receipts where account_id=${id}) as receipts
   from clan_empire.characters where account_id=${id}`;
  assert.deepEqual(row,{xp:70,energy:30,receipts:14});
 }
 const elapsed=Math.round(performance.now()-started);
 const sorted=timings.sort((a,b)=>a-b),pct=p=>Math.round(sorted[Math.ceil(sorted.length*p)-1]);
 assert.ok(elapsed>=65000);
 console.log("Snapshot sustained smoke: 4 accounts / 8 sessions / "+responses+" requests / 56 unique receipts, "+elapsed+" ms, p50 "+pct(.5)+" ms, p95 "+pct(.95)+" ms, no unexpected HTTP errors or mixed snapshots");
}finally{await sql.end({timeout:5});}
