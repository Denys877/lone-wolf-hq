// The wolves of the server on the real gateway and a disposable local database: created
// once, playing by the rules of everybody, switched off by default and harmless to people.
import assert from "node:assert/strict";
import {OWNER_ID,hash,world} from "./npc/fixture.mjs";
import {auditRenderRuntime} from "./render-alpha-runtime.mjs";
import {fitHome,near} from "../../release/clan-empire-preview/map-world.mjs";
import {parseSnapshotV2} from "../../release/clan-empire-preview/snapshot-client.mjs";
import {WOOD_CAP} from "./lair/rules.mjs";
import {progression} from "./rules.mjs";
import {emptyArmy} from "./lair/army.mjs";
const HOUR=3600000,w=await world({port:Number(process.env.PG_TEST_PORT),limit:4}),sql=w.owner;
const only=(...on)=>Object.fromEntries(["farm","build","equipment","expeditions","attackNpc","attackPlayers","revenge","clan"].map(k=>[k,on.includes(k)]));
// Everything the game itself keeps about anybody, so "nothing changed" means nothing at all.
const GAME=["characters","wallets","wallet_events","inventory_items","material_stock","hunt_receipts","character_chronicle","daily_claims","map_taken","clans","clan_members"];
const print=async()=>{const all={};for(const t of GAME)if((await sql.unsafe("select to_regclass($1) as t",["clan_empire."+t]))[0].t)all[t]=(await sql.unsafe(`select md5(coalesce(string_agg(t::text,'|' order by t::text),'')) as h from clan_empire.${t} t`))[0].h;return all;};
const act=(s,p,command)=>s.call(p.token,"lair/act",{command,requestId:w.uuid()});
const last=async(slug,n=1)=>(await w.logs(slug)).filter(l=>l.kind!=="think").slice(-n).map(l=>l.action);
const seed=async(id,{units=[0,0,0],levels={},home,wood=0,xp=30000,gold=5000,shield,energy=100}={})=>{
 await sql.unsafe("update clan_empire.characters set total_xp=$2,energy=$3,energy_at=clock_timestamp(),health=$4,health_at=clock_timestamp(),wild_state=null where account_id=$1",[id,xp,energy,progression(xp).stats.health]);
 await w.gold(id,gold);
 return w.lair(id,s=>{const army=emptyArmy();army.units={scout:units[0],guard:units[1],fang:units[2]};return {...s,wood,at:Date.now(),build:null,levels:{...s.levels,den:3,sawmill:1,store:3,barracks:3,...levels},army,wallPaid:true,map:{...s.map,...(home===undefined?{}:{home}),shield:shield??0,log:s.map?.log??[],spy:null}};});
};
const everyone=async()=>{await sql.unsafe("update clan_empire.npc_profiles set next_at=clock_timestamp()-interval '1 second'");for(let i=0;i<4;i++)await s.pack.once();};let s;
try{
 const early=w.server();await w.player(OWNER_ID,"Owner");
 assert.equal((await early.admin("list")).error,"npc_unknown");assert.equal(await early.npcs.people(),null);assert.equal((await early.call(w.tokens.get(OWNER_ID),"players/read")).total,1);
 const before=await print();assert.deepEqual(await w.upgrade(),["npc"]);assert.deepEqual(await w.upgrade(),[]);assert.deepEqual(await print(),before);
 assert.equal(await auditRenderRuntime(w.runtime,{requireTls:false}),true);
 s=w.server();
 console.log("PASS the game lives without the migration; it adds five tables, changes no row and passes the audit.");

 // 1, 2: ten wolves, once. 25, 26: nobody counts them as people.
 const none=await s.admin("list");assert.deepEqual([none.settings.enabled,none.settings.dryRun,none.settings.attackPlayers,none.stats.total],[false,true,false,0]);
 const made=await s.admin("create");assert.equal(made.stats.total,10,JSON.stringify(made));const born=await print();
 assert.equal((await s.admin("create")).stats.total,10);assert.deepEqual(await print(),born);
 const people=await sql.unsafe("select c.total_xp::int as xp,c.energy,coalesce(w.gold,0)::int as gold,c.lair_state is null as homeless from clan_empire.npc_profiles join clan_empire.characters c using(account_id) left join clan_empire.wallets w using(account_id)");
 assert.ok(people.every(p=>p.xp===0&&p.gold===0&&p.homeless));
 assert.equal(await s.npcs.people(),1);
 for(const n of ["84001","84002","84003"])assert.equal(await s.access.admit(n,"i".repeat(16)),null);assert.equal(await s.access.admit("84004","i".repeat(16)),"FULL");
 const page=await s.call(w.tokens.get(OWNER_ID),"players/read");assert.equal(page.total,1);assert.ok(page.players.some(p=>p.name.startsWith("NPC ")));assert.ok(page.players.filter(p=>p.name.startsWith("NPC ")).every(p=>!p.online));
 console.log("PASS ten wolves begin as newcomers, a second order makes no doubles, and they take no places of players and are not counted.");

 // 27, 28: rights.
 const man=await w.player("84001","Man");
 for(const action of ["list","save","stop","create","status","view"])assert.deepEqual(await s.admin(action,{patch:{enabled:true}},man.token),{error:"npc_forbidden",status:403});
 assert.equal((await s.call(man.token,"snapshot/read-v2")).admin,undefined);const own=await s.call(w.tokens.get(OWNER_ID),"snapshot/read-v2");assert.equal(own.admin,true);assert.equal(parseSnapshotV2({snapshot:own}).admin,true);
 const forged="f".repeat(43),[r1]=await sql.unsafe("select i.subject from clan_empire.identities i join clan_empire.npc_profiles n using(account_id) where slug='ragnar'");
 await sql.unsafe("insert into clan_empire.telegram_sessions(token_hash,proof_hash,subject,issued_at,expires_at) select $1,$2,$3,t,t+interval '8 hours' from (select clock_timestamp() as t) n",[hash(forged),hash("q"),r1.subject]);
 for(const [path,body] of [["snapshot/read-v2",{}],["lair/act",{command:"found",requestId:w.uuid()}]])assert.ok([401,403].includes((await s.call(forged,path,body)).status),path);
 assert.equal(await s.access.admit(r1.subject,"i".repeat(16)),"INVITE");await sql.unsafe("delete from clan_empire.telegram_sessions where subject=$1",[r1.subject]);
 for(const role of ["render_alpha_hunt","clan_empire_snapshot_v2_runtime"])await assert.rejects(w.runtime.begin(async tx=>{await tx.unsafe("set local role "+role);await tx.unsafe("select clan_empire.npc_settings_v1()");}),{code:"42501"});
 await assert.rejects(w.runtime.begin(async tx=>{await tx.unsafe("set local role clan_empire_runtime");await tx.unsafe("update clan_empire.npc_settings set settings='{}'");}),{code:"42501"});
 await sql.unsafe("insert into clan_empire.referrals(subject,inviter_id) select '84999',account_id from clan_empire.npc_profiles limit 1");assert.equal((await sql.unsafe("select count(*)::int as n from clan_empire.referrals"))[0].n,0);
 console.log("PASS only an owner opens the panel; nobody can act as such a wolf, and it never invites anybody.");

 // Off means off. 23: only watching changes nothing of the game.
 await w.wake("ragnar","bjorn");assert.equal((await s.pack.once()).woken,0);
 await s.admin("save",{patch:{enabled:true,restHours:0}});const still=await print();
 await everyone();
 assert.deepEqual(await print(),still);assert.equal((await sql.unsafe("select count(*)::int as n from clan_empire.telegram_sessions s where subject::bigint>4503599627369000"))[0].n,0);
 const watched=await s.admin("list");assert.ok(watched.stats.watched>0);assert.equal(watched.stats.actions,0);
 await s.admin("save",{patch:{dryRun:false}});
 // 3: a lair, a hunt, and a new server that finds everything in its place.
 await everyone();
 await s.pack.stop();s=w.server();const list=await s.admin("list");assert.equal(list.wolves.filter(x=>x.home!==null).length,10,JSON.stringify(list.wolves.map(x=>[x.slug,x.home,x.failures])));assert.equal(new Set(list.wolves.map(x=>x.home)).size,10);assert.equal(list.stats.errors,0);assert.equal(new Set(list.wolves.map(x=>x.nextAt)).size,10);
 console.log("PASS off is off, watching writes only the diary, ten lairs stand after a restart of the server.");

 // 4-8: the farm by the rules of everybody.
 const bjorn=(await w.wolf("bjorn")).account_id;await s.admin("save",{patch:only("build")});
 await seed(bjorn,{wood:600,gold:3000});await w.stock(bjorn,{hide:200,bone:200,fang:50,ore:50});await w.wake("bjorn");await s.pack.once();
 let b=await w.wolf("bjorn");assert.ok(b.state.build,JSON.stringify(await w.logs("bjorn")));assert.ok(b.gold<3000);const first=b.state.build;
 await w.wake("bjorn");await s.pack.once();b=await w.wolf("bjorn");assert.deepEqual(b.state.build,first);const yard=await w.logs("bjorn");assert.equal(yard.filter(l=>l.action==="build").length,1);assert.ok(yard.filter(l=>l.kind==="think").at(-1).note.includes("стройка занята"));
 await seed(bjorn,{wood:0,gold:0});await w.wake("bjorn");await s.pack.once();b=await w.wolf("bjorn");assert.equal(b.state.build,null);assert.equal(b.gold,0);assert.deepEqual(await last("bjorn"),["wait"]);
 await seed(bjorn,{wood:240,levels:{store:2}});await w.pass(100*HOUR);await w.wake("bjorn");await s.pack.once();assert.ok((await s.admin("list")).wolves.find(x=>x.slug==="bjorn").wood<=WOOD_CAP[1]);
 console.log("PASS a building is paid once, a busy yard and an empty purse are respected, a full store takes no more.");
 // 9, 10: a squad goes, comes back and is paid once, even with two servers.
 const sven=(await w.wolf("sven")).account_id;await s.admin("save",{patch:only("expeditions")});await seed(sven,{units:[12,6,6]});
 await w.wake("sven");await s.pack.once();let v=await w.wolf("sven");assert.ok(v.state.army.march||v.state.army.raid,JSON.stringify(await w.logs("sven")));
 await s.admin("save",{patch:only()});await w.pass(12*HOUR);await w.wake("sven");const s2=w.server(),two=await Promise.all([s.pack.once(),s2.pack.once()]);assert.equal(two[0].woken+two[1].woken,1);
 v=await w.wolf("sven");assert.equal(v.state.army.march??v.state.army.raid??null,null);const rich=await sql.unsafe("select material_id,quantity from clan_empire.material_stock where account_id=$1 order by 1",[sven]),gold=v.gold;
 await w.wake("sven");await s.pack.once();v=await w.wolf("sven");assert.equal(v.gold,gold);assert.deepEqual(await sql.unsafe("select material_id,quantity from clan_empire.material_stock where account_id=$1 order by 1",[sven]),rich);
 console.log("PASS a squad brings its loot once, and two servers never lead one wolf together.");

 // 11-16: war on test targets.
 const rag=await w.wolf("ragnar"),home=rag.state.map.home,homes=(await sql.unsafe("select (lair_state#>>'{map,home}')::int as h from clan_empire.characters where lair_state#>>'{map,home}' is not null")).map(r=>r.h);
 // At the edge of the map the next cell by number is on the other side of the world, where no wolf would see it.
 const spots=[];for(let d=6;spots.length<5&&d<40;d++)for(const c of [home+d,home-d,home+d*200,home-d*200]){const f=c>0&&c<40000?fitHome(c,[...homes,...spots]):null;if(f!==null&&near(f,home)<=20&&spots.length<5)spots.push(f);}
 assert.equal(spots.length,5);
 assert.equal((await act(s,man,"found")).founded,true);await act(s,man,"settle");await seed(man.id,{units:[4,8,8],home:spots[0],wood:400,gold:3000});
 // The map is remembered for four seconds; a new server reads what the test has just written.
 const setRag=(o={})=>seed(rag.account_id,{units:[4,6,14],gold:3000,...o}),hunt=async slug=>{s=w.server();await w.wake(slug);await s.pack.once();await w.wake(slug);await s.pack.once();return last(slug,3);};
 const forget=async()=>{await sql.unsafe("delete from clan_empire.npc_attack_limits");await sql.unsafe("update clan_empire.npc_profiles set memo=memo-'avoid'");};
 const settle=()=>sql.unsafe("update clan_empire.characters set lair_state=jsonb_set(lair_state,'{army,strike}','null') where lair_state#>>'{army,strike}' is not null");
 await setRag();await s.admin("save",{patch:{...only("attackNpc"),minPower:50,maxPower:200}});
 await hunt("ragnar");assert.ok(!(await w.logs("ragnar")).some(l=>/^(strike|spy)/.test(l.action)),"off for players");
 await s.admin("save",{patch:{attackPlayers:true}});
 await sql.unsafe("update clan_empire.characters set created_at=clock_timestamp()-interval '71 hours' where account_id=$1",[man.id]);
 await hunt("ragnar");assert.ok((await w.logs("ragnar")).some(l=>l.action==="spy:cancelled"&&l.note.includes("новичка")),JSON.stringify(await w.logs("ragnar")));assert.equal((await w.wolf("ragnar")).gold,3000);
 await sql.unsafe("update clan_empire.characters set created_at=clock_timestamp()-interval '80 hours' where account_id=$1",[man.id]);await forget();
 // A shield is seen on the map, so the wolf does not even choose such a lair.
 await w.lair(man.id,l=>{l.map.shield=Date.now()+HOUR;});const calm=(await w.logs("ragnar")).length;await hunt("ragnar");assert.ok(!(await w.logs("ragnar")).slice(calm).some(l=>/^(spy|strike)/.test(l.action)));await w.lair(man.id,l=>{l.map.shield=0;});
 // The database refuses a newcomer, a mate and a second wolf by itself, whatever the server says.
 const lease=w.uuid(),claim=(slug,target)=>w.wolf(slug).then(async n=>{await sql.unsafe("update clan_empire.npc_profiles set lease=$2,lease_until=clock_timestamp()+interval '1 minute' where slug=$1",[slug,lease]);return s.store.claim(w.uuid(),lease,n.account_id,target,{newbie:72,most:3,target:1});});
 assert.equal(await claim("ragnar",bjorn),"pack");assert.equal(await claim("ragnar",rag.account_id),"off");
 const race=await Promise.all([claim("ragnar",man.id),claim("fenrir",man.id),claim("torvald",man.id)]);assert.deepEqual(race.sort(),["ok","target_limit","target_limit"]);
 await forget();
 // The bell of the victim: it hears of the raid and may answer.
 await act(s,man,"bell:ru");await sql.unsafe("update clan_empire.npc_profiles set lease=null,lease_until=null");
 assert.deepEqual((await hunt("ragnar")).slice(-1),["strike"],JSON.stringify((await w.logs("ragnar")).slice(-8)));
 const hit=await w.wolf("ragnar"),strike=hit.state.army.strike;assert.equal(strike.v,man.id);assert.ok(strike.there-Date.now()>=10*60000-5000);assert.equal((await sql.unsafe("select count(*)::int as n from clan_empire.npc_attack_limits where real"))[0].n,1);
 await new Promise(r=>setTimeout(r,1500));assert.ok(w.bells.some(x=>x[0]==="84001"&&x[2].includes("Рагнар Завоеватель")&&!x[2].includes("NPC")),JSON.stringify(w.bells));
 const alarm=await s.call(man.token,"snapshot/read-v2");assert.equal(alarm.lair.map.threats[0].name,"NPC Рагнар Завоеватель");
 // 15: while one is on the road nobody else goes there; 16: and nobody goes twice a day.
 assert.equal(await claim("fenrir",man.id),"together");
 await w.pass(3*HOUR);const after=await s.call(man.token,"snapshot/read-v2"),fight=after.lair.map.log[0];assert.equal(fight.in,true);assert.equal(fight.name,"NPC Рагнар Завоеватель");
 await sql.unsafe("update clan_empire.npc_profiles set lease=null,lease_until=null");await w.wake("ragnar");await s.pack.once();
 assert.ok((await w.logs("ragnar")).some(l=>l.kind==="battle"&&/^attack_(won|lost)$/.test(l.action)));assert.equal(await claim("fenrir",man.id),"target_limit");
 await sql.unsafe("update clan_empire.npc_attack_limits set target_id=$1",[sven]);await sql.unsafe("insert into clan_empire.npc_attack_limits(id,account_id,target_id,real) select gen_random_uuid(),account_id,target_id,true from clan_empire.npc_attack_limits,generate_series(1,2)");assert.equal(await claim("ragnar",man.id),"wolf_limit");
 console.log("PASS raids only on allowed lairs, with the usual road and warning; newcomers, shields, mates, doubles and the limits of the day hold.");

 // 14: a clanmate, even of another pack. 13: strength out of the window.
 await forget();await settle();await sql.unsafe("update clan_empire.npc_profiles set lease=null,lease_until=null");
 const boss=(await w.wolf("valgar")).account_id;await seed(boss,{gold:5000});await s.admin("save",{patch:only("clan")});await w.wake("valgar");await s.pack.once();
 const [clan]=await sql.unsafe("select id,name from clan_empire.clans");assert.equal(clan?.name,"Чёрная стая",JSON.stringify(await w.logs("valgar")));assert.equal((await w.wolf("valgar")).crystals,2);
 for(const slug of ["ragnar","bjorn"]){await w.wake(slug);await s.pack.once();}
 for(let i=0;i<2;i++){await w.wake("valgar");await s.pack.once();}
 assert.equal((await sql.unsafe("select count(*)::int as n from clan_empire.clan_members"))[0].n,3,JSON.stringify((await w.logs("valgar")).slice(-4)));
 await sql.unsafe("insert into clan_empire.clan_members(clan_id,account_id,role) values($1,$2,'member')",[clan.id,man.id]);await s.admin("save",{patch:{attackPlayers:true}});assert.equal(await claim("ragnar",man.id),"clan");await sql.unsafe("delete from clan_empire.clan_members where account_id=$1",[man.id]);
 await sql.unsafe("update clan_empire.npc_profiles set lease=null,lease_until=null");
 console.log("PASS the leader founds the clan for the usual price and takes in its own pack; clanmates are safe.");
 // 17, 18: a player raids a wolf; it remembers, and an avenger answers first of all to that one.
 const tor=await w.wolf("torvald");await seed(tor.account_id,{units:[0,2,0],home:spots[1],wood:300,gold:900});await seed(man.id,{units:[0,5,25],home:spots[0],gold:3000});await settle();
 const spied=await act(s,man,"spy:"+spots[1]);assert.ok(spied.spy,JSON.stringify(spied));const raid=await act(s,man,`strike:${spots[1]}:0.5.25`);assert.ok(!raid.error,JSON.stringify(raid));
 // Who wins is not what is checked here: this raid is strong enough.
 await w.lair(man.id,x=>{x.army.strike.attack=9999;});
 await s.admin("save",{patch:only()});await w.pass(3*HOUR);await act(s,man,"regroup");await w.wake("torvald");await s.pack.once();
 const [mem]=await sql.unsafe("select * from clan_empire.npc_memory where account_id=$1 and opponent_id=$2",[tor.account_id,man.id]);assert.equal(mem.attacked,1);assert.equal(mem.losses,1);assert.ok(Number(mem.hostility)>=15);
 await w.wake("torvald");await s.pack.once();assert.equal((await sql.unsafe("select attacked from clan_empire.npc_memory where account_id=$1",[tor.account_id]))[0].attacked,1);
 await forget();await seed(tor.account_id,{units:[2,8,10],home:spots[1],gold:900});await seed(man.id,{units:[4,4,6],home:spots[0]});await s.admin("save",{patch:only("attackPlayers","revenge")});
 s=w.server();await w.wake("torvald");await s.pack.once();assert.ok((await w.logs("torvald")).some(l=>l.action==="spy:target"&&l.note.includes("месть")),JSON.stringify((await w.logs("torvald")).slice(-4)));
 await w.lair(tor.account_id,l=>{l.map.log=[1,2].map(i=>({at:Date.now()-i*HOUR,name:"Man",in:true,won:true,gold:1,wood:1,hurt:1}));});await w.wake("torvald");await s.pack.once();assert.equal((await w.wolf("torvald")).mode,"recovery");
 console.log("PASS a defeat is remembered once, revenge goes through the same gate, two defeats mean recovery.");

 // 19, 20: a night without the server. No crowd of late decisions and no late raids.
 await forget();await settle();await seed(rag.account_id,{units:[4,6,14],gold:3000});await seed(man.id,{units:[4,8,8],home:spots[0],gold:3000});await s.admin("save",{patch:only("attackPlayers")});await w.wake("ragnar");await sql.unsafe("update clan_empire.npc_memory set hostility=0");
 const nights=(await w.logs("ragnar")).filter(l=>l.kind==="think").length,spies=(await w.logs("ragnar")).filter(l=>/^(spy|strike):?/.test(l.action)).length;await s.pack.stop();await w.pass(9*HOUR);
 const again=w.server(),third=w.server();await Promise.all([again.pack.once(),third.pack.once()]);
 const thoughts=(await w.logs("ragnar")).filter(l=>l.kind==="think").length;assert.equal(thoughts,nights+1);assert.equal((await w.logs("ragnar")).filter(l=>/^(spy|strike):?/.test(l.action)).length,spies);
 s=w.server();
 // 21: whoever holds a wolf holds it alone, and the end of a lost hold changes nothing.
 await w.wake("ragnar");const a=w.uuid(),c=w.uuid(),got=await Promise.all([s.store.due(a,3,60000),s.store.due(c,3,60000)]);assert.equal(got.flat().length,1);
 const id=rag.account_id,end={wait:60000,mode:"normal",last:{},memo:{},failures:0,logs:[],memory:[],token:null},mine=got[0].length?a:c;
 assert.equal(await s.store.finish(mine===a?c:a,id,end),false);assert.equal(await s.store.finish(mine,id,end),true);assert.equal(await s.store.finish(mine,id,end),false);
 // A crash in the middle: the order is reported and never given again.
 await w.wake("bjorn");await s.admin("save",{patch:only("build")});await seed(bjorn,{wood:600,gold:3000});await s.store.due(a,1,60000);assert.equal(await s.store.begin(a,bjorn,{note:"den"}),true);
 await w.pass(4*60000);await s.pack.once();assert.ok((await w.logs("bjorn")).some(l=>l.action==="interrupted"));
 // 22: the database fails in the middle: one wolf waits longer, the others go on, nothing is half done.
 let broken=true;const weak=w.server({roleQuery:q=>async(role,text,params)=>{if(broken&&text.includes("npc_begin_v1")&&params[1]===bjorn)throw Error("connection lost");return q(role,text,params);}});
 await seed(bjorn,{wood:600,gold:3000});await seed(sven,{wood:600,gold:3000});for(const x of [bjorn,sven])await w.stock(x,{hide:200,bone:200});await w.wake("bjorn","sven");await weak.pack.once();
 let x=await w.wolf("bjorn");assert.equal(x.failures,1);assert.equal(x.gold,3000);assert.equal(x.state.build,null);assert.equal(x.lease,null);assert.ok((await w.wolf("sven")).state.build);
 broken=false;await w.wake("bjorn");await weak.pack.once();x=await w.wolf("bjorn");assert.equal(x.failures,0);assert.ok(x.state.build);
 console.log("PASS nine hours of sleep make one decision and no raid; two servers, a crash and a failing database double nothing.");

 // 24: stop everything, in the memory of the server and in the database at once.
 await w.wake("sven");const held=(await s.store.due(a,3,60000)).length;assert.equal(held,1);const stopped=await s.admin("stop");assert.equal(stopped.settings.enabled,false);assert.equal(await s.store.begin(a,sven,{note:"x"}),false);
 assert.equal((await s.pack.once()).woken,0);assert.equal((await w.server().pack.once()).woken,0);
 // The panel: pause, edit, show, archive.
 const no=stopped.wolves.find(q=>q.slug==="fenrir").no,row=async()=>(await s.admin("list")).wolves.find(q=>q.no===no);
 await s.admin("status",{no,status:"paused"});assert.equal((await row()).status,"paused");await s.admin("edit",{no,patch:{name:"Фенрир Младший",aggression:12,nature:"farmer"}});const e=await row();assert.deepEqual([e.name,e.aggression,e.nature],["Фенрир Младший",12,"farmer"]);
 for(const kind of ["log","battles","bag","foes"])assert.equal((await s.admin("view",{no,kind})).kind,kind);
 assert.equal((await s.admin("create",{wolf:{name:"Лишний",form:"black",nature:"farmer",aggression:5,caution:5,focus:"economy",schedule:{wakes:3}}})).error,"npc_limit");
 await s.admin("status",{no,status:"archived"});assert.equal((await s.admin("list")).stats.total,9);assert.equal((await s.admin("create",{wolf:{name:"Скьёльд",form:"black",nature:"farmer",aggression:5,caution:5,focus:"economy",pack:"grey",schedule:{wakes:3}}})).stats.total,10);
 await s.admin("status",{no:null,status:"paused"});assert.equal((await s.admin("list")).stats.active,0);
 // The diary forgets, the raids of the last two days stay.
 await sql.unsafe("insert into clan_empire.npc_attack_limits(id,account_id,target_id,real) values(gen_random_uuid(),$1,$2,true)",[rag.account_id,man.id]);await sql.unsafe("update clan_empire.npc_action_logs set at=at-interval '15 days'");assert.ok(await s.store.clean(14)>0);assert.equal((await sql.unsafe("select count(*)::int as n from clan_empire.npc_action_logs"))[0].n,0);assert.ok((await sql.unsafe("select count(*)::int as n from clan_empire.npc_attack_limits"))[0].n>0);
 assert.equal(w.reports,undefined);assert.equal(await auditRenderRuntime(w.runtime,{requireTls:false}),true);
 console.log("PASS the stop is immediate, the panel edits, pauses and archives, old notes go and the limits stay.");
}finally{await w.close();}
