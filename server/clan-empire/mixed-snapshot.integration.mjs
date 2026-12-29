// Disposable CI only. Five distinct signed Telegram sessions and device journals,
// plus a different player. Real HTTP handler, shared limiter, snapshot SQL role.
// Disposable role per action. Owner connection only for fixture setup and assertions.
import assert from "node:assert/strict";
import {createHmac,randomInt,randomUUID,randomBytes} from "node:crypto";
import {performance} from "node:perf_hooks";
import {setTimeout as delay} from "node:timers/promises";
import postgres from "postgres";
import {createClosedAlpha} from "./closed-alpha.mjs";
import {createClosedAlphaDriver} from "./closed-alpha-driver.mjs";
import {createGameEntry} from "../../release/clan-empire-preview/game-entry.mjs";
import {createV04Session} from "../../release/clan-empire-preview/v04-session.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(process.env.GITHUB_ACTIONS!=="true"||!Number.isInteger(port)||port<1||port>65535)throw Error("invalid_ci_port");
const sql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"postgres",password:"local-test-only",ssl:false,max:10,prepare:false});
// Disposable only; the owner creates fixture rows and a random CI login password.
const password=randomBytes(32).toString("hex");
let gameSql;
const origin="https://alpha.example.com",botToken=randomUUID(),subject=randomInt(10000000000,90000000000);
function initData(player){
 const fields={auth_date:String(Math.floor(Date.now()/1000)),query_id:randomUUID(),user:JSON.stringify({id:player,first_name:"CI"})};
 const check=Object.keys(fields).sort().map(k=>k+"="+fields[k]).join("\n");
 const secret=createHmac("sha256","WebAppData").update(botToken).digest();
 return new URLSearchParams({...fields,hash:createHmac("sha256",secret).update(check).digest("hex")}).toString();
}
let handle,driver;
const barrier=Promise.withResolvers(),mutations=new Set(["shop/purchase","hunt/resolve","craft/create","inventory/change","daily/claim"]);
let arrivals=0,armed=false;
const timings=[],routes=[];
function invariant(s){
 assert.ok(s.inventory.items.length>=20&&s.inventory.items.length<=21);
 assert.equal(s.inventory.items.filter(i=>i.equipped).length,1);
 assert.ok([100,110,115,125,0,10,15,25].includes(s.wallet.gold));
 if(s.wallet.gold<100)assert.equal(s.inventory.items.length,21,"debit and item must be visible together");
 assert.ok([10000,10030].includes(s.character.totalXp));
 assert.equal(s.character.energy,s.character.totalXp===10000?10:0);
}
async function launch(player,index,{dropDaily=false}={}){
 const init=initData(player),memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
 let latest,firstMutation=true;
 const sent=[];
 const entry=createGameEntry({apiOrigin:origin,getTelegramProof:()=>init,enableV04:true,enableTraining:true,enableAtomicSnapshotV2:true,onState(){},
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
   if(route==="snapshot/read-v2"&&response.status===200&&player===subject)invariant((await response.clone().json()).snapshot);
   return response;
  }});
 await entry.enter();assert.equal(entry.getState().phase,"ready");
 const session=createV04Session({entry,storage,reconnectMs:[],onSnapshot:s=>latest=s,onState(){}});
 await session.refresh();assert.ok(latest,session.getState().error);
 return {entry,session,latest:()=>latest,memory,sent};
}
function stable(s){
 const {serverTime,nextEnergyInMs,fullEnergyInMs,...character}=s.character;
 return {...s,character};
}
try{
 const [{db}]=await sql`select current_database() as db`;
 assert.equal(db,"empire_ci");
 await sql.unsafe("alter role ci_alpha_login password '"+password+"'");
 gameSql=postgres({host:"127.0.0.1",port,database:"empire_ci",username:"ci_alpha_login",password,ssl:false,max:10,prepare:false});
 driver=createClosedAlphaDriver({sql:gameSql,loginRole:"ci_alpha_login",database:"empire_ci"});
 handle=createClosedAlpha({enabled:true,botToken,origin,...driver,extended:true,random:()=>0,rateSecret:randomUUID(),allowSubject:s=>s===String(subject)||s===String(subject+1)});
 await assert.rejects(gameSql`select * from clan_empire.characters`,{code:"42501"});
 await assert.rejects(gameSql.begin(tx=>tx.unsafe("set local role postgres")),{code:"42501"});
 const [{id}]=await sql`select clan_empire.register_verified_identity('telegram',${String(subject)},'CI mixed','black') as id`;
 const [{otherId}]=await sql`select clan_empire.register_verified_identity('telegram',${String(subject+1)},'CI isolated','silver') as "otherId"`;
 await sql`update clan_empire.characters set total_xp=10000,energy=10,health=100+10*(floor((1+sqrt(1+10000/12.5))/2)::int-1),energy_at=clock_timestamp(),health_at=clock_timestamp() where account_id=${id}`;
 await sql`select clan_empire.apply_wallet_event(${id},'ci:mixed:fund',100,0)`;
 await sql`insert into clan_empire.material_stock(account_id,material_id,quantity) values(${id},'bone',4),(${id},'hide',1)`;
 await sql`insert into clan_empire.inventory_items(account_id,template_id,slot,equipped) values(${id},'weapon_common','weapon',true)`;
 const [{id:target}]=await sql`insert into clan_empire.inventory_items(account_id,template_id,slot,upgrade_rank) values(${id},'weapon_common','weapon',2) returning id`;
 await sql`insert into clan_empire.inventory_items(account_id,template_id,slot) select ${id},'weapon_common','weapon' from generate_series(1,18)`;
 // Test RLS itself, via the non-owner login with an explicitly chosen role.
 for(const role of ["ci_alpha_hunt","ci_alpha_inventory","ci_alpha_craft","ci_alpha_daily","ci_alpha_training"]){
  await gameSql.begin(async tx=>{
   await tx.unsafe("set local role "+role);
   assert.equal((await tx`select account_id from clan_empire.characters`).length,0,"empty scope must deny");
   await tx`select set_config('clan_empire.alpha_account',${id},true),set_config('clan_empire.alpha_subject',${String(subject)},true)`;
   assert.deepEqual((await tx`select account_id from clan_empire.characters`).map(r=>r.account_id),[id]);
   assert.equal((await tx`select subject from clan_empire.identities where account_id=${otherId}`).length,0);
   assert.equal((await tx`update clan_empire.characters set energy=energy where account_id=${otherId} returning account_id`).length,0);
  });
 }
 await assert.rejects(gameSql.begin(async tx=>{
  await tx.unsafe("set local role ci_alpha_hunt");
  await tx`select set_config('clan_empire.alpha_account',${id},true)`;
  await tx`insert into clan_empire.material_stock(account_id,material_id,quantity) values(${otherId},'bone',1)`;
 }),{code:"42501"});
 await assert.rejects(driver.roleQuery("clan_empire_runtime","select * from clan_empire.characters",[]),/unexpected_sql/);
 // Respect existing global minute quota; never reset counters.
 const [window]=await sql`with t as (select extract(epoch from clock_timestamp()) as ts) select
 (60000-mod(ts*1000,60000))::int as remaining,coalesce((select hits from clan_empire.rate_windows where bucket='global' and minute=floor(ts/60)),0) as hits from t`;
 if(window.hits>220)await delay(window.remaining+150);
 const devices=[];
 for(let i=0;i<5;i++)devices.push(await launch(subject,i,{dropDaily:i===4}));
 const observer=await launch(subject+1,5),foreignBefore=stable(observer.latest());
 for(const device of devices)assert.deepEqual(stable(device.latest()),stable(devices[0].latest()));
 // Fight up to the last blow: that one settles the hunt inside the race below.
 const fight=randomUUID();let round=await devices[1].entry.hunt.resolve("forest_beast:0:1",fight),turn=2;
 for(;round.ongoing&&round.rounds.at(-1).enemyHealth>round.rounds.at(-1).dealt;turn++)round=await devices[1].entry.hunt.resolve("forest_beast:0:"+turn+":"+fight,randomUUID());
 assert.equal(round.ongoing,true);
 const start=performance.now();armed=true;
 await Promise.all([
  devices[0].session.execute("purchase","weapon_common"),
  devices[1].session.execute("hunt","forest_beast:0:"+turn+":"+fight),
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
 assert.equal(final.character.totalXp,10030);assert.equal(final.character.energy,0);
 assert.equal(final.wallet.gold,bought?25:125);
 const stock=Object.fromEntries((await sql`select material_id,quantity from clan_empire.material_stock where account_id=${id}`).map(r=>[r.material_id,Number(r.quantity)]));
 assert.deepEqual(stock,crafted?{bone:1,hide:1}:{bone:5,hide:2});
 assert.equal(final.version,2);assert.equal(final.materials.bone,stock.bone);assert.equal(final.materials.hide,stock.hide);assert.equal(final.daily.lastClaim.gold,10);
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
 // One training UUID on two independent sessions of the observer account.
 const observerPeer=await launch(subject+1,6);
 const trainId=randomUUID();
 const trainBefore=observer.latest().character.totalXp;
 const trained=await Promise.all([observer.entry.training.train(trainId),observerPeer.entry.training.train(trainId)]);
 assert.deepEqual(trained[0],trained[1]);assert.equal(trained[0].xp,5);
 await Promise.all([observer.session.refresh(),observerPeer.session.refresh()]);
 assert.equal(observer.latest().character.totalXp,trainBefore+5);
 assert.deepEqual(stable(observer.latest()),stable(observerPeer.latest()));
 assert.equal((await sql`select count(*)::int as n from clan_empire.training_receipts where account_id=${otherId}`)[0].n,1);
 for(const d of [...devices.slice(1),observer,observerPeer]){d.session.close();await d.entry.logout();}
 assert.equal(routes.filter(r=>["wallet/read","inventory/list"].includes(r)).length,0,"no split-read fallback");
 const sorted=timings.sort((a,b)=>a-b),pct=p=>Math.round(sorted[Math.ceil(sorted.length*p)-1]);
 console.log("Mixed atomic clients: 5 signed devices + isolated account, simultaneous 5 mutations in "+elapsed+" ms, "+timings.length+" HTTP requests, p50 "+pct(.5)+" ms, p95 "+pct(.95)+" ms, one bag slot/one daily claim, no mixed snapshots or duplicate effects; non-owner login, scoped RLS and V2; two training sessions / one receipt");
}finally{try{if(gameSql)await gameSql.end({timeout:5});await sql.unsafe("alter role ci_alpha_login nologin password null");}finally{await sql.end({timeout:5});}}
