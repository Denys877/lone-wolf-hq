// Disposable loopback database only. Exercise the real mutation transports and
// HTTP handler with synthetic session identities and independent client storage.
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import postgres from "postgres";
import {createInventoryService} from "./inventory-service.mjs";
import {createInventoryStore} from "./inventory-store.mjs";
import {performance} from "node:perf_hooks";
import {createCharacterApi} from "./character-api.mjs";
import {createDailyLoginService,createDailyLoginStore} from "./daily-login-store.mjs";
import {createTrainingService} from "./training-service.mjs";
import {createTrainingStore} from "./training-store.mjs";
import {createHuntService} from "./hunt-service.mjs";
import {createHuntStore} from "./hunt-store.mjs";
import {createSessionShop} from "./shop-purchase-adapter.mjs";
import {createCraftingService} from "./crafting-service.mjs";
import {createCraftingStore} from "./crafting-store.mjs";
import {createForgeService,createForgeStore} from "./forge-service.mjs";
import {createPotionService} from "./potion-service.mjs";
import {createPotionStore} from "./potion-store.mjs";
import {createBossService} from "./boss-service.mjs";
import {createBossStore} from "./boss-store.mjs";
import {createV04Session,RECONNECT_MS} from "../../release/clan-empire-preview/v04-session.mjs";
import {createV04Client} from "../../release/clan-empire-preview/v04-client.mjs";
import {createHuntClient} from "../../release/clan-empire-preview/hunt-client.mjs";
import {createTrainingClient} from "../../release/clan-empire-preview/training-client.mjs";
import {createShopClient} from "../../release/clan-empire-preview/shop-client.mjs";

