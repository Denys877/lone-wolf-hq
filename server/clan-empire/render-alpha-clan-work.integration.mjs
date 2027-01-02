// Clanmates help each other and share the tasks of the week, on the real
// gateway and a disposable local database. Never accepts connection URLs.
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
import {pickHome,placesAt,crowdOf,near,goneAt} from "../../release/clan-empire-preview/map-world.mjs";
import {homeClash} from "../../release/clan-empire-preview/map-rules.mjs";
import {isClanPage} from "../../release/clan-empire-preview/clan-world.mjs";
const port=Number(process.env.PG_TEST_PORT);
if(process.env.GITHUB_ACTIONS!=="true"||!Number.isInteger(port)||port<1||port>65535)throw Error("disposable_ci_only");
const connect=(username,password,max=4)=>postgres({host:"127.0.0.1",port,database:"empire_alpha_test",username,password,ssl:false,max,prepare:false,onnotice(){}});
const origin="https://fixture.onrender.com",hash=s=>createHash("sha256").update(s).digest("hex"),H=3600000,N=16;
const owner=connect("empire_alpha_owner","local-owner-only"),password=randomBytes(32).toString("hex");let runtime,server;
try{
 await provisionRenderAlpha({sql:owner,runtimePassword:password,confirmed:true});
 for(const m of MIGRATIONS.slice(0,-10))if((await owner.unsafe(`select ${m.installed} as ok`))[0].ok!==true){const text=await loadMigration(m);await owner.begin(async tx=>{await tx.unsafe(text).simple();await m.move?.(tx);});}
 runtime=connect("render_alpha_login",password);
 const driver=createRenderAlphaDriver({sql:runtime,loginRole:"render_alpha_login",database:"empire_alpha_test"}),p=n=>probes["create"+n+"Probe"](runtime),known=s=>Number(s)>=80000&&Number(s)<80000+N;
 const handle=createClosedAlpha({enabled:true,botToken:"fixture",origin,...driver,rateSecret:"x".repeat(64),rateLimit:async()=>true,extended:true,random:()=>0,allowSubject:known,salesAvailable:async()=>true,battlesAvailable:p("Battle"),bossesAvailable:p("Boss"),wildsAvailable:p("Wild"),lairsAvailable:p("Lair"),mapAvailable:p("Map"),strikesAvailable:p("Strike"),worldBossAvailable:p("WorldBoss"),clansAvailable:p("Clan"),clanWorkAvailable:p("ClanWork"),clanPerksAvailable:p("ClanPerk"),guardsAvailable:p("Guard"),fortsAvailable:p("Fort"),questsAvailable:p("Quest")});
 server=createRenderAlphaServer({enabled:true,origin,handle,deriveRateKey:()=>"fixture"});server.listen(0,"127.0.0.1");await once(server,"listening");
 const now=Date.now(),homes=[],tokens=[],ids=[];while(homes.length<N)homes.push(pickHome(homes,()=>.3,c=>homeClash(c)?1:0));
 const den={id:"den",to:4,start:now-H,end:now+99*H},wall={id:"wall",to:2,start:now-1000,end:now+29*60000};
 for(let i=0;i<N;i++){
  const [{id}]=await owner.unsafe("select clan_empire.register_verified_identity('telegram',$1,$2,'black') as id",[String(80000+i),"Wolf "+i]);ids.push(id);tokens.push(randomBytes(32).toString("base64url"));
  const s={...newLair(now),wood:100,levels:{den:3,sawmill:1,store:5,barracks:5,wall:1},army:{...emptyArmy(),units:{scout:30,guard:30,fang:30}},map:newHome(homes[i]),...(i===0?{build:den,second:wall}:{})};
  await owner.unsafe("update clan_empire.characters set lair_state=$2::text::jsonb,energy=100,energy_at=clock_timestamp() where account_id=$1",[id,JSON.stringify(s)]);
  await owner.unsafe("insert into clan_empire.wallets(account_id,gold,crystals) values($1,1000,5) on conflict(account_id) do update set gold=1000,crystals=5",[id]);
  await owner.unsafe("insert into clan_empire.telegram_sessions(token_hash,proof_hash,subject,issued_at,expires_at) select $1,$2,$3,t,t+interval '8 hours' from (select clock_timestamp() as t) n",[hash(tokens[i]),hash("p"+i),String(80000+i)]);
 }
 // Wolves 0 to 12 are one clan for a month, 13 joined today, 14 leads another clan.
 const clans=(await owner.unsafe("insert into clan_empire.clans(name,name_key,crest) values('Стая','стая',1),('Чужие','чужие',2) returning id")).map(r=>r.id);
 for(let i=0;i<N-1;i++)await owner.unsafe("insert into clan_empire.clan_members(account_id,clan_id,role,joined_at) values($1,$2,$3,clock_timestamp()-$4::int*interval '1 day')",[ids[i],clans[i===14?1:0],i===0||i===14?"leader":"member",i===13?0:30]);
 const call=async(i,path,body={})=>{const r=await fetch("http://127.0.0.1:"+server.address().port+"/v1/"+path,{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({...body,proof:tokens[i]})}),d=await r.json();return r.ok?Object.values(d)[0]:{error:d.error};};
 const act=(i,command,requestId=randomUUID())=>call(i,"lair/act",{command,requestId}),page=async i=>{const c=await call(i,"clan/read");assert.ok(isClanPage(c),JSON.stringify(c).slice(0,300));return c;};
 const lair=async i=>cleanLair((await owner.unsafe("select lair_state as s from clan_empire.characters where account_id=$1",[ids[i]]))[0].s),gold=async i=>Number((await owner.unsafe("select gold::int as g from clan_empire.wallets where account_id=$1",[ids[i]]))[0].g);
 // The new server before the migration: clans work as they did, the new orders are refused.
 const perks=async i=>(await call(i,"snapshot/read-v2")).lair.perks;assert.equal(await perks(1),undefined);assert.equal((await act(1,"clan-give:200.0")).dust,undefined);assert.equal((await lair(1)).gave,undefined);await owner.unsafe("update clan_empire.wallets set gold=1000 where account_id=$1",[ids[1]]);
 assert.equal((await page(1)).mine.team,undefined);assert.equal((await act(1,"clan-help")).error,"lair_unavailable");
 assert.deepEqual(await applyAlphaUpgrade(owner),["clan-work","guards","burning","clan-hosts","market","forge","sets","npc","remedies","curve"]);assert.deepEqual(await applyAlphaUpgrade(owner),[]);
 assert.equal(await probes.auditRenderRuntime(runtime,{requireTls:false}),true);
 const before=await lair(0),first=await page(1);
 assert.deepEqual(first.mine.team.works.map(w=>[w.id,w.n,w.done]),[["wall",0,false],["den",0,false]]);assert.equal(first.mine.team.weeks[0].wolves,13);assert.equal((await page(14)).mine.team.weeks[0].wolves,3);
 // Two presses of one help from two devices, then the same order with another id.
 const id=randomUUID(),both=await Promise.all([act(1,"clan-help",id),act(1,"clan-help",id)]);assert.deepEqual(both[0],both[1]);assert.equal(both[0].helped,2);
 assert.equal((await act(1,"clan-help")).error,"lair_unavailable");
 const one=await lair(0);assert.equal(one.build.end,before.build.end-H);assert.equal(one.second.end,before.second.end-60000);
 assert.deepEqual({...one,build:0,second:0},{...before,build:0,second:0},"only the end of a construction moves");
 // Twelve helpers at once: never more than ten helps, no deadlock, whoever was skipped may repeat.
 for(let round=0;round<12;round++)await Promise.all(Array.from({length:12},(_,k)=>act(k+1,"clan-help")));
 const ten=await lair(0),span=before.build.end-before.build.start;assert.equal((await page(0)).mine.team.works.find(w=>w.id==="den").n,10);
 assert.ok(before.build.end-ten.build.end<=10*H&&before.build.end-ten.build.end>9*span/100);assert.equal(before.second.end-ten.second.end,600000);
 // Strangers, loners and the builder alone cannot help.
 for(const i of [0,14,15])assert.equal((await act(i,"clan-help")).error,"lair_unavailable");
 console.log("PASS help: once per wolf and construction, ten at most, only the time moves, twelve helpers at once, strangers refused.");
 // Everybody helps while everybody builds: helpers of each other never lock up.
 for(let i=1;i<13;i++)await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(lair_state,'{build}',$2::text::jsonb) where account_id=$1",[ids[i],JSON.stringify({...den,end:now+20*H})]);
 const t=performance.now(),storm=await Promise.all(Array.from({length:13},(_,i)=>act(i,"clan-help")));assert.ok(storm.every(r=>!r.error||r.error==="lair_unavailable"),JSON.stringify(storm));const took=Math.round(performance.now()-t);
 assert.ok(storm.filter(r=>r.helped).length>6);const [{most}]=await owner.unsafe("select max(n)::int as most from (select count(*) n from clan_empire.clan_helps group by owner_id,work,started) x");assert.ok(most<=10);
 console.log("PASS thirteen wolves help each other at the same moment, "+took+" ms, nobody is blocked.");
 // A won march counts by its kind, a lost or a clanless one does not break anything.
 const week=first.mine.team.weeks[0].week,own=async i=>(await page(i)).mine.team.weeks[0].own;
 for(const [i,kind,task] of [[2,"mine","places"],[3,"beast","beasts"]]){
  const place=placesAt(Date.now(),crowdOf(homes)).filter(x=>x.kind===kind&&goneAt(x.id)>Date.now()+6e5).sort((a,b)=>near(a.cell,homes[i])-near(b.cell,homes[i]))[0];
  const r=await act(i,"march:"+place.id+":30.30.30");assert.ok(!r.error,JSON.stringify(r));
  await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(lair_state,'{army,march}',lair_state#>'{army,march}'||'{\"start\":1,\"there\":2,\"leave\":3,\"end\":4,\"chance\":100}') where account_id=$1",[ids[i]]);
  const was=await own(i),back=await act(i,"collect");assert.equal(back.won,true,JSON.stringify(back));assert.equal((await own(i))[task],was[task]+1);
 }
 // The reward needs the whole goal and an own part, and is paid once.
 const prize=(i,task,w=week,id)=>act(i,"clan-prize:"+w+"."+task,id);
 assert.equal((await prize(2,"places")).error,"lair_unavailable");
 await owner.unsafe("update clan_empire.clan_weeks set places=77 where account_id=$1 and week=$2",[ids[2],week]);assert.equal((await prize(2,"places")).error,"lair_unavailable","77 of 78");
 await owner.unsafe("update clan_empire.clan_weeks set places=78 where account_id=$1 and week=$2",[ids[2],week]);
 const g=await gold(2),wood=(await lair(2)).wood,pid=randomUUID(),paid=await Promise.all([prize(2,"places",week,pid),prize(2,"places",week,pid),prize(2,"places")]);
 assert.equal(paid.filter(r=>r.clan).length>=1,true);assert.equal(await gold(2),g+150);assert.ok((await lair(2)).wood>=wood+100&&(await lair(2)).wood<wood+110);assert.equal((await prize(2,"places")).error,"lair_unavailable");
 assert.equal((await prize(5,"places")).error,"lair_unavailable","no own part");
 // The last week can still be paid, an older or a future one never.
 for(const w of [week-1,week-2,week+1])await owner.unsafe("insert into clan_empire.clan_weeks(clan_id,week,account_id,beasts,helps) values($1,$2,$3,500,500)",[clans[0],w,ids[4]]);
 assert.equal((await prize(4,"beasts",week-1)).clan,true);assert.deepEqual([(await lair(4)).dust.h,(await lair(4)).dust.q],[1,0]);assert.equal((await prize(4,"helps",week-1)).clan,true);assert.equal((await lair(4)).dust.q,3);
 for(const w of [week-2,week+1])assert.equal((await prize(4,"beasts",w)).error,"lair_unavailable");
 // Another clan in the same week does not pay a second time.
 await owner.unsafe("update clan_empire.clan_members set clan_id=$2 where account_id=$1",[ids[2],clans[1]]);await owner.unsafe("insert into clan_empire.clan_weeks(clan_id,week,account_id,places) values($1,$2,$3,99)",[clans[1],week,ids[2]]);
 assert.equal((await prize(2,"places")).error,"lair_unavailable");
 console.log("PASS tasks of the week: wins are counted by kind, the goal and an own part are needed, one payment, only this and the last week.");
 // The level helps the lair at once, and a gift is thanked once a day, however many devices send it.
 await owner.unsafe("delete from clan_empire.rate_windows");
 assert.deepEqual(await perks(6),{build:0,wood:0,given:0});assert.deepEqual(await perks(15),{build:0,wood:0,given:0});
 await owner.unsafe("update clan_empire.clans set level=5 where id=$1",[clans[0]]);assert.deepEqual(await perks(6),{build:12,wood:20,given:0});assert.deepEqual(await perks(15),{build:0,wood:0,given:0});
 const dustOf=async i=>(await lair(i)).dust?.q??0,q=await dustOf(6),twice=randomUUID();assert.equal((await act(6,"clan-give:150.0")).dust,undefined);
 const thanked=await Promise.all([act(6,"clan-give:60.0",twice),act(6,"clan-give:60.0",twice)]);assert.deepEqual(thanked[0],thanked[1]);assert.deepEqual(thanked[0].dust,{q:2});
 assert.equal((await act(6,"clan-give:300.0")).dust,undefined);assert.equal(await dustOf(6),q+2);assert.equal(await gold(6),490);assert.equal((await perks(6)).given,200);
 await owner.unsafe("update clan_empire.characters set lair_state=lair_state||jsonb_build_object('build',null,'second',null,'wood',100,'at',floor(extract(epoch from clock_timestamp())*1000)::bigint) where account_id=any($1::uuid[])",[[ids[6],ids[15]]]);
 await owner.unsafe("insert into clan_empire.material_stock(account_id,material_id,quantity) select a,'bone',50 from unnest($1::uuid[]) a on conflict(account_id,material_id) do update set quantity=50",[[ids[6],ids[15]]]);
 const ms=async i=>{const r=await act(i,"build:sawmill:2");assert.ok(r.end,JSON.stringify(r));const {build:b}=await lair(i);return b.end-b.start;};assert.deepEqual([await ms(15),await ms(6)],[300000,264000]);
 const spend=i=>owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(lair_state,'{map,moved}','true') where account_id=$1",[ids[i]]);
 assert.equal((await act(6,"clan-move")).error,"lair_unavailable","the own free move first");for(const i of [6,15])await spend(i);
 assert.equal((await act(15,"clan-move")).error,"lair_unavailable","no clan, no gift");assert.equal((await perks(6)).move,true);
 const takeId=randomUUID(),taken=await Promise.all([act(6,"clan-move",takeId),act(6,"clan-move",takeId)]);assert.deepEqual(taken[0],taken[1]);assert.equal(taken[0].clan,true);
 assert.equal((await lair(6)).map.moved,false);assert.equal((await perks(6)).move,undefined);await spend(6);assert.equal((await act(6,"clan-move")).error,"lair_unavailable","once for a player");
 console.log("PASS the level of the clan: faster construction for its wolves only, one thanks a day for a gift.");
 // Direct access stays closed.
 const as=(account,q,args)=>runtime.begin(async tx=>{await tx.unsafe("set local role render_alpha_hunt");await tx.unsafe("select set_config('clan_empire.alpha_account',$1,true)",[account]);return tx.unsafe(q,args);});
 for(const q of ["clan_perk_v1($1::uuid)","help_clan_v1($1::uuid)","count_clan_work_v1($1::uuid,'helps',1)","claim_clan_prize_v1($1::uuid,"+week+",'helps')"]){await assert.rejects(runtime.unsafe("select clan_empire."+q,[ids[1]]),{code:"42501"});await assert.rejects(as(ids[3],"select clan_empire."+q,[ids[1]]),{code:"42501"});}
 for(const name of ["clan_helps","clan_weeks","clan_prizes"])await assert.rejects(as(ids[1],"select * from clan_empire."+name,[]),{code:"42501"});
 assert.equal((await call(15,"clan/read")).mine,null);
 // Leaving and closing a clan with a history works as before.
 assert.equal((await act(12,"clan-leave")).clan,true);await owner.unsafe("delete from clan_empire.clan_members where clan_id=$1 and account_id<>$2",[clans[1],ids[14]]);assert.equal((await act(14,"clan-leave")).clan,true);
 console.log("PASS closed tables and functions, a clan with a history can be left and disbanded.");
}finally{server?.close();server?.closeAllConnections?.();await runtime?.end({timeout:5});await owner.end({timeout:5});}
