// A full district on the real gateway and a disposable local database: a
// thousand registered players, 100 and then 250 of them in the game at once,
// and everybody doing the same thing at the same moment. The server runs in its
// own process, so its processor time and memory are measured alone.
// Never accepts connection URLs or remote coordinates.
import assert from "node:assert/strict";
import {createHash,randomBytes,randomUUID} from "node:crypto";
import {once} from "node:events";
import {fork} from "node:child_process";
import {fileURLToPath} from "node:url";
import postgres from "postgres";
import {provisionRenderAlpha} from "./render-alpha-provision.mjs";
import {applyAlphaUpgrade} from "./render-alpha-upgrade.mjs";
import {createRenderAlphaDriver} from "./closed-alpha-driver.mjs";
import {createClosedAlpha} from "./closed-alpha.mjs";
import {createRenderAlphaServer} from "./render-alpha.mjs";
import {createMemoryRateLimiter} from "./memory-rate-limiter.mjs";
import * as probes from "./render-alpha-runtime.mjs";
import {newLair} from "./lair/rules.mjs";
import {newHome} from "./lair/map.mjs";
import {emptyArmy} from "./lair/army.mjs";
import {homeClash} from "../../release/clan-empire-preview/map-rules.mjs";
import {CAPACITY,SIZE,at,canLive,crowdOf,goneAt,near,pickHome,placesAt,tooClose} from "../../release/clan-empire-preview/map-world.mjs";
const port=Number(process.env.PG_TEST_PORT),seconds=Number(process.env.LOAD_SECONDS??15);
if(process.env.GITHUB_ACTIONS!=="true"||!Number.isInteger(port)||port<1||port>65535)throw Error("disposable_ci_only");
const connect=(username,password,max=4)=>postgres({host:"127.0.0.1",port,database:"empire_alpha_test",username,password,ssl:false,max,prepare:false,onnotice(){}});
const origin="https://fixture.onrender.com",first=70000,known=s=>Number(s)>=first&&Number(s)<first+CAPACITY,wait=ms=>new Promise(r=>setTimeout(r,ms)),hash=s=>createHash("sha256").update(s).digest("hex");
async function serve(){
 // Exactly the pool, the limits and the services of the Render alpha.
 const runtime=connect("render_alpha_login",process.env.LOAD_PASSWORD),driver=createRenderAlphaDriver({sql:runtime,loginRole:"render_alpha_login",database:"empire_alpha_test"}),p=n=>probes["create"+n+"Probe"](runtime);
 const handle=createClosedAlpha({enabled:true,botToken:"fixture",origin,...driver,rateSecret:randomBytes(32).toString("hex"),rateLimit:createMemoryRateLimiter(),extended:true,allowSubject:known,salesAvailable:async()=>true,
  battlesAvailable:p("Battle"),bossesAvailable:p("Boss"),wildsAvailable:p("Wild"),lairsAvailable:p("Lair"),mapAvailable:p("Map"),strikesAvailable:p("Strike"),worldBossAvailable:p("WorldBoss"),clansAvailable:p("Clan"),clanWorkAvailable:p("ClanWork"),clanPerksAvailable:p("ClanPerk"),guardsAvailable:p("Guard"),fortsAvailable:p("Fort"),playersAvailable:p("Player"),invitesAvailable:p("Invite"),inviterAvailable:p("Inviter"),circlesAvailable:p("Circle"),heroAvailable:p("Hero"),fireAvailable:p("Fire"),questsAvailable:p("Quest"),yardsAvailable:p("Yard"),pricesAvailable:p("Price")});
 const server=createRenderAlphaServer({enabled:true,origin,handle:probes.createRenderAlphaIngress({handle,origin,botToken:"fixture",allowSubject:known,roleQuery:driver.roleQuery}),deriveRateKey:()=>"authenticated-ingress"});
 server.listen(0,"127.0.0.1");await once(server,"listening");let cpu=process.cpuUsage();
 process.on("message",()=>{const used=process.cpuUsage(cpu);cpu=process.cpuUsage();global.gc?.();process.send({cpu:(used.user+used.system)/1000,memory:Math.round(process.memoryUsage().rss/1048576),heap:Math.round(process.memoryUsage().heapUsed/1048576)});});
 process.send({port:server.address().port});
}
async function play(){
 const owner=connect("empire_alpha_owner","local-owner-only"),password=randomBytes(32).toString("hex");let child;
 try{
  await provisionRenderAlpha({sql:owner,runtimePassword:password,confirmed:true});await applyAlphaUpgrade(owner);
  let seed=9;const random=()=>(seed=seed*48271%2147483647)/2147483647,homes=[],now=Date.now();
  while(homes.length<CAPACITY)homes.push(pickHome(homes,random));
  const tokens=homes.map(()=>randomBytes(32).toString("base64url"));
  await owner.unsafe("select clan_empire.register_verified_identity('telegram',($1::int+i)::text,'Wolf '||i,'black') from generate_series(0,999) i",[first]);
  const ids=(await owner.unsafe("select account_id as id from clan_empire.identities where provider='telegram' order by subject::bigint")).map(r=>r.id);assert.equal(ids.length,CAPACITY);
  const rows=homes.map((home,i)=>({id:ids[i],token:hash(tokens[i]),proof:hash("proof"+i),subject:String(first+i),clan:Math.floor(i/20),state:{...newLair(now-1e7),wood:2000,levels:{den:5,sawmill:5,store:5,barracks:5,wall:1},army:{...emptyArmy(),units:{scout:30,guard:30,fang:30}},map:newHome(home)}}));
  await owner.unsafe("create temp table load(r jsonb)").catch(()=>{});
  const put=(q)=>owner.unsafe("with r as (select x from jsonb_array_elements($1::text::jsonb) x) "+q,[JSON.stringify(rows)]);
  await put("update clan_empire.characters c set lair_state=x->'state',energy=100,energy_at=clock_timestamp() from r where c.account_id=(x->>'id')::uuid");
  await put("insert into clan_empire.wallets(account_id,gold,crystals) select (x->>'id')::uuid,5000,50 from r on conflict(account_id) do update set gold=5000,crystals=50");
  await put("insert into clan_empire.telegram_sessions(token_hash,proof_hash,subject,issued_at,expires_at) select x->>'token',x->>'proof',x->>'subject',t,t+interval '8 hours' from r,(select clock_timestamp() as t) n");
  // Fifty clans of twenty.
  await owner.unsafe("insert into clan_empire.clans(name,name_key,crest) select 'Стая '||i,'стая'||i,1+i%8 from generate_series(0,49) i");
  await put("insert into clan_empire.clan_members(account_id,clan_id,role) select (x->>'id')::uuid,c.id,case when ((x->>'subject')::int-"+first+")%20=0 then 'leader' else 'member' end from r join clan_empire.clans c on c.name_key='стая'||(x->>'clan')");
  await owner.unsafe("analyze");
  child=fork(fileURLToPath(import.meta.url),["serve"],{execArgv:["--expose-gc","--max-old-space-size=400"],env:{...process.env,LOAD_PASSWORD:password}});
  const [{port:http}]=await once(child,"message"),usage=async()=>{child.send("usage");return (await once(child,"message"))[0];};
  let times=[],bad=new Map(),bytes=0;
  const call=async(i,path,body={})=>{
   const t=performance.now(),r=await fetch("http://127.0.0.1:"+http+"/v1/"+path,{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({...body,proof:tokens[i]})}),text=await r.text(),data=JSON.parse(text);
   times.push([path,performance.now()-t]);if(path==="map/read")bytes=Math.max(bytes,text.length);
   if(!r.ok){const k=path+" "+r.status+" "+data.error;bad.set(k,(bad.get(k)??0)+1);return {error:data.error};}
   return data;
  };
  const q=(list,x)=>Math.round(list.sort((a,b)=>a-b)[Math.floor((list.length-1)*x)]??0);
  const report=async(title,span,extra={})=>{
   const u=await usage(),all=times.map(t=>t[1]),maps=times.filter(t=>t[0]==="map/read").map(t=>t[1]);
   console.log(JSON.stringify({title,requests:all.length,perMinute:Math.round(all.length*60000/span),median:q(all,.5),p95:q(all,.95),max:q(all,1),mapMedian:q(maps,.5),mapP95:q(maps,.95),serverCpuMsPerRequest:Math.round(u.cpu/all.length*10)/10,serverMemoryMb:u.memory,heapMb:u.heap,refused:Object.fromEntries(bad),...extra}));
   times=[];bad=new Map();return u;
  };
  const together=async(title,list,work)=>{const t=performance.now(),out=await Promise.all(list.map(work));return {out,span:performance.now()-t,done:async(extra)=>report(title,performance.now()-t,extra)};};
  const order=(i,command)=>call(i,"lair/act",{command,requestId:randomUUID()}),area=(i,all)=>{const {x,y}=at(homes[i]);return [Math.max(0,x-15),Math.max(0,y-20),Math.min(SIZE-1,x+15),Math.min(SIZE-1,y+20)].join(".")+(all?":all":"");};
  const everyone=n=>Array.from({length:n},(_,i)=>i*Math.floor(CAPACITY/n));
  await usage();let calm=null;
  // What an open map asks for: the map every 20 seconds or when it is moved, the camp now and then.
  for(const n of [100,250]){
   const from=performance.now(),end=from+seconds*1000;
   await Promise.all(everyone(n).map(async(i,k)=>{
    await wait(k*seconds*300/n);
    for(let turn=0;performance.now()<end;turn++){
     const m=await call(i,"map/read",{area:area(i,turn===0)});if(turn===0&&!m.error)assert.equal(m.map.homes.length,CAPACITY);
     if(turn%2===0)await call(i,"snapshot/read-v2");
     await wait(4000+Math.random()*2000);
    }
   }));
   const u=await report(n+" players at once",performance.now()-from,{largestMapAnswerKb:Math.round(bytes/1024)});calm??=u;assert.equal(bad.size,0);
  }
  // 250 squads leave together, every fifth for a place somebody else also wants.
  const places=placesAt(Date.now(),crowdOf(homes)).filter(p=>["mine","wood"].includes(p.kind)&&goneAt(p.id)>Date.now()+600000),group=everyone(250),wish=new Map();
  for(const [k,i] of group.entries())wish.set(i,k%5===4?wish.get(group[k-1]):places.filter(p=>![...wish.values()].includes(p.id)).sort((a,b)=>near(a.cell,homes[i])-near(b.cell,homes[i]))[0].id);
  const start=await together("250 squads leave at once",group,i=>order(i,`march:${wish.get(i)}:10.0.0`));
  const sent=group.filter((i,k)=>!start.out[k].error);assert.equal(sent.length,200,"one squad for one place");assert.ok(start.out.every(r=>!r.error||r.error==="place_taken"));await start.done();
  // They all come home in one minute: gathering at the same time pays each of them once.
  await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(jsonb_set(lair_state,'{army,march,start}','1'),'{army,march,end}','2') where lair_state#>'{army,march,end}' is not null");
  const back=await together("200 squads gather their loot at once",sent.flatMap(i=>[i,i]),i=>order(i,"collect"));assert.equal(back.out.filter(r=>!r.error).length,sent.length,"paid once for two devices");await back.done();
  // A hundred lairs move to forty free cells.
  const free=[];for(let c=0;free.length<40;c+=17)if(canLive(c)&&!homeClash(c)&&!tooClose(c,homes)&&!tooClose(c,free))free.push(c);
  const movers=everyone(100).map(i=>i+1),crystals=async()=>Number((await owner.unsafe("select sum(crystals)::text as n from clan_empire.wallets"))[0].n),rich=await crystals();
  const move=await together("100 lairs move at once to 40 cells",movers,(i,k)=>order(i,"move:"+free[movers.indexOf(i)%40]));assert.equal(move.out.filter(r=>!r.error).length,40);assert.ok(move.out.every(r=>!r.error||r.error==="cell_taken"),JSON.stringify([...bad]));assert.equal(await crystals(),rich);await move.done();
  const settled=(await owner.unsafe("select (lair_state#>>'{map,home}')::int as h from clan_empire.characters")).map(r=>r.h);assert.equal(new Set(settled).size,CAPACITY);for(const [i,h] of settled.entries())assert.ok(!tooClose(h,settled.filter((_,j)=>j!==i)));
  // A hundred wolves of five clans go for one stronghold.
  const army=[...Array(100).keys()].map(i=>200+i),siege=await together("100 squads for one stronghold",army,i=>order(i,"fort-send:1:0.10.10"));assert.ok(siege.out.filter(r=>!r.error).length>=20,JSON.stringify([...bad]));await siege.done({joined:siege.out.filter(r=>!r.error).length});
  const ring=await together("100 raids at once",[...Array(100).keys()].map(i=>400+i),i=>order(i,`strike:${settled.length&&homes[i+200]}:0.0.10`));await ring.done({left:ring.out.filter(r=>!r.error).length});
  // Everybody asks for the map again: the memory must not have grown.
  await wait(1000);for(let n=0;n<4;n++)await Promise.all(everyone(250).map(i=>call(i,"map/read",{area:area(i,true)})));const last=await report("a thousand maps in a row",1);
  assert.ok(last.heap<calm.heap+60,"heap "+calm.heap+" -> "+last.heap+" MB");
  console.log("PASS a full district: 1000 lairs, no two on one cell or closer than allowed, one squad for one place, loot and moves paid once.");
 }finally{child?.kill();await owner.end({timeout:5});}
}
await(process.argv[2]==="serve"?serve():play());
