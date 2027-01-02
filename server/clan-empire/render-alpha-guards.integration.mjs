// Squads that guard a clanmate, on the real gateway and a disposable local
// database. Never accepts connection URLs or remote coordinates.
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
import {UNIT,emptyArmy,total} from "./lair/army.mjs";
import {COUNTER,at,pickHome} from "../../release/clan-empire-preview/map-world.mjs";
import {forecast} from "../../release/clan-empire-preview/wall-world.mjs";
import {homeClash} from "../../release/clan-empire-preview/map-rules.mjs";
import {validateLair} from "../../release/clan-empire-preview/lair-view.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(process.env.GITHUB_ACTIONS!=="true"||!Number.isInteger(port)||port<1||port>65535)throw Error("disposable_ci_only");
const connect=(username,password,max=4)=>postgres({host:"127.0.0.1",port,database:"empire_alpha_test",username,password,ssl:false,max,prepare:false,onnotice(){}});
const origin="https://fixture.onrender.com",hash=s=>createHash("sha256").update(s).digest("hex"),N=9,HOUR=3600000;
const owner=connect("empire_alpha_owner","local-owner-only"),password=randomBytes(32).toString("hex");let runtime,server;
try{
 await provisionRenderAlpha({sql:owner,runtimePassword:password,confirmed:true});
 for(const m of MIGRATIONS.slice(0,-9))if((await owner.unsafe(`select ${m.installed} as ok`))[0].ok!==true){const text=await loadMigration(m);await owner.begin(async tx=>{await tx.unsafe(text).simple();await m.move?.(tx);});}
 runtime=connect("render_alpha_login",password);
 const driver=createRenderAlphaDriver({sql:runtime,loginRole:"render_alpha_login",database:"empire_alpha_test"}),p=n=>probes["create"+n+"Probe"](runtime),known=s=>Number(s)>=81000&&Number(s)<81000+N;
 const handle=createClosedAlpha({enabled:true,botToken:"fixture",origin,...driver,rateSecret:"x".repeat(64),rateLimit:async()=>true,extended:true,random:()=>.9,allowSubject:known,salesAvailable:async()=>true,battlesAvailable:p("Battle"),bossesAvailable:p("Boss"),wildsAvailable:p("Wild"),lairsAvailable:p("Lair"),mapAvailable:p("Map"),strikesAvailable:p("Strike"),worldBossAvailable:p("WorldBoss"),clansAvailable:p("Clan"),clanWorkAvailable:p("ClanWork"),clanPerksAvailable:p("ClanPerk"),guardsAvailable:p("Guard"),fortsAvailable:p("Fort"),questsAvailable:p("Quest")});
 server=createRenderAlphaServer({enabled:true,origin,handle,deriveRateKey:()=>"fixture"});server.listen(0,"127.0.0.1");await once(server,"listening");
 const now=Date.now(),homes=[],tokens=[],ids=[];while(homes.length<N)homes.push(pickHome(homes,()=>.3,c=>homeClash(c)?1:0));
 for(let i=0;i<N;i++){
  const [{id}]=await owner.unsafe("select clan_empire.register_verified_identity('telegram',$1,$2,'black') as id",[String(81000+i),"Wolf "+i]);ids.push(id);tokens.push(randomBytes(32).toString("base64url"));
  const s={...newLair(now),wood:2000,levels:{den:5,sawmill:1,store:5,barracks:5},army:{...emptyArmy(),units:{scout:0,guard:i===1?20:40,fang:i?0:40}},map:newHome(homes[i])};
  await owner.unsafe("update clan_empire.characters set lair_state=$2::text::jsonb,energy=100,energy_at=clock_timestamp() where account_id=$1",[id,JSON.stringify(s)]);
  await owner.unsafe("insert into clan_empire.wallets(account_id,gold,crystals) values($1,1000,5) on conflict(account_id) do update set gold=1000,crystals=5",[id]);
  await owner.unsafe("insert into clan_empire.telegram_sessions(token_hash,proof_hash,subject,issued_at,expires_at) select $1,$2,$3,t,t+interval '8 hours' from (select clock_timestamp() as t) n",[hash(tokens[i]),hash("p"+i),String(81000+i)]);
 }
 // Wolf 0 raids alone; wolves 1 to 7 are one clan, 1 is the host; 8 leads another clan.
 const clans=(await owner.unsafe("insert into clan_empire.clans(name,name_key,crest) values('Стая','стая',1),('Чужие','чужие',2) returning id")).map(r=>r.id);
 for(let i=1;i<N;i++)await owner.unsafe("insert into clan_empire.clan_members(account_id,clan_id,role) values($1,$2,$3)",[ids[i],clans[i===8?1:0],[1,8].includes(i)?"leader":"member"]);
 const call=async(i,path,body={})=>{const r=await fetch("http://127.0.0.1:"+server.address().port+"/v1/"+path,{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({...body,proof:tokens[i]})}),d=await r.json();return r.ok?Object.values(d)[0]:{error:d.error};};
 const act=(i,command,requestId=randomUUID())=>call(i,"lair/act",{command,requestId}),lair=async i=>cleanLair((await owner.unsafe("select lair_state as s from clan_empire.characters where account_id=$1",[ids[i]]))[0].s);
 const set=(i,path,value)=>owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(lair_state,$2::text[],lair_state#>$2::text[]||$3::text::jsonb) where account_id=$1",[ids[i],path,JSON.stringify(value)]);
 const view=async i=>{const s=await call(i,"snapshot/read-v2");return validateLair(s.lair);},guard=(i,units="0.40.0",id)=>act(i,"guard:"+homes[1]+":"+units,id);
 const sum=async i=>{const {army:a}=await lair(i);return total(a.units)+a.hurt.reduce((n,h)=>n+total(h.units),0)+(a.guard?total(a.guard.units):0)+(a.strike?total(a.strike.units):0);};
 // Before the migration: raids work as they did, the new order is refused.
 assert.equal((await guard(2)).error,"lair_unavailable");assert.equal((await view(1)).map.guards,undefined);
 assert.deepEqual(await applyAlphaUpgrade(owner),["guards","burning","clan-hosts","market","forge","sets","npc","remedies","curve"]);assert.deepEqual(await applyAlphaUpgrade(owner),[]);
 assert.equal(await probes.auditRenderRuntime(runtime,{requireTls:false}),true);assert.deepEqual((await view(1)).map.guards,[]);
 // Two devices, one order; five clanmates at once, three places.
 const id=randomUUID(),both=await Promise.all([guard(2,"0.40.0",id),guard(2,"0.40.0",id)]);assert.deepEqual(both[0],both[1]);assert.ok(both[0].end>now);
 for(const i of [0,8])assert.equal((await guard(i)).error,"lair_unavailable");
 const rush=await Promise.all([3,4,5,6,7].map(i=>guard(i,"0.10.0")));assert.deepEqual(rush.map(r=>r.error??"ok").sort(),["clan_full","clan_full","clan_full","ok","ok"]);
 assert.equal((await view(1)).map.guards.length,3);assert.equal((await view(2)).army.guard.name,"Wolf 1");
 console.log("PASS one squad from two devices, three squads at most in a rush of five, strangers refused, old raids untouched before the migration.");
 // Everybody has long arrived; a raid comes, three different players may count it.
 const helpers=[2,...[3,4,5,6,7].filter((_,n)=>!rush[n].error)],t=Date.now();
 for(const i of helpers)await set(i,["army","guard"],{start:t-9*HOUR,there:t-8*HOUR});
 assert.equal((await act(0,"spy:"+homes[1])).spy.help,60);
 const sent=await act(0,"strike:"+homes[1]+":0.0.40");assert.ok(sent.end);
 await set(0,["army","strike"],{start:t-3*HOUR,there:t-2*HOUR,leave:t-2*HOUR+60000,end:t-HOUR});
 for(const i of helpers)assert.ok((await act(i,"guard-back")).end);
 for(const i of helpers)await set(i,["army","guard"],{gone:t-HOUR,end:t-1});
 const all=await Promise.all([act(0,"regroup"),act(1,"dust-day"),...helpers.map(i=>act(i,"guard-home"))]);
 assert.ok(all.every(r=>!r.error),JSON.stringify(all));assert.equal(all[0].won,false,"help has saved the lair");assert.deepEqual(all.slice(2).map(r=>r.wounded),[4,1,1]);
 const host=await lair(1);assert.equal(host.map.log.length,1);assert.equal(host.map.log[0].help,60);assert.deepEqual(host.map.helped,{});
 assert.deepEqual([all[0].wounded,all[0].dead],[8,8]);assert.deepEqual(await Promise.all([0,1,...helpers].map(sum)),[72,20,40,40,40]);for(const i of helpers)assert.equal((await act(i,"guard-home")).error,"lair_unavailable");
 console.log("PASS a raid counted once by five players at the same moment, half of the raider's wounded are dead, no other wolf lost or gained.");
 // Whoever leaves the clan stops protecting at once and still gets the squad back.
 const w=helpers[1];assert.ok((await guard(w,"0.10.0")).end);assert.equal((await view(1)).map.guards.length,1);
 await owner.unsafe("delete from clan_empire.clan_members where account_id=$1",[ids[w]]);assert.deepEqual((await view(1)).map.guards,[]);
 assert.equal((await act(w,"guard-back")).command,"guard-back");await set(w,["army","guard"],{end:Date.now()-1});assert.equal((await act(w,"guard-home")).wounded,0);assert.equal(await sum(w),40);
 // A won raid moves gold and wood from one player to the other, once, whoever counts it first.
 assert.equal(await probes.raidLootMissing(runtime),false);
 const gold=async i=>Number((await owner.unsafe("select gold from clan_empire.wallets where account_id=$1",[ids[i]]))[0].gold),had=[await gold(8),await gold(w)],wood=(await lair(w)).wood;
 assert.ok((await act(8,"strike:"+homes[w]+":0.40.0")).end);const t2=Date.now();
 await set(8,["army","strike"],{start:t2-3*HOUR,there:t2-2*HOUR,leave:t2-2*HOUR+60000,end:t2-HOUR,attack:9999});
 const back=randomUUID(),won=await Promise.all([act(8,"regroup",back),act(8,"regroup",back),act(w,"dust-day"),view(w),view(8)]);assert.ok(won.every(r=>!r.error),JSON.stringify(won.slice(0,3)));assert.deepEqual(won[0],won[1]);
 const {loot}=won[0];assert.ok(won[0].won&&loot.gold>0&&loot.wood>0);assert.deepEqual([await gold(8),await gold(w)],[had[0]+loot.gold,had[1]-loot.gold]);assert.ok(loot.gold<=had[1]*.3&&(await lair(w)).wood<wood+600);
 assert.equal((await act(8,"regroup")).error,"lair_unavailable");assert.equal((await act(w,"rest")).error!=="internal_error",true);assert.deepEqual([await gold(8),await gold(w)],[had[0]+loot.gold,had[1]-loot.gold]);
 // A robbed lair burns for an hour: a stranger sees it before anybody has counted the battle, the rain ends it for all.
 {
  const min=60000,t3=Date.now(),until=t3+50*min,{x,y}=at(homes[w]),area=[x-2,y-2,x+2,y+2].map(n=>Math.max(0,n)).join("."),seen=async i=>(await call(i,"map/read",{area})).players.find(p=>p.home===homes[w]);
  await set(w,["map"],{shield:0,fire:0});await set(8,["army","units"],{guard:40});await owner.unsafe("update clan_empire.wallets set crystals=5 where account_id=$1",[ids[w]]);
  assert.ok((await act(8,"strike:"+homes[w]+":0.40.0")).end);await set(8,["army","strike"],{start:t3-20*min,there:t3-10*min,leave:t3-9*min,end:t3+10*min,attack:9999});
  const saw=await seen(0);assert.equal(saw.fire,until,JSON.stringify(saw));assert.equal((await lair(w)).map.fire,0,"reading the map saves nothing");assert.equal((await view(w)).map.fire,until);
  assert.equal((await act(w,"haste:rain:"+until)).error,"lair_unavailable");assert.equal((await act(w,"buy:rain.1:2")).bought,"rain");assert.equal((await seen(w)).fire,until);
  const rains=await Promise.all([1,2].map(()=>act(w,"haste:rain:"+until)));assert.equal(rains.filter(r=>r.haste==="rain").length,1,JSON.stringify(rains));
  assert.equal((await seen(w)).fire,undefined);assert.equal((await view(w)).map.fire,undefined);
  await set(8,["army","strike"],{end:Date.now()-1});assert.equal((await act(8,"regroup")).won,true);assert.equal((await seen(8)).fire,undefined,"counting the raid does not light it again");
 }
 console.log("PASS a robbed lair burns on the map of a stranger at once, one rain of two devices puts it out, the loot still comes home.");
 console.log("PASS a won raid takes gold once: "+loot.gold+" gold and "+loot.wood+" wood changed hands, the raided lair still obeys.");
 // Wolf raiders in the real database: hired once by two devices at the same moment, then one battle counted by three requests at once.
 {
  const u=UNIT.raider,t4=Date.now(),row=async i=>(await owner.unsafe("select w.gold,(select quantity from clan_empire.material_stock m where m.account_id=w.account_id and m.material_id='bone') as bone from clan_empire.wallets w where account_id=$1",[ids[i]]))[0];
  await owner.unsafe("update clan_empire.wallets set gold=5000 where account_id=$1",[ids[0]]);await owner.unsafe("insert into clan_empire.material_stock(account_id,material_id,quantity) values($1,'bone',50) on conflict(account_id,material_id) do update set quantity=50",[ids[0]]);
  await set(0,["army"],{units:{scout:0,guard:0,fang:0},hurt:[],strike:null,train:null});await owner.unsafe("update clan_empire.characters set lair_state=lair_state||'{\"wood\":1500}'::jsonb where account_id=$1",[ids[0]]);
  const before=[await row(0),(await lair(0)).wood],order=randomUUID(),hired=await Promise.all([act(0,"train:raider:20",order),act(0,"train:raider:20",order),act(0,"train:raider:5"),act(0,"train:fang:1")]),paid=await row(0);
  assert.equal(hired.filter(r=>r.end).length>=1,true,JSON.stringify(hired));const n=hired[0].end?20:hired[2].end?5:0;assert.ok(n,JSON.stringify(hired));
  assert.deepEqual([Number(before[0].gold)-Number(paid.gold),Number(before[0].bone)-Number(paid.bone)],[n*u.gold,n*u.materials.bone]);assert.equal((await lair(0)).army.train.n,n);
  await set(0,["army"],{train:null,units:{scout:0,guard:0,fang:0,raider:60}});const saved=await lair(0);assert.equal(saved.army.units.raider,60);
  await set(w,["map"],{shield:0,fire:0,struck:0,log:[]});await set(w,["army"],{units:{scout:0,guard:0,fang:20},hurt:[]});await owner.unsafe("update clan_empire.characters set energy=100,energy_at=clock_timestamp() where account_id=$1",[ids[0]]);
  await set(0,["map"],{spy:null});const seen=(await act(0,"spy:"+homes[w])).spy;assert.equal(seen.fangs,100);const went=await act(0,"strike:"+homes[w]+":0.0.0.60");assert.ok(went.end,JSON.stringify(went));
  const k=(await lair(0)).army.strike,plan=forecast([{id:"raider",n:60,attack:u.attack,defense:u.defense}],k.attack,seen);await set(0,["army","strike"],{start:t4-3*HOUR,there:t4-2*HOUR,leave:t4-2*HOUR+60000,end:t4-HOUR});
  const g=[await gold(0),await gold(w)],again=randomUUID(),three=await Promise.all([act(0,"regroup",again),act(0,"regroup",again),act(0,"regroup"),act(w,"dust-day")]),one=three.find(r=>r.command==="regroup"),e=(await lair(w)).map.log[0];
  assert.ok(one?.won,JSON.stringify(three));assert.deepEqual([await gold(0),await gold(w)],[g[0]+one.loot.gold,g[1]-one.loot.gold]);
  assert.deepEqual([e.edge,e.attack,e.defense],[plan.edge,plan.force+plan.edge,seen.defense]);assert.equal(plan.edge,Math.floor(k.attack*COUNTER.more/100));assert.equal(await sum(0)+(one.dead??0),60);assert.ok((await view(0)).army.units[3].ready>0);
 }
 console.log("PASS wolf raiders: one order of four is paid, a battle counted once by four requests, 30 % more against fangs exactly as the page has promised.");
 // Direct access stays closed: only the owner of a squad that is home, only that lair.
 const as=(account,q,args)=>runtime.begin(async tx=>{await tx.unsafe("set local role render_alpha_hunt");await tx.unsafe("select set_config('clan_empire.alpha_account',$1,true)",[account]);return tx.unsafe(q,args);}),state=JSON.stringify((await owner.unsafe("select lair_state as s from clan_empire.characters where account_id=$1",[ids[1]]))[0].s);
 const save="select clan_empire.save_guarded_v1($1::uuid,$2::uuid,$3::jsonb)";
 await assert.rejects(runtime.unsafe(save,[ids[3],ids[1],state]),{code:"42501"});await assert.rejects(as(ids[3],save,[ids[2],ids[1],state]),{code:"42501"});await assert.rejects(as(ids[3],save,[ids[3],ids[1],state]),{code:"42501"});
 await guard(2,"0.10.0");await assert.rejects(as(ids[2],save,[ids[2],ids[1],state]),{code:"42501"},"the squad is still there");await assert.rejects(as(ids[2],"select clan_empire.lair_raids_v1($1::uuid)",[ids[1]]),{code:"42501"});
 console.log("PASS leaving the clan ends the protection, closed functions stay closed.");
}finally{server?.close();server?.closeAllConnections?.();await runtime?.end({timeout:5});await owner.end({timeout:5});}
