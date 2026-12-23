// Disposable loopback database only. Use real minute boundaries, never reset counters.
import assert from "node:assert/strict";
import {performance} from "node:perf_hooks";
import {randomUUID,randomInt} from "node:crypto";
import {setTimeout as delay} from "node:timers/promises";
import postgres from "postgres";
import {createRateLimiter,RATE_SQL} from "./runtime.mjs";
import {createCharacterApi} from "./character-api.mjs";
import {createTrainingStore} from "./training-store.mjs";
import {createTrainingService} from "./training-service.mjs";

const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,prepare:false,max:10});
const origin="https://alpha.example.com",secret=randomUUID(),key=randomUUID();
const subject=String(randomInt(10000000000,90000000000));
const proofs=[randomUUID(),randomUUID()];
const subjects=new Map(proofs.map(proof=>[proof,subject]));
let executions=0;
const trainingService=createTrainingService({
 verifySession:async proof=>{
  assert.ok(subjects.has(proof));
  executions++;
  return {provider:"telegram",subject:subjects.get(proof)};
 },
 store:createTrainingStore({transaction:fn=>sql.begin(async tx=>{
  await tx.unsafe("set local role clan_empire_training_runtime");
  return fn(async(statement,params)=>Array.from(await tx.unsafe(statement,params)));
 })})
});
function instance(){
 const rateLimit=createRateLimiter((statement,params)=>sql.begin(async tx=>{
  assert.equal(statement,RATE_SQL);
  await tx.unsafe("set local role clan_empire_runtime");
  return {rows:await tx.unsafe(statement,params)};
 }),secret);
 return createCharacterApi({allowedOrigins:[origin],rateLimit,trainingService,
  service:{get:async()=>null,register:async()=>null},
  walletService:async proof=>{assert.ok(proofs.includes(proof));return {gold:0,crystals:0};}});
}
const servers=[instance(),instance()];
function send(tab,rateKey=key,requestId){
 const path=requestId?"training/resolve":"wallet/read";
 const request=new Request(origin+"/v1/"+path,{method:"POST",headers:{origin,"content-type":"application/json"},
  body:JSON.stringify({proof:proofs[tab],requestId})});
 return servers[tab](request,{rateKey});
}
async function windowState(){
 const [row]=await sql`with t as (select extract(epoch from clock_timestamp()) as ts)
 select (60000-mod(ts*1000,60000))::int as remaining,
 coalesce((select hits from clan_empire.rate_windows where bucket='global' and minute=floor(ts/60)),0) as hits from t`;
 return row;
}
try{
 const [{id}]=await sql`select clan_empire.register_verified_identity('telegram',${subject},'CI limiter','black') as id`;
 const state=async()=>{const [r]=await sql`select total_xp::int as xp,energy,
  (select count(*)::int from clan_empire.training_receipts where account_id=${id}) as receipts
  from clan_empire.characters where account_id=${id}`;return r;};
 const start=await windowState();
 if(start.remaining<15000||start.hits>250)await delay(start.remaining+100);
 const initial=(await windowState()).hits;
 const reads=await Promise.all(Array.from({length:29},(_,i)=>send(i%2)));
 assert.ok(reads.every(r=>r.status===200));
 const token=randomUUID();
 const committed=await send(0,key,token);
 assert.equal(committed.status,200);
 const rejected=await Promise.all(Array.from({length:10},(_,i)=>send(i%2,key,i%2?token:randomUUID())));
 for(const response of rejected){
  assert.equal(response.status,429);
  assert.equal(response.headers.get("retry-after"),"60");
  assert.equal(response.headers.get("access-control-expose-headers"),"Retry-After");
  assert.deepEqual(await response.json(),{error:"rate_limited"});
 }
 assert.equal(executions,1);
 assert.deepEqual(await state(),{xp:5,energy:95,receipts:1});
 console.log("Two sessions / one key: 30 accepted, 10 HTTP 429, one training receipt");
 const available=300-initial-30;
 const others=await Promise.all(Array.from({length:available+5},(_,i)=>send(i%2,"peer-"+(i%12))));
 assert.equal(others.filter(r=>r.status===200).length,available);
 assert.equal(others.filter(r=>r.status===429).length,5);
 const full=await windowState();
 assert.equal(full.hits,300);
 await delay(full.remaining+150);
 const retry=await send(1,key,token);
 assert.equal(retry.status,200);
 assert.deepEqual(await retry.json(),await committed.json());
 assert.deepEqual(await state(),{xp:5,energy:95,receipts:1});
 assert.equal(executions,2);
 console.log("Global cap 300, next real minute accepted replay from second session without extra XP/debit");
 // Bounded multi-account workload on the real shared limiter and restricted
 // training store. Eight new UTC-independent identities, two sessions each,
 // eight unique operations per account, each delivered twice.
 const players=[];
 for(let i=0;i<8;i++){
  const player=String(Number(subject)+i+1);
  const [{id:accountId}]=await sql`select clan_empire.register_verified_identity('telegram',${player},'CI load','black') as id`;
  const deviceProofs=[randomUUID(),randomUUID()];
  for(const proof of deviceProofs)subjects.set(proof,player);
  players.push({accountId,deviceProofs,ids:Array.from({length:8},()=>randomUUID())});
 }
 const ready=await windowState();
 if(ready.remaining<15000||ready.hits>172)await delay(ready.remaining+150);
 const beforeExecutions=executions,started=performance.now();
 const workload=players.flatMap((player,i)=>player.ids.flatMap(requestId=>player.deviceProofs.map((proof,tab)=>({i,requestId,proof,tab}))));
 const samples=await Promise.all(workload.map(async ({i,requestId,proof,tab})=>{
  const begin=performance.now();
  const response=await servers[tab](new Request(origin+"/v1/training/resolve",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({proof,requestId})}),{rateKey:key+"-load-"+i});
  assert.equal(response.status,200);
  return {body:await response.json(),ms:performance.now()-begin};
 }));
 const elapsed=Math.round(performance.now()-started);
 assert.equal(executions-beforeExecutions,128);
 for(let i=0;i<samples.length;i+=2)assert.deepEqual(samples[i].body,samples[i+1].body);
 for(const {accountId} of players){
  const [row]=await sql`select total_xp::int as xp,energy,
   (select count(*)::int from clan_empire.training_receipts where account_id=${accountId}) as receipts
   from clan_empire.characters where account_id=${accountId}`;
  assert.deepEqual(row,{xp:40,energy:60,receipts:8});
 }
 const timings=samples.map(s=>s.ms).sort((a,b)=>a-b);
 const pct=p=>Math.round(timings[Math.ceil(timings.length*p)-1]);
 console.log("Isolated training burst: 8 accounts / 16 sessions / 128 HTTP requests / 64 receipts; elapsed "+elapsed+" ms, p50 "+pct(.5)+" ms, p95 "+pct(.95)+" ms, 0 unexpected HTTP errors");
}finally{await sql.end({timeout:5});}
