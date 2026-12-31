import test from "node:test";
import assert from "node:assert/strict";
import {ROSTER,NUMBERS,NATURES,FOCUS,isNpcSubject,newWolf,npcSettings,settingsPatch,wolfPatch} from "./settings.mjs";
import {angerNow,defeats,learn,levelOfAnger,LEVELS} from "./memory.mjs";
import {huntMove,pauseFor,phaseOf} from "./brain.mjs";
import {WHY,createAttackGuard,might} from "./guard.mjs";
import {createNpcScheduler} from "./scheduler.mjs";
import {createNpcAdmin} from "./admin.mjs";
import {allowedNickname} from "../nickname.mjs";
import {newLair} from "../lair/rules.mjs";
import {emptyArmy} from "../lair/army.mjs";
const HOUR=3600000,NOW=Date.UTC(2027,0,10,12);
test("off and only watching unless the owner says otherwise",()=>{
 const s=npcSettings();
 assert.deepEqual([s.enabled,s.dryRun,s.attackPlayers,s.attackNpc,s.initial,s.most,s.minMinutes,s.maxMinutes,s.tick,s.batch,s.newbieHours,s.attacks,s.targetAttacks,s.minPower,s.maxPower,s.logDays],[false,true,false,true,10,10,5,15,30,3,72,3,1,80,120,14]);
 for(const bad of [{enabled:"true"},{dryRun:0},{newbieHours:1},{attacks:99},{unknown:1}]){const [k]=Object.keys(bad);assert.equal(npcSettings(bad)[k],npcSettings()[k]);assert.equal(settingsPatch(bad),null);}
 for(const bad of [null,[],{},"x"])assert.equal(settingsPatch(bad),null);
 assert.equal(npcSettings({minMinutes:20,maxMinutes:10}).maxMinutes,20);
 assert.deepEqual(settingsPatch({enabled:true,attacks:2}),{enabled:true,attacks:2});assert.equal(NUMBERS.newbieHours[1],72);
});
test("ten different wolves with a mark nobody else may use",()=>{
 assert.equal(ROSTER.length,10);assert.equal(new Set(ROSTER.map(w=>w.slug)).size,10);
 assert.deepEqual(ROSTER.map(w=>w.aggression),[90,85,15,10,20,20,65,30,25,70]);
 for(const w of ROSTER){const made=newWolf(w,60000);assert.ok(made,w.slug);assert.match(made.name,/^NPC /);assert.ok([...made.name].length<=32);assert.ok(NATURES[w.nature]&&FOCUS.includes(w.focus));}
 for(const name of ["NPC Рагнар","npc","НПС Волк","N.P.C","NPC1 Волк","нРс"])assert.equal(allowedNickname(name),false,name);
 for(const name of ["Рагнар","Инспектор","Ann"])assert.equal(allowedNickname(name),true,name);
 for(const bad of [{aggression:101},{nature:"god"},{name:"NPC x"},{gold:5},{status:"active"},{schedule:{wakes:24}},{}])assert.equal(wolfPatch(bad),null);
 assert.equal(isNpcSubject("4503599627369001"),true);for(const s of ["4503599627369000","123456789","9007199254740991",4503599627369001,"4503599627370496"])assert.equal(isNpcSubject(s),false);
});
test("the day of a wolf has five kinds of hours and no two wolves share a clock",()=>{
 const s=npcSettings(),seen=new Set();
 for(let h=0;h<24;h++)seen.add(phaseOf(ROSTER[0],s,NOW+h*HOUR).mode);
 assert.deepEqual([...seen].sort(),["active","normal","reduced","rest"]);
 const rest=Array.from({length:240},(_,i)=>phaseOf(ROSTER[0],s,NOW+i*HOUR/10)).filter(p=>p.mode==="rest");assert.ok(rest.length>70&&rest.length<90);assert.ok(rest.every(p=>p.until>NOW));
 assert.equal(new Set(ROSTER.map(w=>JSON.stringify([w.schedule,phaseOf(w,s,NOW)]))).size,10);
 for(const r of [0,.5,.999]){const p=pauseFor("active",s,()=>r);assert.ok(p>=5*60000&&p<=15*60000);assert.ok(pauseFor("reduced",s,()=>r)>p);}
 assert.ok(pauseFor("rest",s,()=>0,{until:NOW+5*HOUR,now:NOW})===5*HOUR);
 assert.ok(pauseFor("waiting",s,()=>0,{ready:NOW+20*HOUR,now:NOW})<=HOUR);
});
test("memory: every battle is learned once, anger grows, cools and has five names",()=>{
 const log=[{at:NOW-HOUR,name:"Foe",in:true,won:true,gold:50,wood:30,hurt:2},{at:NOW-2*HOUR,name:"Foe",won:false,gold:0,wood:0,hurt:3},{at:NOW-3*HOUR,name:"Twin",in:true,won:false,gold:0,wood:0,hurt:0}];
 const one=learn(log,0,{Foe:"f"},[],NOW);assert.equal(one.news.length,3);assert.equal(one.rows.length,1);
 assert.deepEqual([one.rows[0].attacked,one.rows[0].attacks,one.rows[0].wins,one.rows[0].losses,one.rows[0].gold,one.rows[0].outcome],[1,1,0,2,50,"defense_lost"]);
 assert.equal(learn(log,one.seen,{Foe:"f"},[],NOW).news.length,0);assert.equal(defeats(log,NOW),2);assert.equal(defeats(log,NOW+30*HOUR),0);
 let known=[],levels=[];for(let i=1;i<=6;i++){const {rows}=learn([{at:NOW+i,name:"Foe",in:true,won:true,gold:100,wood:0,hurt:0}],NOW,{Foe:"f"},known,NOW+i);known=[{id:"f",hostility:rows[0].hostility,at:NOW+i}];levels.push(levelOfAnger(rows[0].hostility));}
 assert.deepEqual(levels,[1,2,3,4,4,4]);assert.equal(LEVELS[4][1],"Кровный враг");
 assert.ok(angerNow({hostility:90,at:NOW},NOW+5*24*HOUR)<60);assert.equal(angerNow({hostility:90,at:NOW},NOW+30*24*HOUR),0);
});
test("the gate knows both lairs and answers with one word",async()=>{
 const lair=(k=1)=>{const s={...newLair(NOW),army:emptyArmy()};s.levels.barracks=2;s.army.units.fang=10*k;s.map={home:5,moved:false,day:null,used:[]};return s;},side=(o={},k)=>({key:"k",state:lair(k),xp:5000,base:100,max:100,worn:[],npc:false,since:NOW-100*HOUR,...o}),s=npcSettings({attackPlayers:true});
 const ask=async(foe,set=s)=>(await createAttackGuard({store:{match:async()=>({own:side({npc:true,pack:"black"}),foe})},now:()=>NOW}).look({id:"me",pack:"black"},5,set)).why??"ok";
 assert.equal(await ask(side()),"ok");assert.equal(await ask(null),"gone");assert.equal(await ask(side(),npcSettings()),"players");
 assert.equal(await ask(side({since:NOW-71*HOUR})),"newbie");assert.equal(await ask(side({npc:true,pack:"black"})),"pack");assert.equal(await ask(side({npc:true,pack:"red"})),"ok");
 const shield=side();shield.state.map.shield=NOW+HOUR;assert.equal(await ask(shield),"shield");
 for(const k of [0,4])assert.equal(await ask(side({},k)),"power");
 assert.ok(might(side({},2),NOW)>might(side(),NOW));for(const w of Object.values(WHY))assert.ok(w.length>3);
});
test("one timer, small portions, one failure stops nobody, a stop is at once",async()=>{
 let on=true,timers=0,most=0,now=0;const woken=[],asked=[];
 const store={settings:async()=>({enabled:on,batch:3}),due:async(l,n)=>{asked.push(n);return [1,2,3].map(no=>({no}));},clean:async()=>0};
 const s=createNpcScheduler({store,clock:()=>now,report:()=>{},later:()=>{timers++;return timers;},cancel(){},live:async w=>{most++;assert.equal(most,1);await new Promise(r=>setTimeout(r,2));most--;woken.push(w.no);if(w.no===1)throw Error("x");if(w.no===2&&asked.length===2)s.halt();}});
 await Promise.all([s.once(),s.once()]);assert.deepEqual(woken,[1,2,3]);assert.deepEqual(asked,[3]);
 await s.once();assert.deepEqual(woken.slice(3),[1,2]);await s.once();assert.equal(woken.length,5);
 s.start();s.start();assert.equal(timers,1);on=false;s.soon();await s.once();assert.equal(woken.length,5);await s.stop();
});
test("only an owner may ask, and only for things that exist",async()=>{
 const calls=[],store=new Proxy({},{get:(_,k)=>async(...a)=>{calls.push(k);return k==="settings"?{}:k==="list"?{now:NOW,players:1,wolves:[],raids:0,day:{acts:0,dry:0,errors:0,ms:0,won:0,lost:0}}:k==="edit"?1:k==="create"?{no:1}:[];}});
 const a=createNpcAdmin({store,admins:["7"]}),act=(action,data={},who="7")=>a.act(who,{action,data:JSON.stringify(data)});
 for(const action of ["list","save","stop","create","edit","status","view"])await assert.rejects(act(action,{},"8"),/npc_forbidden/);
 assert.deepEqual(calls,[]);
 for(const [x,d] of [["save",{patch:{enabled:"yes"}}],["save",{patch:{gold:1}}],["edit",{no:1,patch:{gold:9}}],["edit",{no:"1",patch:{caution:9}}],["status",{no:null,status:"archived"}],["status",{no:1,status:"king"}],["view",{no:1,kind:"token"}],["constructor",{}],["drop",{}],["create",{wolf:{name:"x"}}]])await assert.rejects(act(x,d),/invalid_request/,x);
 await assert.rejects(a.act("7",{action:"list",data:"["}),/invalid_request/);
 assert.equal((await act("create")).stats.total,0);assert.equal(calls.filter(c=>c==="create").length,10);
});
test("the hunter answers every announced move with a real one",()=>{
 const run=(f,health=100)=>huntMove({phase:"fight",health,maxHealth:100,fight:{traps:1,intent:"bite",...f}}).arg;
 assert.equal(run({}, 10),"retreat");assert.equal(run({intent:"charge"}),"guard");assert.equal(run({intent:"crush"}),"dodge");assert.equal(run({intent:"rest"}),"power");assert.equal(run({intent:null}),"strike");
 assert.deepEqual(huntMove({phase:"scene",choices:[70,65,100]}),{action:"choose",arg:"2"});
});
