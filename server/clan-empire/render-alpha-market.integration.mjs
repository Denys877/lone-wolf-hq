// The outer market on the real gateway and a disposable local database: nothing
// is sold twice, lost or created. Never accepts connection URLs.
import assert from "node:assert/strict";
import {createHash,randomBytes,randomUUID} from "node:crypto";
import {once} from "node:events";
import postgres from "postgres";
import {provisionRenderAlpha} from "./render-alpha-provision.mjs";
import {MIGRATIONS,applyAlphaUpgrade,loadMigration} from "./render-alpha-upgrade.mjs";
import {createRenderAlphaDriver} from "./closed-alpha-driver.mjs";
import {createClosedAlpha} from "./closed-alpha.mjs";
import {createRenderAlphaServer} from "./render-alpha.mjs";
import * as probes from "./render-alpha-runtime.mjs";
import {newLair,cleanLair} from "./lair/rules.mjs";
import {newHome} from "./lair/map.mjs";
import {emptyArmy} from "./lair/army.mjs";
import {pickHome} from "../../release/clan-empire-preview/map-world.mjs";
import {homeClash} from "../../release/clan-empire-preview/map-rules.mjs";
import {isMarketPage,netOf} from "../../release/clan-empire-preview/market-world.mjs";
import {validateLair} from "../../release/clan-empire-preview/lair-view.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(process.env.GITHUB_ACTIONS!=="true"||!Number.isInteger(port)||port<1||port>65535)throw Error("disposable_ci_only");
const connect=(username,password,max=4)=>postgres({host:"127.0.0.1",port,database:"empire_alpha_test",username,password,ssl:false,max,prepare:false,onnotice(){}});
const origin="https://fixture.onrender.com",hash=s=>createHash("sha256").update(s).digest("hex"),N=9,HOUR=3600000;
const owner=connect("empire_alpha_owner","local-owner-only"),password=randomBytes(32).toString("hex");let runtime,server;
try{
 await provisionRenderAlpha({sql:owner,runtimePassword:password,confirmed:true});
 for(const m of MIGRATIONS.slice(0,-6))if((await owner.unsafe(`select ${m.installed} as ok`))[0].ok!==true){const text=await loadMigration(m);await owner.begin(async tx=>{await tx.unsafe(text).simple();await m.move?.(tx);});}
 runtime=connect("render_alpha_login",password);
 const driver=createRenderAlphaDriver({sql:runtime,loginRole:"render_alpha_login",database:"empire_alpha_test"}),p=n=>probes["create"+n+"Probe"](runtime),known=s=>Number(s)>=82000&&Number(s)<82000+N;
 const handle=createClosedAlpha({enabled:true,botToken:"fixture",origin,...driver,rateSecret:"x".repeat(64),rateLimit:async()=>true,extended:true,random:()=>.9,allowSubject:known,salesAvailable:async()=>true,battlesAvailable:p("Battle"),bossesAvailable:p("Boss"),wildsAvailable:p("Wild"),lairsAvailable:p("Lair"),mapAvailable:p("Map"),strikesAvailable:p("Strike"),worldBossAvailable:p("WorldBoss"),clansAvailable:p("Clan"),clanWorkAvailable:p("ClanWork"),clanPerksAvailable:p("ClanPerk"),guardsAvailable:p("Guard"),fortsAvailable:p("Fort"),questsAvailable:p("Quest"),marketAvailable:p("Market")});
 server=createRenderAlphaServer({enabled:true,origin,handle,deriveRateKey:()=>"fixture"});server.listen(0,"127.0.0.1");await once(server,"listening");
 const now=Date.now(),homes=[],tokens=[],ids=[];while(homes.length<N)homes.push(pickHome(homes,()=>.3,c=>homeClash(c)?1:0));
 for(let i=0;i<N;i++){
  const [{id}]=await owner.unsafe("select clan_empire.register_verified_identity('telegram',$1,$2,'black') as id",[String(82000+i),"Wolf "+i]);ids.push(id);tokens.push(randomBytes(32).toString("base64url"));
  const s={...newLair(now),wood:1000,levels:{den:5,sawmill:1,store:5},army:emptyArmy(),map:newHome(homes[i])};
  await owner.unsafe("update clan_empire.characters set lair_state=$2::text::jsonb where account_id=$1",[id,JSON.stringify(s)]);
  await owner.unsafe("insert into clan_empire.wallets(account_id,gold,crystals) values($1,20000,5) on conflict(account_id) do update set gold=20000,crystals=5",[id]);
  await owner.unsafe("insert into clan_empire.material_stock(account_id,material_id,quantity) values($1,'ore',100),($1,'hide',100)",[id]);
  await owner.unsafe("insert into clan_empire.telegram_sessions(token_hash,proof_hash,subject,issued_at,expires_at) select $1,$2,$3,t,t+interval '8 hours' from (select clock_timestamp() as t) n",[hash(tokens[i]),hash("p"+i),String(82000+i)]);
 }
 const call=async(i,path,body={})=>{const r=await fetch("http://127.0.0.1:"+server.address().port+"/v1/"+path,{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({...body,proof:tokens[i]})}),d=await r.json();return r.ok?Object.values(d)[0]:{error:d.error};};
 const act=(i,command,requestId=randomUUID())=>call(i,"lair/act",{command,requestId}),lair=async i=>cleanLair((await owner.unsafe("select lair_state as s from clan_empire.characters where account_id=$1",[ids[i]]))[0].s);
 const view=async i=>validateLair((await call(i,"snapshot/read-v2")).lair),page=async i=>{const p=await call(i,"market/read");assert.ok(isMarketPage(p),JSON.stringify(p).slice(0,300));return p;};
 const gold=async i=>Number((await owner.unsafe("select gold from clan_empire.wallets where account_id=$1",[ids[i]]))[0].gold),stock=async(i,k="ore")=>Number((await owner.unsafe("select quantity from clan_empire.material_stock where account_id=$1 and material_id=$2",[ids[i],k]))[0].quantity);
 const level=(i,n)=>owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(lair_state,'{levels,market}',$2::text::jsonb) where account_id=$1",[ids[i],String(n)]);
 // Before the migration: no market is shown, built or read, the lair works as it did.
 assert.equal((await view(0)).market,undefined);assert.equal((await call(0,"market/read")).error,"lair_unavailable");assert.equal((await act(0,"market-sell:ore.10:500")).error,"lair_unavailable");assert.equal((await act(0,"build:market:1")).error,"lair_unavailable");
 assert.deepEqual(await applyAlphaUpgrade(owner),["market","forge","sets","npc","remedies","curve"]);assert.deepEqual(await applyAlphaUpgrade(owner),[]);assert.equal(await probes.auditRenderRuntime(runtime,{requireTls:false}),true);
 // It is built like any other building.
 assert.equal((await view(0)).market.level,0);assert.equal((await act(0,"market-sell:ore.10:500")).error,"lair_unavailable","no trade without a market");
 const built=await act(0,"build:market:1");assert.ok(!built.error,JSON.stringify(built));assert.equal((await stock(0,"hide")),90);assert.equal((await view(0)).build.id,"market");
 await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(jsonb_set(lair_state,'{build,start}','1'),'{build,end}','2') where account_id=$1",[ids[0]]);assert.equal((await view(0)).market.level,1);
 for(let i=1;i<N-1;i++)await level(i,5);
 console.log("PASS hidden before the migration, built with the usual queue and price.");
 // One order from two devices takes the goods once.
 const base=await gold(0),id=randomUUID(),both=await Promise.all([act(0,"market-sell:ore.10:500",id),act(0,"market-sell:ore.10:500",id)]);assert.deepEqual(both[0],both[1]);assert.equal(both[0].trade,"sell",JSON.stringify(both));
 assert.equal(await stock(0),90);assert.equal((await page(0)).mine.length,1);assert.deepEqual((await page(0)).lots,[]);
 assert.equal((await act(0,"market-sell:ore.10:500")).error,"trade_limit","one lot at level one");assert.equal((await act(0,"market-sell:ore.11:600")).error,"lair_unavailable","the cart is small");
 for(const c of ["market-sell:ore.10:751","market-sell:ore.10:249","market-sell:essence.1:10","market-sell:ore.0:1","market-buy:1","market-take:1:5"])assert.equal((await act(0,c)).error,"invalid_request",c);
 const [lot]=(await page(1)).lots;assert.deepEqual([lot.name,lot.item,lot.n,lot.price,lot.home],["Wolf 0","ore",10,500,homes[0]]);assert.ok(!JSON.stringify(await page(1)).includes(ids[0]),"no account in the answer");
 assert.equal((await act(0,"market-buy:"+lot.id+":500")).error,"lot_gone","own lot");assert.equal((await act(1,"market-buy:"+lot.id+":400")).error,"lot_gone","another price");assert.equal((await act(8,"market-buy:"+lot.id+":500")).error,"lair_unavailable","no market, no purchase");
 assert.equal((await act(1,"market-take:"+lot.id)).error,"lot_gone");
 // Seven wolves want one lot at the same moment, the seller wants it back.
 const purses=await Promise.all([1,2,3,4,5,6,7].map(gold)),rush=await Promise.all([1,2,3,4,5,6,7].map(i=>act(i,"market-buy:"+lot.id+":500")));
 assert.equal(rush.filter(r=>r.trade==="buy").length,1,JSON.stringify(rush));assert.ok(rush.every(r=>r.trade||r.error==="lot_gone"));
 const w=1+rush.findIndex(r=>r.trade),after=await Promise.all([1,2,3,4,5,6,7].map(gold));assert.deepEqual(after,purses.map((g,k)=>k===w-1?g-500:g),"only the buyer has paid");
 assert.deepEqual((await page(w)).coming,[]);assert.equal(await stock(w),110,"ore credited on purchase");assert.equal((await view(w)).market.due,0);
 // The seller is told and is paid once, less the share of the market.
 assert.equal((await view(0)).market.due,1);const paid=await Promise.all([act(0,"market-take:"+lot.id),act(0,"market-take:"+lot.id)]);assert.equal(paid.filter(r=>r.trade==="gold").length,1,JSON.stringify(paid));assert.equal(await gold(0),base+netOf(500));assert.equal((await view(0)).market.due,0);
 const came=await Promise.all([act(w,"market-take:"+lot.id),act(w,"market-take:"+lot.id)]);assert.ok(came.every(r=>r.error==="lot_gone"));assert.equal(await stock(w),110);assert.equal((await view(w)).market.due,0);
 console.log("PASS seven buyers at once, one deal, one payment, one delivery; the seller gets "+netOf(500)+" of 500.");
 // Taking back and buying at the same moment: one of the two, never both.
 for(let round=0;round<4;round++){
  const had=[await stock(1,"hide"),await stock(2,"hide")];assert.equal((await act(1,"market-sell:hide.10:300")).trade,"sell");const l=(await page(2)).lots.find(x=>x.item==="hide");
  const [back,sale]=await Promise.all([act(1,"market-take:"+l.id),act(2,"market-buy:"+l.id+":300")]);
  assert.ok(back.trade==="goods"&&sale.error==="lot_gone"||sale.trade==="buy"&&(back.trade==="gold"||back.error==="lot_gone"),JSON.stringify([back,sale]));
  assert.equal(await stock(1,"hide"),back.trade==="goods"?had[0]:had[0]-10);assert.equal(await stock(2,"hide"),had[1]+(sale.trade==="buy"?10:0));
 }
 // Wood comes from the storehouse; an unsold lot disappears from the counter and waits for its owner.
 const wood=(await lair(3)).wood;assert.equal((await act(3,"market-sell:wood.15:8")).error,"lair_unavailable");assert.equal((await act(3,"market-sell:wood.200:100")).trade,"sell");assert.ok((await lair(3)).wood<=wood-200+2);
 const late=(await page(3)).mine[0];await owner.unsafe("update clan_empire.market_lots set created=1,until=2 where id=$1",[late.id]);
 assert.ok(!(await page(4)).lots.some(l=>l.id===late.id));assert.equal((await act(4,"market-buy:"+late.id+":100")).error,"lot_gone");assert.equal((await view(3)).market.due,1);assert.equal((await act(3,"market-take:"+late.id)).n,200);assert.ok((await lair(3)).wood>=wood);
 // The daily limits, also in a rush; poor wolves and empty bags change nothing.
 for(let i=5;i<8;i++)for(let k=0;k<2;k++)assert.equal((await act(i,"market-sell:ore.1:50")).trade,"sell");
 const daily=w===4?3:4;
 const open=(await page(daily)).lots;assert.equal(open.length,6);const bought=[];for(const l of open)bought.push(await act(daily,"market-buy:"+l.id+":50"));assert.deepEqual(bought.map(r=>r.error??r.trade),["buy","buy","buy","buy","buy","trade_limit"]);
 const many=await Promise.all(Array.from({length:12},()=>act(daily,"market-sell:ore.1:50")));assert.equal(many.filter(r=>r.trade).length,6);assert.ok(many.every(r=>r.trade||r.error==="trade_limit"));
 for(const l of (await page(daily)).mine)assert.equal((await act(daily,"market-take:"+l.id)).trade,"goods");const more=[];for(let k=0;k<6;k++)more.push(await act(daily,"market-sell:ore.1:50"));assert.equal(more.filter(r=>r.trade).length,4,"ten a day");
 const rest=(await page(1)).lots[0];await owner.unsafe("update clan_empire.wallets set gold=10 where account_id=$1",[ids[6]]);assert.equal((await act(6,"market-buy:"+(await page(6)).lots[0].id+":50")).error,"insufficient_gold");assert.ok((await page(1)).lots.some(l=>l.id===rest.id),"a refused purchase leaves the lot");
 await owner.unsafe("update clan_empire.material_stock set quantity=0 where account_id=$1 and material_id='hide'",[ids[7]]);assert.equal((await act(7,"market-sell:hide.10:300")).error,"insufficient_materials");
 // Wood is credited to the storehouse in the purchase transaction, including duplicate requests.
 const woodBefore=(await lair(7)).wood,goldBefore=await gold(7);
 assert.equal((await act(0,"market-sell:wood.10:5")).trade,"sell");
 const woodLot=(await page(7)).lots.find(l=>l.item==="wood");assert.ok(woodLot);
 const buyId=randomUUID(),buyWood="market-buy:"+woodLot.id+":5";
 const sameBuy=await Promise.all([act(7,buyWood,buyId),act(7,buyWood,buyId)]);assert.deepEqual(sameBuy[0],sameBuy[1]);assert.equal(sameBuy[0].trade,"buy");assert.equal(sameBuy[0].n,10);
 const woodAfter=(await lair(7)).wood;assert.ok(woodAfter>=woodBefore+10&&woodAfter<=woodBefore+12,"ten wood credited once");assert.equal(await gold(7),goldBefore-5);assert.deepEqual((await page(7)).coming,[]);
 assert.equal((await act(7,"market-take:"+woodLot.id)).error,"lot_gone");assert.equal((await lair(7)).wood,woodAfter);assert.equal((await act(0,"market-take:"+woodLot.id)).trade,"gold");
 console.log("PASS instant wood purchase on two devices: one debit, one credit, no delivery to claim.");
 // Settled deals are forgotten, everything that still waits for somebody stays.
 await owner.unsafe("update clan_empire.market_lots set created=1,until=2,sold_at=case when buyer is null then null else 1 end");const waiting=(await owner.unsafe("select count(*)::int as n from clan_empire.market_lots where not goods_out or buyer is not null and not gold_out"))[0].n;
 for(let i=0;i<8;i++){const m=(await page(i)).mine.length;if(m<6)await act(i,"market-sell:ore.1:50");}
 assert.ok((await owner.unsafe("select count(*)::int as n from clan_empire.market_lots where created=1 and (not goods_out or buyer is not null and not gold_out)"))[0].n===waiting);assert.ok((await owner.unsafe("select count(*)::int as n from clan_empire.market_lots where created=1 and goods_out and (buyer is null or gold_out) and seller<>all($1::uuid[])",[[ids[daily]]]))[0].n===0);
 console.log("PASS withdrawals against purchases, unsold lots, daily limits in a rush, refusals change nothing, only settled deals are forgotten.");
 // Direct access stays closed.
 const as=(account,q,args)=>runtime.begin(async tx=>{await tx.unsafe("set local role render_alpha_hunt");await tx.unsafe("select set_config('clan_empire.alpha_account',$1,true)",[account]);return tx.unsafe(q,args);});
 await assert.rejects(runtime.unsafe("select * from clan_empire.market_lots"),{code:"42501"});await assert.rejects(as(ids[1],"select * from clan_empire.market_lots",[]),{code:"42501"});
 await assert.rejects(as(ids[1],"select clan_empire.market_act_v1($1::uuid,'take','{\"lot\":1}'::jsonb)",[ids[2]]),{code:"42501"});await assert.rejects(runtime.unsafe("select clan_empire.market_act_v1($1::uuid,'take','{\"lot\":1}'::jsonb)",[ids[2]]),{code:"42501"});
 console.log("PASS tables and functions out of reach.");
}finally{server?.close();server?.closeAllConnections?.();await runtime?.end({timeout:5});await owner.end({timeout:5});}
