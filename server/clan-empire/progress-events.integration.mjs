// Disposable loopback database only. Exercise independent accounts and event scopes.
import assert from "node:assert/strict";
import {randomUUID,randomInt} from "node:crypto";
import {xpThreshold} from "./rules.mjs";
import {createTrainingStore} from "./training-store.mjs";
import {createTrainingService} from "./training-service.mjs";
import {ACHIEVEMENT_SQL} from "./achievement-store.mjs";
import postgres from "postgres";
import {createBossService} from "./boss-service.mjs";
import {createBossStore} from "./boss-store.mjs";
import {createHuntService} from "./hunt-service.mjs";
import {createHuntStore} from "./hunt-store.mjs";
import {createQuestStore} from "./quest-store.mjs";
import {createChronicleService} from "./chronicle-service.mjs";

const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,prepare:false,max:8});
const driver=(zone="UTC")=>({transaction:fn=>sql.begin(async tx=>{
 await tx`select set_config('TimeZone',${zone},true)`;
 return fn(async(statement,params)=>Array.from(await tx.unsafe(statement,params)));
})});
const base=randomInt(10000000000,90000000000);
const players=[String(base),String(base+1)];
const verifySession=async proof=>{
 if(!players.includes(proof))throw Error("invalid_credentials");
 return {provider:"telegram",subject:proof};
};
const hunt=createHuntService({verifySession,store:createHuntStore(driver()),enableRewards:true,enableChronicle:true,enableAchievements:true});
const boss=createBossService({verifySession,store:createBossStore(driver(),{enableChronicle:true,enableAchievements:true})});
const history=createChronicleService({verifySession,driver:driver()});
async function events(proof){
 const rows=[];
 let cursor=null;
 do{
  const page=await history({proof,limit:2,cursor});
  rows.push(...page.items);
  assert.ok(rows.length<50,"non-terminating pagination");
  cursor=page.nextCursor;
 }while(cursor);
 assert.equal(rows.length,new Set(rows.map(r=>r.eventKey)).size);
 return rows;
}
try{
 const ids=[];
 for(const subject of players){
  const [{id}]=await sql`select clan_empire.register_verified_identity('telegram',${subject},'CI events','black') as id`;
  await sql`update clan_empire.characters set total_xp=10000,health=100,energy=100,energy_at=clock_timestamp(),health_at=clock_timestamp() where account_id=${id}`;
  ids.push(id);
 }
 const requestId=randomUUID();
 const actions=players.flatMap(proof=>[
  ()=>hunt({proof,requestId,enemyId:"forest_beast"}),
  ()=>boss({proof,requestId,bossId:"forest_guardian"})
 ]);
 const results=await Promise.all(Array.from({length:16},(_,i)=>actions[i%4]()));
 results.forEach((result,i)=>assert.deepEqual(result,results[i%4]));
 for(const [index,id] of ids.entries()){
  const [r]=await sql`select total_xp::int as xp,energy,gold::int as gold from clan_empire.characters join clan_empire.wallets using(account_id) where account_id=${id}`;
  assert.deepEqual(r,{xp:10110,energy:70,gold:55});
  const rows=await events(players[index]);
  assert.equal(rows.filter(r=>r.eventType==="hunt_win").length,1);
  assert.equal(rows.filter(r=>r.eventType==="boss_win").length,1);
  assert.equal(rows.filter(r=>r.details.achievementId==="first_win").length,1);
 }
 console.log("Same UUID across hunt and boss, two players, sixteen calls: four distinct effects");
 const identity=await verifySession(players[0]);
 for(let i=0;i<2;i++)await hunt({proof:players[0],requestId:randomUUID(),enemyId:"forest_beast"});
 const questStores=["UTC","America/New_York","Asia/Tokyo"].map(zone=>createQuestStore(driver(zone),{enableChronicle:true,enableAchievements:true}));
 const claims=await Promise.all(questStores.map(store=>store.claim(identity,"daily_hunts")));
 assert.equal(claims.filter(c=>!c.alreadyClaimed).length,1);
 const first=await events(players[0]),second=await events(players[1]);
 assert.equal(first.filter(r=>r.eventType==="quest_claim").length,1);
 assert.equal(second.filter(r=>r.eventType==="quest_claim").length,0);
 const [after]=await sql`select total_xp::int as xp,energy,gold::int as gold from clan_empire.characters join clan_empire.wallets using(account_id) where account_id=${ids[0]}`;
 assert.deepEqual(after,{xp:10180,energy:50,gold:90});
 console.log("Concurrent quest claims across three time zones: one reward and one chronicle entry");
 const flags={enableChronicle:true,enableAchievements:true};
 const trainer=db=>createTrainingService({verifySession,store:createTrainingStore(db,flags)});
 const train=trainer(driver());
 const proof=players[0],account=ids[0];
 async function prepare(level,xp){
  await sql`update clan_empire.characters set total_xp=${xpThreshold(level)-xp},energy=100,health=100,
   energy_at=clock_timestamp(),health_at=clock_timestamp() where account_id=${account}`;
 }
 await prepare(25,5);
 const input={proof,requestId:randomUUID()};
 const failing=trainer({transaction:fn=>driver().transaction(query=>fn((stmt,args)=>{
  if(stmt===ACHIEVEMENT_SQL.unlock)throw Error("unlock_failed");
  return query(stmt,args);
 }))});
 await assert.rejects(failing(input),/unlock_failed/);
 const [rollback]=await sql`select total_xp::int as xp,energy,
  (select count(*)::int from clan_empire.training_receipts where account_id=${account}) as receipts
  from clan_empire.characters where account_id=${account}`;
 assert.deepEqual(rollback,{xp:xpThreshold(25)-5,energy:100,receipts:0});
 assert.deepEqual(await events(proof),first);
 const trained=await Promise.all(Array.from({length:8},()=>train(input)));
 trained.forEach(r=>assert.deepEqual(r,{xp:5,level:25,energy:95}));
 await prepare(50,90);
 const fight={proof,requestId:randomUUID(),bossId:"forest_guardian"};
 await Promise.all([boss(fight),boss(fight)]);
 await prepare(100,40);
 const wins=await Promise.all(questStores.map(store=>store.claim(identity,"daily_wins")));
 assert.equal(wins.filter(c=>!c.alreadyClaimed).length,1);
 const records=await events(proof);
 for(const level of [25,50,100]){
  assert.equal(records.filter(r=>r.eventType==="title_unlock"&&r.details.level===level).length,1);
  assert.equal(records.filter(r=>r.eventType==="level_up"&&r.details.to===level).length,1);
  assert.equal(records.filter(r=>r.details.achievementId==="level_"+level).length,1);
 }
 const [summary]=await sql`select total_xp::int as xp,
  (select count(*)::int from clan_empire.character_achievement_events where account_id=${account} and event_type='hunt_win') as hunts
  from clan_empire.characters where account_id=${account}`;
 assert.deepEqual(summary,{xp:xpThreshold(100),hunts:3});
 assert.deepEqual(await events(players[1]),second);
 console.log("Training, boss and quest level milestones: rollback, retries and isolated achievements passed");
 // Three time groups within one millisecond. The cursor must preserve all six
 // fractional digits even when the driver serializes timestamptz via Date.
 await sql`update clan_empire.character_chronicle set created_at=
   '2026-01-01 00:00:00.000100+00'::timestamptz +
   case event_type when 'level_up' then interval '1 microsecond'
                   when 'title_unlock' then interval '2 microseconds'
                   else interval '3 microseconds' end
   where account_id=${account}`;
 const expected=await sql`select event_key from clan_empire.character_chronicle
  where account_id=${account} order by created_at desc,event_key desc`;
 assert.deepEqual((await events(proof)).map(r=>r.eventKey),expected.map(r=>r.event_key));
 console.log("Microsecond cursors and identical timestamps preserve every event in order");
}finally{await sql.end({timeout:5});}
