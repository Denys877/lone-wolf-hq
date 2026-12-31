// What the wolves led by the server cost: the same twenty five players with 0, 2, 10 and 25 wolves
// on a disposable local database. Never accepts connection URLs.
import assert from "node:assert/strict";
import {world} from "./npc/fixture.mjs";
import {ROSTER} from "./npc/settings.mjs";
const w=await world({port:Number(process.env.PG_TEST_PORT)}),seconds=Number(process.env.LOAD_SECONDS??11),wait=ms=>new Promise(r=>setTimeout(r,ms));
const q=(a,x)=>a.length?Math.round(a.sort((m,n)=>m-n)[Math.floor((a.length-1)*x)]):0;
try{
 await w.upgrade();const s=w.server();await w.player("83000","Owner");
 const men=[];for(let i=0;i<25;i++){const m=await w.player(String(84001+i),"Man "+i);await s.call(m.token,"lair/act",{command:"found",requestId:w.uuid()});await s.call(m.token,"lair/act",{command:"settle",requestId:w.uuid()});men.push(m);}
 await s.admin("save",{patch:{most:25,enabled:true,dryRun:false}});
 let made=0;const rows=[];
 // The first round only warms the server up.
 for(const target of [0,0,2,10,25]){
  while(made<target){const r=ROSTER[made%ROSTER.length],page=await s.admin("create",{wolf:{name:"Test "+(made+1),nature:r.nature,focus:r.focus,aggression:r.aggression,caution:50,schedule:{wakes:0},pack:made%2?"red":"grey",form:"black"}});assert.ok(!page.error,JSON.stringify(page));made++;}
  await w.owner.unsafe("update clan_empire.npc_profiles set created_at=created_at");
  const times=[],thinking=[],end=Date.now()+seconds*1000,cpu=process.cpuUsage();let bad=0,woken=0;
  await Promise.all([...men.map(async(m,i)=>{
   await wait(i*30);
   for(let n=0;Date.now()<end;n++){
    const t=performance.now(),r=n%4===0?await s.call(m.token,"map/read",{area:"0.0.99.99"}):await s.call(m.token,"snapshot/read-v2");times.push(performance.now()-t);if(r.error)bad++;
    await wait(500+Math.random()*300);
   }
  }),(async()=>{
   // Twenty times faster than in the game: three wolves every second and a half instead of thirty seconds.
   while(target&&Date.now()<end){
    await w.owner.unsafe("update clan_empire.npc_profiles set next_at=clock_timestamp()-interval '1 second'*(1+random()) where lease is null");
    const t=performance.now(),r=await s.pack.once();woken+=r.woken;if(r.woken)thinking.push((performance.now()-t)/r.woken);await wait(Math.max(0,1500-(performance.now()-t)));
   }
  })()]);
  const used=process.cpuUsage(cpu),errors=(await w.owner.unsafe("select count(*)::int as n from clan_empire.npc_action_logs where kind='error'"))[0].n;
  rows.push({wolves:target,requests:times.length,refused:bad,median:q(times,.5),p95:q(times,.95),max:q(times,1),cpuPercent:Math.round((used.user+used.system)/10000/seconds),memoryMb:Math.round(process.memoryUsage().rss/1048576),decisions:woken,msPerDecision:q(thinking,.5),slowest:q(thinking,1),errors});
 }
 for(const r of rows.slice(1))console.log("LOAD "+JSON.stringify(r));
 assert.ok(rows.every(r=>!r.refused&&!r.errors));assert.ok(rows.slice(2).every(r=>r.decisions>10));
 console.log("PASS twenty five players and up to twenty five wolves: no refused request and no failed decision.");
}finally{await w.close();}
