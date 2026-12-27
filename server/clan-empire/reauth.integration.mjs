// Disposable loopback database, synthetic signed Telegram data, no external HTTP.
import assert from "node:assert/strict";
import {createHmac,randomInt,randomUUID} from "node:crypto";
import postgres from "postgres";
import {createCharacterApi} from "./character-api.mjs";
import {createCharacterService} from "./character-service.mjs";
import {createCharacterStore} from "./character-store.mjs";
import {createTelegramSessionService,createTelegramSessionStore} from "./telegram-session.mjs";
import {createTrainingService} from "./training-service.mjs";
import {createTrainingStore} from "./training-store.mjs";
import {createInventoryService} from "./inventory-service.mjs";
import {createInventoryStore} from "./inventory-store.mjs";
import {createWalletService} from "./wallet-service.mjs";
import {createGameEntry} from "../../release/clan-empire-preview/game-entry.mjs";
import {createV04Session} from "../../release/clan-empire-preview/v04-session.mjs";

const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,prepare:false});
const origin="https://alpha.example.com",botToken=randomUUID();
const subject=randomInt(10000000000,90000000000);
function initData(id){
 const fields={auth_date:String(Math.floor(Date.now()/1000)),query_id:randomUUID(),user:JSON.stringify({id,first_name:"CI"})};
 const check=Object.keys(fields).sort().map(k=>k+"="+fields[k]).join("\n");
 const secret=createHmac("sha256","WebAppData").update(botToken).digest();
 return new URLSearchParams({...fields,hash:createHmac("sha256",secret).update(check).digest("hex")}).toString();
}
const query=(statement,params)=>sql.begin(async tx=>{
 await tx.unsafe("set local role service_role");
 return {rows:await tx.unsafe(statement,params)};
});
const sessionService=createTelegramSessionService({botToken,store:createTelegramSessionStore(query)});
const verifySession=sessionService.verify;
const unavailable=()=>{throw Error("invalid_credentials");};
const service=createCharacterService({store:createCharacterStore(query),verifyTelegramSession:verifySession,verifyTelegram:unavailable,verifyWeb:unavailable});
const driver={transaction:fn=>sql.begin(tx=>fn(async(statement,params)=>Array.from(await tx.unsafe(statement,params))))};
const trainingStore=createTrainingStore({transaction:fn=>driver.transaction(async run=>{
 await run("set local role clan_empire_training_runtime",[]);
 return fn(run);
})});
const handle=createCharacterApi({
 service,sessionService,allowedOrigins:[origin],rateLimit:async()=>true,
 trainingService:createTrainingService({verifySession,store:trainingStore}),
 inventoryService:createInventoryService({verifySession,store:createInventoryStore(driver,()=>assert.fail("missing stored rules"),{includeStats:true,enableForge:true})}),
 walletService:createWalletService({verifySession,store:{async read({provider,subject}){
  const [r]=await sql`select clan_empire.read_verified_wallet(${provider},${subject}) as wallet`;
  return r.wallet;
 }}})
});
const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
const sent=[];
async function launch(init,deviceStorage=storage,dropTraining=false){
 let latest;
 const entry=createGameEntry({apiOrigin:origin,getTelegramProof:()=>init,enableV04:true,enableTraining:true,onState(){},
  async fetchImpl(url,options){
   const response=await handle(new Request(url,{...options,headers:{...options.headers,origin}}),{rateKey:"local"});
   if(url.endsWith("/training/resolve")){
    sent.push({...JSON.parse(options.body),status:response.status});
    if(sent.length===1||dropTraining){dropTraining=false;throw Error("offline");}
   }
   return response;
  }});
 await entry.enter();
 if(entry.getState().phase==="new")await entry.register("CI Wolf","black");
 assert.equal(entry.getState().phase,"ready");
 const session=createV04Session({entry,storage:deviceStorage,reconnectMs:[],onSnapshot:s=>latest=s,onState(){}});
 await session.refresh();
 assert.ok(latest,session.getState().error);
 return {entry,session,snapshot:()=>latest};
}
try{
 const original=initData(subject);
 const first=await launch(original);
 const [{id:itemId}]=await sql`insert into clan_empire.inventory_items(account_id,template_id,slot,upgrade_rank)
  select account_id,'weapon_common','weapon',3 from clan_empire.identities
  where provider='telegram' and subject=${String(subject)} returning id`;
 await first.session.execute("training");
 assert.equal(sent[0].status,200);
 assert.equal(first.session.getState().pending.requestId,sent[0].requestId);
 assert.ok(!JSON.stringify([...memory]).includes(sent[0].proof));
 first.session.close(); // App disappears before logout.
 await assert.rejects(sessionService.login(original),/session_unavailable/);
 const other=await launch(initData(subject+1));
 assert.equal(other.session.getState().pending,null);
 assert.equal(other.snapshot().character.totalXp,0);
 assert.equal(other.snapshot().inventory.items.length,0);
 await other.session.retry();
 assert.equal(sent.length,1);
 // Keep the second account active while the first account recovers.
 const second=await launch(initData(subject));
 assert.equal(second.snapshot().character.totalXp,5);
 await sessionService.logout(sent[0].proof);
 await assert.rejects(verifySession(sent[0].proof),/invalid_credentials/);
 await second.session.retry();
 assert.equal(sent.length,2);
 assert.equal(sent[1].status,200);
 assert.notEqual(sent[1].proof,sent[0].proof);
 assert.equal(sent[1].requestId,sent[0].requestId);
 assert.equal(second.snapshot().character.totalXp,5);
 assert.equal(second.snapshot().character.energy,95);
 const [item]=second.snapshot().inventory.items;
 assert.equal(item.id,itemId);
 assert.equal(item.upgrade,3);
 await second.session.changeEquipment(itemId,"equip");
 assert.equal(second.snapshot().inventory.items[0].equipped,true);
 assert.equal(second.snapshot().inventory.items[0].upgrade,3);
 assert.equal(memory.size,0);
 // Identical UUIDs are scoped by the authenticated account, not globally.
 // Exercise real restricted training transactions across two active sessions.
 const sharedId=randomUUID();
 const results=await Promise.all(Array.from({length:8},(_,i)=>
  (i%2?other:second).entry.training.train(sharedId)));
 results.forEach((result,i)=>assert.deepEqual(result,results[i%2]));
 assert.deepEqual(results[0],{level:1,xp:5,energy:90});
 assert.deepEqual(results[1],{level:1,xp:5,energy:95});
 await Promise.all([second.session.refresh(),other.session.refresh()]);
 assert.equal(second.snapshot().character.totalXp,10);
 assert.equal(other.snapshot().character.totalXp,5);
 assert.equal(second.snapshot().inventory.items[0].id,itemId);
 assert.equal(other.snapshot().inventory.items.length,0);
 for(const player of [subject,subject+1]){
  const [row]=await sql`select count(*)::int as n from clan_empire.training_receipts r
   join clan_empire.identities i using(account_id)
   where i.provider='telegram' and i.subject=${String(player)} and r.request_id=${sharedId}`;
  assert.equal(row.n,1);
 }
 // The cancelled player captured credentials but has not reached fetch.
 // An independent account must still be able to use that same UUID.
 const cancelledId=randomUUID();
 const cancelled=other.entry.training.train(cancelledId);
 const leave=other.entry.logout();
 const surviving=second.entry.training.train(cancelledId);
 await assert.rejects(cancelled,/authentication_required/);
 await leave;
 assert.deepEqual(await surviving,{level:1,xp:5,energy:85});
 assert.equal(sent.filter(r=>r.requestId===cancelledId).length,1);
 await second.session.refresh();
 assert.equal(second.snapshot().character.totalXp,15);
 const cancelledRows=await sql`select c.total_xp::int as xp,c.energy,
  (select count(*)::int from clan_empire.training_receipts r where r.account_id=c.account_id and r.request_id=${cancelledId}) as receipts
  from clan_empire.characters c join clan_empire.identities i using(account_id)
  where i.provider='telegram' and i.subject=${String(subject+1)}`;
 assert.deepEqual(Array.from(cancelledRows),[{xp:5,energy:95,receipts:0}]);
 const [survivingRow]=await sql`select count(*)::int as n from clan_empire.training_receipts r
   join clan_empire.identities i using(account_id)
   where i.provider='telegram' and i.subject=${String(subject)} and r.request_id=${cancelledId}`;
 assert.equal(survivingRow.n,1);
 other.session.close();
 second.session.close();await second.entry.logout();
 // Two signed sessions for a third account, each in entirely separate
 // device storage. A's committed-but-lost training is not in B's journal.
 function independentStorage(){
  const data=new Map();
  return {data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 }
 const storeA=independentStorage(),storeB=independentStorage();
 const deviceA=await launch(initData(subject+2),storeA,true);
 const deviceB=await launch(initData(subject+2),storeB);
 assert.equal(deviceA.snapshot().character.gameId,deviceB.snapshot().character.gameId);
 const start=sent.length;
 await deviceA.session.execute("training");
 assert.equal(sent[start].status,200);
 assert.equal(deviceA.session.getState().pending.requestId,sent[start].requestId);
 assert.equal(storeB.data.size,0);
 assert.equal(deviceB.snapshot().character.totalXp,0);
 await deviceB.session.refresh();
 assert.equal(deviceB.snapshot().character.totalXp,5);
 await deviceB.session.execute("training");
 assert.notEqual(sent[start].requestId,sent[start+1].requestId);
 assert.notEqual(sent[start].proof,sent[start+1].proof);
 await deviceA.session.retry();
 assert.equal(sent.length,start+2);
 await deviceA.session.refresh();
 await deviceA.session.retry();
 assert.equal(sent[start+2].requestId,sent[start].requestId);
 assert.equal(deviceA.session.getState().pending,null);
 assert.equal(storeA.data.size,0);
 assert.equal(storeB.data.size,0);
 for(const d of [deviceA,deviceB]){
  await d.session.refresh();
  assert.equal(d.snapshot().character.totalXp,10);
  assert.equal(d.snapshot().character.energy,90);
 }
 deviceA.session.close();await deviceA.entry.logout();
 await deviceB.session.execute("training");
 assert.equal(deviceB.snapshot().character.totalXp,15);
 deviceB.session.close();await deviceB.entry.logout();
 console.log("Independent signed same-account devices converged after lost response and one device logout");
 console.log("Signed Telegram re-entry, account isolation, revocation, concurrent UUID-scoped replay and pre-dispatch cancellation passed");
}finally{await sql.end({timeout:5});}
