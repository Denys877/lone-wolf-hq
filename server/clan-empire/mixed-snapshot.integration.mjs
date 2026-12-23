// Disposable CI only. Five distinct signed Telegram sessions and device journals,
// plus a different player. Real HTTP handler, shared limiter, snapshot SQL role.
// Mixed mutation adapters other than shop run as the disposable DB owner,
// not as a claim of approved hosted mutation grants.
import assert from "node:assert/strict";
import {createHmac,randomInt,randomUUID} from "node:crypto";
import {performance} from "node:perf_hooks";
import {setTimeout as delay} from "node:timers/promises";
import postgres from "postgres";
import {createCharacterApi} from "./character-api.mjs";
import {createCharacterService} from "./character-service.mjs";
import {createCharacterStore} from "./character-store.mjs";
import {createTelegramSessionService,createTelegramSessionStore} from "./telegram-session.mjs";
import {createSnapshotService} from "./snapshot-service.mjs";
import {createRateLimiter} from "./runtime.mjs";
import {createInventoryService} from "./inventory-service.mjs";
import {createInventoryStore} from "./inventory-store.mjs";
import {createHuntService} from "./hunt-service.mjs";
import {createHuntStore} from "./hunt-store.mjs";
import {createSessionShop} from "./shop-purchase-adapter.mjs";
import {createCraftingService} from "./crafting-service.mjs";
import {createCraftingStore} from "./crafting-store.mjs";
import {createDailyLoginService,createDailyLoginStore} from "./daily-login-store.mjs";
import {createGameEntry} from "../../release/clan-empire-preview/game-entry.mjs";
import {createV04Session} from "../../release/clan-empire-preview/v04-session.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:10,prepare:false});
const origin="https://alpha.example.com",botToken=randomUUID(),subject=randomInt(10000000000,90000000000);
function initData(player){
 const fields={auth_date:String(Math.floor(Date.now()/1000)),query_id:randomUUID(),user:JSON.stringify({id:player,first_name:"CI"})};
 const check=Object.keys(fields).sort().map(k=>k+"="+fields[k]).join("\n");
 const secret=createHmac("sha256","WebAppData").update(botToken).digest();
 return new URLSearchParams({...fields,hash:createHmac("sha256",secret).update(check).digest("hex")}).toString();
}
const roleQuery=(role,statement,params)=>sql.begin(async tx=>{
 await tx.unsafe("set local role "+role);await tx.unsafe("set local statement_timeout='5s'");
 return {rows:Array.from(await tx.unsafe(statement,params))};
});
const runtimeQuery=(s,p)=>roleQuery("clan_empire_runtime",s,p);
const sessions=createTelegramSessionService({botToken,store:createTelegramSessionStore(runtimeQuery),allowSubject:s=>s===String(subject)||s===String(subject+1)});
const verifySession=sessions.verify;
const unavailable=()=>{throw Error("invalid_credentials");};
const characterService=createCharacterService({store:createCharacterStore(runtimeQuery),verifyTelegram:unavailable,verifyWeb:unavailable,verifyTelegramSession:verifySession});
const driver={transaction:fn=>sql.begin(async tx=>{await tx.unsafe("set local statement_timeout='5s'");return fn(async(s,p)=>Array.from(await tx.unsafe(s,p)));})};
const handle=createCharacterApi({
 service:characterService,sessionService:sessions,allowedOrigins:[origin],
 rateLimit:createRateLimiter(runtimeQuery,randomUUID()),
 snapshotService:createSnapshotService({verifySession,query:(s,p)=>roleQuery("clan_empire_snapshot_runtime",s,p)}),
 inventoryService:createInventoryService({verifySession,store:createInventoryStore(driver,()=>assert.fail("missing stored rules"),{includeStats:true,enableForge:true})}),
 huntService:createHuntService({verifySession,store:createHuntStore(driver,{random:()=>0,enableForge:true}),enableLoot:true,enableRewards:true,enableEquipment:true,enableMaterials:true}),
 shopService:createSessionShop({sessions,query:(s,p)=>roleQuery("clan_empire_shop_runtime",s,p)}),
 craftingService:createCraftingService({verifySession,store:createCraftingStore(driver),newItemId:randomUUID}),
 dailyLoginService:createDailyLoginService({verifySession,store:createDailyLoginStore(driver)})
});
const barrier=Promise.withResolvers(),mutations=new Set(["shop/purchase","hunt/resolve","craft/create","inventory/change","daily/claim"]);
let arrivals=0,armed=false;
const timings=[],routes=[];
function invariant(s){
 assert.ok(s.inventory.items.length>=20&&s.inventory.items.length<=21);
 assert.equal(s.inventory.items.filter(i=>i.equipped).length,1);
 assert.ok([100,110,120,0,10,20].includes(s.wallet.gold));
 if(s.wallet.gold<100)assert.equal(s.inventory.items.length,21,"debit and item must be visible together");
 assert.ok([10000,10020].includes(s.character.totalXp));
 assert.equal(s.character.energy,s.character.totalXp===10000?10:0);
}
async function launch(player,index,{dropDaily=false}={}){
 const init=initData(player),memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
 let latest,firstMutation=true;
 const sent=[];
 const entry=createGameEntry({apiOrigin:origin,getTelegramProof:()=>init,enableV04:true,enableAtomicSnapshot:true,onState(){},
  async fetchImpl(url,options){
   const route=url.split("/v1/")[1],payload=JSON.parse(options.body);
   if(armed&&firstMutation&&mutations.has(route)){
    firstMutation=false;arrivals++;if(arrivals===5)barrier.resolve();
    await Promise.race([barrier.promise,delay(5000,undefined,{ref:false}).then(()=>{throw Error("mutation barrier timeout");})]);
   }
   const start=performance.now();
   const response=await handle(new Request(url,{...options,headers:{...options.headers,origin}}),{rateKey:"mixed-"+index+"-"+subject});
   timings.push(performance.now()-start);routes.push(route);
   if(mutations.has(route))sent.push({route,requestId:payload.requestId,status:response.status,proof:payload.proof});
   if(route==="daily/claim"&&dropDaily){dropDaily=false;assert.equal(response.status,200);throw Error("simulated lost committed reply");}
   if(route==="snapshot/read"&&response.status===200&&player===subject)invariant((await response.clone().json()).snapshot);
   return response;
  }});
 await entry.enter();assert.equal(entry.getState().phase,"ready");
 const session=createV04Session({entry,storage,onSnapshot:s=>latest=s,onState(){}});
 await session.refresh();assert.ok(latest,session.getState().error);
 return {entry,session,latest:()=>latest,memory,sent};
}
function stable(s){
 const {serverTime,nextEnergyInMs,...character}=s.character;
 return {...s,character};
}
try{
 const [{id}]=await sql`select clan_empire.register_verified_identity('telegram',${String(subject)},'CI mixed','black') as id`;
 await sql`select clan_empire.register_verified_identity('telegram',${String(subject+1)},'CI isolated','silver')`;
 await sql`update clan_empire.characters set total_xp=10000,energy=10,health=100,energy_at=clock_timestamp(),health_at=clock_timestamp() where account_id=${id}`;
 await sql`select clan_empire.apply_wallet_event(${id},'ci:mixed:fund',100,0)`;
 await sql`insert into clan_empire.material_stock(account_id,material_id,quantity) values(${id},'bone',4),(${id},'hide',1)`;
 await sql`insert into clan_empire.inventory_items(account_id,template_id,slot,equipped) values(${id},'weapon_common','weapon',true)`;
 const [{id:target}]=await sql`insert into clan_empire.inventory_items(account_id,template_id,slot,upgrade_rank) values(${id},'weapon_common','weapon',2) returning id`;
 await sql`insert into clan_empire.inventory_items(account_id,template_id,slot) select ${id},'weapon_common','weapon' from generate_series(1,18)`;
 // Respect existing global minute quota; never reset counters.
 const [window]=await sql`with t as (select extract(epoch from clock_timestamp()) as ts) select
 (60000-mod(ts*1000,60000))::int as remaining,coalesce((select hits from clan_empire.rate_windows where bucket='global' and minute=floor(ts/60)),0) as hits from t`;
 if(window.hits>220)await delay(window.remaining+150);
 const devices=[];
 for(let i=0;i<5;i++)devices.push(await launch(subject,i,{dropDaily:i===4}));
 const observer=await launch(subject+1,5),foreignBefore=stable(observer.latest());
 for(const device of devices)assert.deepEqual(stable(device.latest()),stable(devices[0].latest()));
 const start=performance.now();armed=true;
 await Promise.all([
  devices[0].session.execute("purchase","weapon_common"),
  devices[1].session.execute("hunt","forest_beast"),
  devices[2].session.execute("craft","weapon_common"),
  devices[3].session.changeEquipment(target,"equip"),
  devices[4].session.execute("daily")
 ]);
 assert.equal(arrivals,5);
 const elapsed=Math.round(performance.now()-start);
 const [bought,battle,crafted]=devices.slice(0,3).map(d=>d.session.getState().result);
 assert.equal(battle.victory,true);
 const awarded=[bought?.itemId,battle.lootItemId,crafted?.item.id].filter(Boolean);
 assert.equal(awarded.length,1,"only one remaining bag slot");
 if(!bought)assert.equal(devices[0].session.getState().error,"purchase_rejected");
 if(!crafted)assert.equal(devices[2].session.getState().error,"bag_full");
 const lost=devices[4],pending=lost.session.getState().pending;
 assert.equal(lost.sent[0].status,200);assert.equal(pending.requestId,lost.sent[0].requestId);
 assert.ok(!JSON.stringify([...lost.memory]).includes(lost.sent[0].proof));
 await lost.session.retry();assert.equal(lost.sent.length,1);
 await lost.session.refresh();await lost.session.retry();
 assert.equal(lost.sent[1].requestId,lost.sent[0].requestId);
 assert.equal(lost.session.getState().result.alreadyClaimed,false);
 assert.equal(lost.session.getState().pending,null);
 await Promise.all([...devices,observer].map(d=>d.session.refresh()));
 const final=devices[0].latest();
 for(const device of devices){
  assert.deepEqual(stable(device.latest()),stable(final));assert.equal(device.memory.size,0);
  assert.equal(device.session.getState().pending,null);
 }
 assert.deepEqual(stable(observer.latest()),foreignBefore);
 assert.equal(final.inventory.items.length,21);
 assert.ok(final.inventory.items.some(i=>i.id===awarded[0]));
 assert.equal(final.inventory.items.find(i=>i.equipped).id,target);
 assert.equal(final.inventory.items.find(i=>i.id===target).upgrade,2);
 assert.equal(final.character.totalXp,10020);assert.equal(final.character.energy,0);
 assert.equal(final.wallet.gold,bought?20:120);
 const stock=Object.fromEntries((await sql`select material_id,quantity from clan_empire.material_stock where account_id=${id}`).map(r=>[r.material_id,Number(r.quantity)]));
 assert.deepEqual(stock,crafted?{bone:1,hide:1}:{bone:5,hide:2});
 const ledger=async()=>(await sql`select (select count(*)::int from clan_empire.daily_login_receipts where account_id=${id}) as daily,
  (select count(*)::int from clan_empire.daily_login_claims where account_id=${id}) as claims,
  (select count(*)::int from clan_empire.wallet_events where account_id=${id}) as wallet_events,
  (select count(*)::int from clan_empire.hunt_receipts where account_id=${id}) as hunts,
  (select count(*)::int from clan_empire.craft_receipts where account_id=${id}) as crafts,
  (select count(*)::int from clan_empire.shop_receipts where account_id=${id}) as shops`)[0];
 assert.deepEqual(await ledger(),{daily:1,claims:1,wallet_events:bought?4:3,hunts:1,crafts:crafted?1:0,shops:bought?1:0});
 // New UUID repeated concurrently across distinct signed devices: one receipt,
 // no second UTC-day payout. Another player remains entirely unchanged.
 const repeated=randomUUID();
 const replies=await Promise.all(devices.map(d=>d.entry.v04.daily(repeated)));
 for(const reply of replies){assert.deepEqual(reply,replies[0]);assert.equal(reply.alreadyClaimed,true);}
 assert.deepEqual(await ledger(),{daily:2,claims:1,wallet_events:bought?4:3,hunts:1,crafts:crafted?1:0,shops:bought?1:0});
 devices[0].session.close();await devices[0].entry.logout();
 await devices[1].session.refresh();assert.deepEqual(stable(devices[1].latest()),stable(final));
 assert.equal(devices[1].entry.hasSession(),true);
 for(const d of [...devices.slice(1),observer]){d.session.close();await d.entry.logout();}
 assert.equal(routes.filter(r=>["wallet/read","inventory/list"].includes(r)).length,0,"no split-read fallback");
 const sorted=timings.sort((a,b)=>a-b),pct=p=>Math.round(sorted[Math.ceil(sorted.length*p)-1]);
 console.log("Mixed atomic clients: 5 signed devices + isolated account, simultaneous 5 mutations in "+elapsed+" ms, "+timings.length+" HTTP requests, p50 "+pct(.5)+" ms, p95 "+pct(.95)+" ms, one bag slot/one daily claim, no mixed snapshots or duplicate effects");
}finally{await sql.end({timeout:5});}
