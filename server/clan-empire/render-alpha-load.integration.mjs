// Fifty players on the real gateway and a disposable local database.
// Never accepts connection URLs or remote coordinates.
import assert from "node:assert/strict";
import {createHmac,randomUUID,randomBytes} from "node:crypto";
import {once} from "node:events";
import postgres from "postgres";
import {provisionRenderAlpha} from "./render-alpha-provision.mjs";
import {applyAlphaUpgrade} from "./render-alpha-upgrade.mjs";
import {createRenderAlphaDriver} from "./closed-alpha-driver.mjs";
import {createClosedAlpha} from "./closed-alpha.mjs";
import {createRenderAlphaServer} from "./render-alpha.mjs";
import {createMemoryRateLimiter} from "./memory-rate-limiter.mjs";
import {createBattleProbe,createBossProbe,createWildProbe,createLairProbe,createMapProbe,createStrikeProbe,createWorldBossProbe,createClanProbe,createClanWorkProbe,createClanPerkProbe,createGuardProbe,createFortProbe,createPlayerProbe,createInviteProbe,createInviterProbe,createCircleProbe,createHeroProbe,createFireProbe,createQuestProbe,createYardProbe,createPriceProbe,createRenderAlphaIngress,MAX_TESTERS} from "./render-alpha-runtime.mjs";
import {bossRound} from "../../release/clan-empire-preview/map-world.mjs";
import {createGameEntry} from "../../release/clan-empire-preview/game-entry.mjs";
const port=Number(process.env.PG_TEST_PORT),seconds=Number(process.env.LOAD_SECONDS??25);
if(process.env.GITHUB_ACTIONS!=="true"||!Number.isInteger(port)||port<1||port>65535)throw Error("disposable_ci_only");
const connect=(username,password)=>postgres({host:"127.0.0.1",port,database:"empire_alpha_test",username,password,ssl:false,max:4,prepare:false,onnotice(){}});
const owner=connect("empire_alpha_owner","local-owner-only"),password=randomBytes(32).toString("hex");
const origin="https://fixture.onrender.com",token=randomUUID(),ids=Array.from({length:MAX_TESTERS},(_,i)=>String(12345678901+i));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function proof(id){
 const fields={auth_date:String(Math.floor(Date.now()/1000)),query_id:randomUUID(),user:JSON.stringify({id:Number(id),first_name:"CI"})};
 const check=Object.keys(fields).sort().map(k=>k+"="+fields[k]).join("\n");
 return new URLSearchParams({...fields,hash:createHmac("sha256",createHmac("sha256","WebAppData").update(token).digest()).update(check).digest("hex")}).toString();
}
let runtime,server;
try{
 await provisionRenderAlpha({sql:owner,runtimePassword:password,confirmed:true});
 runtime=connect("render_alpha_login",password);
 await applyAlphaUpgrade(owner);
 const driver=createRenderAlphaDriver({sql:runtime,loginRole:"render_alpha_login",database:"empire_alpha_test"});
 const start=async()=>{
  const handle=createClosedAlpha({enabled:true,botToken:token,origin,...driver,rateSecret:randomBytes(32).toString("hex"),rateLimit:createMemoryRateLimiter(),extended:true,allowSubject:s=>ids.includes(s),
   salesAvailable:async()=>true,battlesAvailable:createBattleProbe(runtime),bossesAvailable:createBossProbe(runtime),wildsAvailable:createWildProbe(runtime),lairsAvailable:createLairProbe(runtime),mapAvailable:createMapProbe(runtime),strikesAvailable:createStrikeProbe(runtime),worldBossAvailable:createWorldBossProbe(runtime),clansAvailable:createClanProbe(runtime),clanWorkAvailable:createClanWorkProbe(runtime),clanPerksAvailable:createClanPerkProbe(runtime),guardsAvailable:createGuardProbe(runtime),fortsAvailable:createFortProbe(runtime),playersAvailable:createPlayerProbe(runtime),invitesAvailable:createInviteProbe(runtime),inviterAvailable:createInviterProbe(runtime),circlesAvailable:createCircleProbe(runtime),heroAvailable:createHeroProbe(runtime),fireAvailable:createFireProbe(runtime),questsAvailable:createQuestProbe(runtime),yardsAvailable:createYardProbe(runtime),pricesAvailable:createPriceProbe(runtime)});
  const s=createRenderAlphaServer({enabled:true,origin,handle:createRenderAlphaIngress({handle,origin,botToken:token,allowSubject:x=>ids.includes(x),roleQuery:driver.roleQuery}),deriveRateKey:()=>"authenticated-ingress"});
  s.listen(0,"127.0.0.1");await once(s,"listening");return s;
 };
 server=await start();
 const times=[],bad=new Map();
 const fetchImpl=async(url,o)=>{
  const t=performance.now(),r=await fetch("http://127.0.0.1:"+server.address().port+new URL(url).pathname,{...o,headers:{...o.headers,origin}});
  times.push(performance.now()-t);
  if(!r.ok){const k=new URL(url).pathname+" "+r.status;bad.set(k,(bad.get(k)??0)+1);}
  return r;
 };
 // Everybody signs up at the same moment: the worst case after an announcement.
 const players=await Promise.all(ids.map(async(id,i)=>{
  const e=createGameEntry({apiOrigin:origin,getTelegramProof:()=>proof(id),enableV04:true,enableTraining:true,enableAtomicSnapshotV2:true,onState(){},fetchImpl});
  await e.enter();await e.register("Player "+(i+1),i%2?"black":"silver");
  assert.equal(e.getState().phase,"ready",JSON.stringify(e.getState()));await e.readSnapshot();
  await e.v04.lair("found",randomUUID());await e.v04.lair("settle",randomUUID());return e;
 }));
 console.log("PASS "+players.length+" simultaneous registrations.");
 // A restart empties the server's memory while every game stays open.
 server.close();server.closeAllConnections();server=await start();
 await Promise.all(players.map(p=>p.readSnapshot()));
 console.log("PASS all sessions survive a server restart at once.");
 const setup=times.splice(0),end=Date.now()+seconds*1000;let trained=0;
 await Promise.all(players.map(async(p,i)=>{
  await wait(i*60);
  for(let n=0;Date.now()<end;n++){
   if(n<4){await p.training.train(randomUUID());trained++;}
   await p.readSnapshot();if(n%8===0)await p.v04.online();if(n%4===0)await p.v04.map("0.0.99.99");
   await wait(2500+Math.random()*2000);
  }
 }));
 const online=(await players[0].v04.online()).online;
 const q=(a,x)=>Math.round(a.sort((m,n)=>m-n)[Math.floor((a.length-1)*x)]);
 console.log(JSON.stringify({players:players.length,online,requestsPerMinute:Math.round(times.length*60/seconds),median:q(times,.5),p95:q(times,.95),max:q(times,1),startMax:q(setup,1),errors:Object.fromEntries(bad)}));
 assert.equal(online,ids.length);assert.equal(bad.size,0);
 const homes=(await players[0].v04.map("0.0.99.99:all")).homes;assert.equal(new Set(homes).size,ids.length);
 const [row]=await owner.unsafe("select count(*)::int as n from clan_empire.training_receipts");
 assert.equal(row.n,trained);
 console.log("PASS "+trained+" rewards saved exactly once, no refused request.");
 // Everybody raids the next player in a ring, then all squads come home at once.
 await owner.unsafe("update clan_empire.characters set energy=100,energy_at=clock_timestamp(),lair_state=jsonb_set(jsonb_set(jsonb_set(lair_state,'{levels}','{\"den\":4,\"sawmill\":1,\"store\":4,\"barracks\":5}'),'{wood}','1200'),'{army}','{\"units\":{\"scout\":0,\"guard\":3,\"fang\":30},\"train\":null,\"raid\":null,\"hurt\":[],\"leaders\":{}}')");
 times.length=0;const own=await Promise.all(players.map(async p=>(await p.readSnapshot()).lair.map.home));
 await Promise.all(players.map((p,i)=>p.v04.lair(`strike:${own[(i+1)%own.length]}:0.0.30`,randomUUID())));
 const at=Date.now()-1000;await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(jsonb_set(jsonb_set(jsonb_set(lair_state,'{army,strike,start}','1'),'{army,strike,there}',to_jsonb($1::bigint)),'{army,strike,leave}',to_jsonb($1::bigint)),'{army,strike,end}',to_jsonb($1::bigint))",[at]);
 const back=await Promise.all(players.map(p=>p.v04.lair("regroup",randomUUID())));
 const logs=await Promise.all(players.map(async p=>(await p.readSnapshot()).lair.map.log));
 back.forEach((r,i)=>{const hit=logs[(i+1)%logs.length].filter(e=>e.in);assert.equal(hit.length,1);assert.deepEqual([hit[0].won,hit[0].wood],[r.won,r.loot.wood]);});
 assert.equal(bad.size,0,JSON.stringify([...bad]));
 console.log("PASS "+back.length+" raids in a ring counted once on both sides, slowest answer "+Math.round(Math.max(...times))+" ms.");
 // Fifty hunters of the last round collect together.
 const last=bossRound(Date.now()-48*3600000);
 await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(lair_state,'{map,boss}',$1::text::jsonb)",[JSON.stringify({n:last.n,hits:[[last.from+1,300]],paid:false})]);
 times.length=0;const won=await Promise.all(players.map(p=>p.v04.lair("trophy:"+last.n,randomUUID())));
 assert.ok(won.every(r=>r.stage===4));assert.equal(bad.size,0,JSON.stringify([...bad]));
 console.log("PASS "+won.length+" boss rewards at once, slowest answer "+Math.round(Math.max(...times))+" ms.");
 // Three clans fill up at once: everybody asks, the leaders answer together.
 await owner.unsafe("update clan_empire.characters set lair_state=jsonb_set(lair_state,'{levels,den}','4')");await owner.unsafe("update clan_empire.wallets set gold=gold+1000,crystals=crystals+3");
 times.length=0;const chiefs=players.slice(0,3),pack=players.slice(3);
 await Promise.all(chiefs.map((p,i)=>p.v04.lair(`clan-found:${i+1}:3:Стая ${i+1}`,randomUUID())));
 const signs=(await chiefs[0].v04.clan()).clans;await Promise.all(pack.map((p,i)=>p.v04.lair("clan-ask:"+signs[i%3].id,randomUUID())));
 await Promise.all(chiefs.map(async p=>{for(const o of (await p.v04.clan()).mine.asks)await p.v04.lair("clan-take:"+o.key,randomUUID());}));
 const pages=await Promise.all(players.map(p=>p.v04.clan()));await Promise.all(players.map(p=>p.v04.lair("clan-give:10.0",randomUUID())));
 assert.ok(pages.every(p=>p.mine));const sums=(await owner.unsafe("select sum(gold)::int g,(select count(*)::int from clan_empire.clan_members) n from clan_empire.clans"))[0];
 assert.deepEqual(sums,{g:10*players.length,n:players.length});assert.equal(bad.size,0,JSON.stringify([...bad]));
 console.log("PASS "+players.length+" wolves in three clans, slowest answer "+Math.round(Math.max(...times))+" ms.");
}finally{server?.close();server?.closeAllConnections();await runtime?.end({timeout:5});await owner.end({timeout:5});}