const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:8,prepare:false});
const driver={transaction:fn=>sql.begin(tx=>fn(async(statement,params)=>Array.from(await tx.unsafe(statement,params))))};
const subject=String(100000000000000+Number.parseInt(randomUUID().slice(0,8),16));
const origin="https://alpha.example.com";
const active=new Set();
async function verifySession(proof){
 if(!active.has(proof))throw Error("invalid_credentials");
 return {provider:"telegram",subject};
}
const quick=createForgeService({verifySession,store:createForgeStore(driver)});
const handle=createCharacterApi({
 service:{get:async()=>null,register:async()=>null},allowedOrigins:[origin],rateLimit:async()=>true,
 inventoryService:createInventoryService({verifySession,store:createInventoryStore(driver,()=>assert.fail("missing stored rules"),{includeStats:true,enableForge:true})}),
 dailyLoginService:createDailyLoginService({verifySession,store:createDailyLoginStore(driver)}),
 trainingService:createTrainingService({verifySession,store:createTrainingStore(driver)}),
 huntService:createHuntService({verifySession,store:createHuntStore(driver,{random:()=>0}),enableLoot:true,enableRewards:true}),
 shopService:createSessionShop({sessions:{verify:verifySession},query:async(statement,params)=>({rows:await sql.unsafe(statement,params)})}),
 craftingService:createCraftingService({verifySession,store:createCraftingStore(driver),newItemId:randomUUID}),
 // This base has no anvil of the alpha: the order of the screen goes to the quick upgrade of the
 // same receipts. The anvil itself is checked by render-alpha-forge.integration.mjs.
 forgeWorkService:async({proof,action,itemId,requestId})=>{
  assert.match(action,/^upgrade:[01]$/);
  const r=await quick({proof,itemId,requestId});
  return {itemId:r.itemId,action,upgrade:r.upgrade,until:0,goldPaid:r.goldPaid,materials:{}};
 },
 potionService:createPotionService({verifySession,store:createPotionStore(driver)}),
 bossService:createBossService({verifySession,store:createBossStore(driver)})
});
try{
 const [{id}]=await sql`select clan_empire.register_verified_identity('telegram',${subject},'CI recovery','black') as id`;
 await sql`update clan_empire.characters set total_xp=10000,energy=100,health=100,energy_at=clock_timestamp(),health_at=clock_timestamp() where account_id=${id}`;
 await sql`select clan_empire.apply_wallet_event(${id},'ci:recovery',500,0)`;
 await sql`insert into clan_empire.material_stock(account_id,material_id,quantity) values (${id},'bone',4),(${id},'hide',1)`;
 const character=async()=>{
  const [r]=await sql`select total_xp,energy,health from clan_empire.characters where account_id=${id}`;
  return {gameId:id,totalXp:Number(r.total_xp),energy:r.energy,health:r.health};
 };
 const wallet=async()=>({gold:Number((await sql`select gold from clan_empire.wallets where account_id=${id}`)[0].gold)});
 const inventory=async()=>({items:Array.from(await sql`select id,upgrade_rank from clan_empire.inventory_items where account_id=${id} order by id`)});
 const snapshot=async()=>({character:await character(),wallet:await wallet(),inventory:await inventory()});
 function open(memory,drop=false){
  const proof=randomUUID(),requests=[],statuses=[];
  active.add(proof);
  const transport={apiOrigin:origin,getCredentials:()=>({provider:"telegram_session",proof}),
   async fetchImpl(url,options){
    requests.push(JSON.parse(options.body));
    const response=await handle(new Request(url,{...options,headers:{...options.headers,origin}}),{rateKey:"local"});
    statuses.push(response.status);
    if(drop)throw Error("lost_after_commit");
    return response;
   }};
  const entry={getState:()=>({phase:"ready",character:{gameId:id}}),hasSession:()=>active.has(proof),
   readCharacter:character,wallet:{read:wallet},inventory:{list:inventory},v04:createV04Client(transport),
   training:createTrainingClient(transport),hunt:createHuntClient(transport),shop:createShopClient(transport)};
  const storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
  let latest;
  const session=createV04Session({entry,storage,onSnapshot:s=>latest=s,onState(){},sleep:async()=>{}});
  return {session,requests,statuses,latest:()=>latest,close(){session.close();active.delete(proof);}};
 }
 async function recover(kind,...args){
  const memory=new Map(),first=open(memory,true);
  await first.session.refresh();
  await first.session.execute(kind,...args);
  // The game itself asks again with the very same request before giving up.
  const [sent]=first.requests;
  assert.deepEqual(first.statuses,Array(RECONNECT_MS.length+1).fill(200),kind);
  for(const again of first.requests)assert.deepEqual(again,sent);
  assert.equal(first.session.getState().pending.requestId,sent.requestId);
  assert.ok(!JSON.stringify([...memory]).includes(sent.proof));
  first.close();
  const committed=await snapshot(),next=open(memory);
  await next.session.retry();
  assert.equal(next.requests.length,0);
  await next.session.refresh();
  await Promise.all([next.session.retry(),next.session.retry()]);
  assert.deepEqual(next.statuses,[200],kind);
  assert.notEqual(next.requests[0].proof,sent.proof);
  assert.deepEqual(next.requests[0],{...sent,proof:next.requests[0].proof});
  assert.equal(next.session.getState().pending,null,kind);
  assert.equal(memory.size,0);
  assert.deepEqual(next.latest(),committed);
  const result=next.session.getState().result;
  next.close();
  return result;
 }
 await recover("training");
 await recover("hunt","forest_beast");
 const purchase=await recover("purchase","weapon_common");
 await recover("forge","upgrade:0@"+purchase.itemId);
 await recover("potion","health","buy");
 await recover("craft","weapon_common");
 await recover("boss","forest_guardian");
 const current=await snapshot();
 assert.equal(current.character.totalXp,10115);
 assert.equal(current.character.energy,65);
 assert.equal(current.wallet.gold,305);
 assert.equal(current.inventory.items.length,3);
 assert.equal(current.inventory.items.find(i=>i.id===purchase.itemId).upgrade_rank,1);
 const stock=await sql`select material_id,quantity from clan_empire.material_stock where account_id=${id}`;
 assert.deepEqual(Object.fromEntries(stock.map(r=>[r.material_id,Number(r.quantity)])),{bone:0,hide:0,essence:1,fang:1});
 const [potion]=await sql`select quantity from clan_empire.potion_stock where account_id=${id} and potion_id='health'`;
 assert.equal(Number(potion.quantity),1);
 console.log("Seven lost responses recovered after session replacement without repeated economic effects");
 // Device B spends more energy while A is offline. Replaying A's
 // earlier receipt must not overwrite the newer snapshot or require energy.
 const journal=new Map(),offline=open(journal,true),other=open(new Map());
 await Promise.all([offline.session.refresh(),other.session.refresh()]);
 await offline.session.execute("training");
 offline.close();
 await other.session.execute("training");
 const restored=open(journal);
 await restored.session.refresh();
 await restored.session.retry();
 assert.equal(restored.session.getState().result.energy,60);
 assert.equal(restored.latest().character.energy,55);
 assert.equal(restored.latest().character.totalXp,10125);
 assert.deepEqual(restored.latest(),other.latest());
 await sql`update clan_empire.characters set energy=5,energy_at=clock_timestamp() where account_id=${id}`;
 await Promise.all([restored.session.refresh(),other.session.refresh()]);
 await Promise.all([restored,other].map(device=>device.session.execute("training")));
 const states=[restored,other].map(device=>device.session.getState());
 assert.equal(states.filter(s=>s.result?.energy===0).length,1);
 assert.equal(states.filter(s=>s.error==="insufficient_energy"&&s.refreshRequired).length,1);
 assert.ok(states.every(s=>s.pending===null));
 await Promise.all([restored.session.refresh(),other.session.refresh()]);
 assert.deepEqual(restored.latest(),other.latest());
 assert.equal(restored.latest().character.totalXp,10130);
 assert.equal(restored.latest().character.energy,0);
 assert.equal(restored.latest().wallet.gold,305);
 for(const device of [restored,other])device.close();
 console.log("Independent sessions converged after delayed replay and competing energy spends");
 const daily=await recover("daily");
 assert.equal(daily.alreadyClaimed,false);
 assert.equal(daily.gold,10);
 assert.equal((await wallet()).gold,315);
 console.log("Daily login survived lost response and replacement login");
 // Three different endpoints compete for the same final 100 gold.
 await sql`select clan_empire.apply_wallet_event(${id},'ci:recovery:reserve',-215,0)`;
 const devices=[open(new Map()),open(new Map()),open(new Map())];
 const actions=[["forge","upgrade:1@"+purchase.itemId],["potion","health","buy"],["purchase","weapon_common"]];
 await Promise.all(devices.map(d=>d.session.refresh()));
 const countDebits=async()=>Number((await sql`select count(*) as n from clan_empire.wallet_events where account_id=${id} and gold_delta=-100`)[0].n);
 const debits=await countDebits();
 await Promise.all(devices.map((d,i)=>d.session.execute(...actions[i])));
 const outcomes=devices.map(d=>d.session.getState());
 const winner=outcomes.findIndex(s=>s.result);
 assert.equal(outcomes.filter(s=>s.result).length,1);
 assert.equal(await countDebits(),debits+1);
 const spent=await snapshot();
 assert.equal(spent.wallet.gold,0);
 assert.equal(spent.inventory.items.length,winner===2?4:3);
 assert.equal(spent.inventory.items.find(i=>i.id===purchase.itemId).upgrade_rank,winner===0?2:1);
 const [healthPotion]=await sql`select quantity from clan_empire.potion_stock where account_id=${id} and potion_id='health'`;
 assert.equal(Number(healthPotion?.quantity??0),winner===1?2:1);
 await Promise.all(devices.map(d=>d.session.refresh()));
 for(const [index,d] of devices.entries()){
  assert.deepEqual(d.latest(),spent);
  if(index!==winner)assert.equal(outcomes[index].error,index===2?"purchase_rejected":"insufficient_gold");
  assert.equal(d.session.getState().pending,null);
  d.close();
 }
 // Shop must be rejected even when it happened to win the previous race.
 const empty=open(new Map());
 await empty.session.refresh();
 await empty.session.execute("purchase","weapon_common");
 assert.deepEqual(empty.statuses,[409]);
 assert.equal(empty.session.getState().error,"purchase_rejected");
 assert.equal(empty.session.getState().pending,null);
 assert.deepEqual(await snapshot(),spent);
 empty.close();
 console.log("Shop, forge and alchemy compete for one debit with confirmed rejections");
 // One remaining bag slot. A hunt can still finish without loot if a
 // purchase or craft takes the slot. Neither loser may consume resources.
 await sql`select clan_empire.apply_wallet_event(${id},'ci:recovery:bag',100,0)`;
 await sql`update clan_empire.characters set energy=10,energy_at=clock_timestamp() where account_id=${id}`;
 await sql`update clan_empire.material_stock set quantity=case material_id when 'hide' then 1 else 4 end
  where account_id=${id} and material_id in ('bone','hide')`;
 await sql`insert into clan_empire.inventory_items(account_id,template_id,slot)
  select ${id},'weapon_common','weapon' from generate_series(1,${19-spent.inventory.items.length}::int)`;
 const beforeBag=await snapshot();
 assert.equal(beforeBag.inventory.items.length,19);
 const racers=[open(new Map()),open(new Map()),open(new Map())];
 await Promise.all(racers.map(d=>d.session.refresh()));
 const [hunt,craft,shop]=racers.map(d=>d.session);
 await Promise.all([hunt.execute("hunt","forest_beast"),craft.execute("craft","weapon_common"),shop.execute("purchase","weapon_common")]);
 const battle=hunt.getState().result,created=craft.getState().result,bought=shop.getState().result;
 assert.equal(battle.victory,true);
 const awarded=[battle.lootItemId,created?.item.id,bought?.itemId].filter(Boolean);
 assert.equal(awarded.length,1);
 if(!created)assert.equal(craft.getState().error,"bag_full");
 if(!bought)assert.equal(shop.getState().error,"purchase_rejected");
 const full=await snapshot();
 assert.equal(full.inventory.items.length,20);
 assert.ok(full.inventory.items.some(item=>item.id===awarded[0]));
 assert.equal(full.wallet.gold,bought?10:110);
 assert.equal(full.character.energy,0);
 assert.equal(full.character.totalXp,beforeBag.character.totalXp+20);
 const remaining=await sql`select material_id,quantity from clan_empire.material_stock where account_id=${id} and material_id in ('bone','hide') order by material_id`;
 assert.deepEqual(remaining.map(r=>Number(r.quantity)),created?[0,0]:[4,1]);
 await Promise.all(racers.map(d=>d.session.refresh()));
 for(const d of racers){
  assert.deepEqual(d.latest(),full);
  assert.equal(d.session.getState().pending,null);
  d.close();
 }
 console.log("Hunt loot, crafting and shop serialized the last bag slot without extra costs");
 // Two independent authenticated devices race equipment in the same slot.
 const proofs=[randomUUID(),randomUUID()];
 proofs.forEach(proof=>active.add(proof));
 async function post(path,proof,body){
  const res=await handle(new Request(origin+path,{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({proof,...body})}),{rateKey:"local"});
  assert.equal(res.status,200,path);
  return res.json();
 }
 const candidates=(await sql`select id from clan_empire.inventory_items where account_id=${id} and template_id='weapon_common' order by id limit 2`).map(item=>item.id);
 assert.equal(candidates.length,2);
 const equips=await Promise.all(candidates.map((itemId,i)=>post("/v1/inventory/change",proofs[i],{itemId,action:"equip"})));
 for(const {inventory} of equips)assert.equal(inventory.items.filter(i=>i.equipped&&i.templateId==="weapon_common").length,1);
 const reads=await Promise.all(proofs.map(proof=>post("/v1/inventory/list",proof,{})));
 assert.deepEqual(reads[0],reads[1]);
 assert.equal(reads[0].inventory.items.length,20);
 const equipped=reads[0].inventory.items.filter(i=>i.equipped);
 assert.equal(equipped.length,1);
 assert.ok(candidates.includes(equipped[0].id));
 assert.deepEqual(await snapshot(),full);
 // Bounded burst through the genuine HTTP handler and PostgreSQL stores.
 // Same receipt from both devices must not grant an extra daily reward.
 const requestId=randomUUID();
 const countReceipts=async()=>Number((await sql`select count(*) as n from clan_empire.daily_login_receipts where account_id=${id}`)[0].n);
 const receiptCount=await countReceipts();
 const started=performance.now();
 const replies=await Promise.all(Array.from({length:32},(_,i)=>post("/v1/daily/claim",proofs[i%2],{requestId})));
 const elapsed=Math.round(performance.now()-started);
 for(const reply of replies){
  assert.deepEqual(reply,replies[0]);
  assert.equal(reply.daily.alreadyClaimed,true);
 }
 assert.equal(await countReceipts(),receiptCount+1);
 assert.deepEqual(await snapshot(),full);
 proofs.forEach(proof=>active.delete(proof));
 console.log("Two independent equipment sessions converged; 32 concurrent HTTP reward replays completed in "+elapsed+" ms, one receipt and zero added rewards");
}finally{await sql.end({timeout:5});}
