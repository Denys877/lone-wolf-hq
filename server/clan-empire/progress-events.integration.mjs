// Disposable loopback database only. Exercise independent accounts and event scopes.
import assert from "node:assert/strict";
import {randomUUID,randomInt} from "node:crypto";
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
const boss=createBossService({verifySession,store:createBossStore(driver(),{enableChronicle:true})});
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
 const questStores=["UTC","America/New_York","Asia/Tokyo"].map(zone=>createQuestStore(driver(zone),{enableChronicle:true}));
 const claims=await Promise.all(questStores.map(store=>store.claim(identity,"daily_hunts")));
 assert.equal(claims.filter(c=>!c.alreadyClaimed).length,1);
 const first=await events(players[0]),second=await events(players[1]);
 assert.equal(first.filter(r=>r.eventType==="quest_claim").length,1);
 assert.equal(second.filter(r=>r.eventType==="quest_claim").length,0);
 const [after]=await sql`select total_xp::int as xp,energy,gold::int as gold from clan_empire.characters join clan_empire.wallets using(account_id) where account_id=${ids[0]}`;
 assert.deepEqual(after,{xp:10180,energy:50,gold:90});
 console.log("Concurrent quest claims across three time zones: one reward and one chronicle entry");
}finally{await sql.end({timeout:5});}
