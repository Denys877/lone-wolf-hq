import test from "node:test";import assert from "node:assert/strict";
import {hallText,siegeText,comingText,createAlarm,createPost,resultText} from "./alarm.mjs";
import {newLair,cleanLair,lairView,BELLS} from "./lair/rules.mjs";
import {emptyArmy} from "./lair/army.mjs";import {newHome} from "./lair/map.mjs";
import {fortWorld,newsOf,settleForts} from "./lair/forts.mjs";
import {createLairService} from "./lair/service.mjs";import {DEFAULT_RULES} from "./rules.mjs";
import {STRIKE,canLive,SIZE} from "../../release/clan-empire-preview/map-world.mjs";
const T=1800000000000,key="11111111-1111-4111-8111-111111111111",id="22222222-2222-4222-8222-222222222222";
const cells=[];for(let c=SIZE*3+3;cells.length<2;c+=6)if(canLive(c))cells.push(c);
const lair=(n,units={})=>({...newLair(T),levels:{den:5,sawmill:1,store:1,barracks:5},map:newHome(cells[n]),army:{...emptyArmy(),units:{scout:0,guard:0,fang:0,...units}}});
test("messages exist in every language and count the time",()=>{
 for(const l of BELLS){assert.match(comingText(l,"Клык",71*60000),/Клык.*1.*11/s);assert.notEqual(resultText(l,"К",true),resultText(l,"К",false));}
 assert.match(comingText("ru","A",1),/1 мин/);
});
test("the bot writes to a private chat with a button of the game, asks again after silence and gives up on a refusal",async()=>{
 const seen=[],run=async answers=>{seen.length=0;const post=createPost({botToken:"1:x",url:"https://game.example/",wait:async()=>{},fetchImpl:async(u,o)=>{seen.push([u,JSON.parse(o.body)]);const a=answers.shift();if(!a)throw Error("net");return new Response("{}",{status:a});}});return post("55","ru","Hi");};
 assert.equal(await run([200]),true);assert.equal(seen[0][1].chat_id,55);assert.equal(seen[0][1].parse_mode,undefined);assert.equal(seen[0][1].reply_markup.inline_keyboard[0][0].web_app.url,"https://game.example/");
 assert.equal(await run([0,429,200]),true);assert.equal(seen.length,3);assert.equal(await run([403]),false);assert.equal(seen.length,1);assert.equal(await run([500,500,500,200]),false);assert.equal(seen.length,3);
});
const service=(me,rival,tell)=>{let saved=me;const tx={lockCharacter:()=>({state:{totalXp:0,health:100,healthAt:T,energy:100,energyAt:T},rules:DEFAULT_RULES}),readLair:()=>saved,serverTime:()=>T,readStrikes:()=>[],saveLair:v=>{saved=JSON.parse(JSON.stringify(v));},saveState(){},readEquipmentBonuses:()=>({strength:0,defense:0,endurance:0}),
 lockTarget:()=>({row:{key,name:"B",den:5,build:null,home:rival.map.home},strikes:[]}),lockRival:()=>({state:rival,strikes:[]})};
 const act=createLairService({verifySession:()=>({provider:"telegram",subject:"77"}),store:{transaction:(_,f)=>f(tx)},random:()=>0,tell});return {act:(command,requestId=id)=>act({proof:"x",requestId,command}),saved:()=>saved};};
test("the player turns the messages on and off; the page learns the language only",async()=>{
 const s=service(lair(0),lair(1));assert.equal(lairView(s.saved(),T).bell,"");
 assert.deepEqual(await s.act("bell:uk"),{command:"bell:uk",bell:"uk"});assert.deepEqual(s.saved().bell,{l:"uk",to:"77"});
 const view=lairView(s.saved(),T);assert.equal(view.bell,"uk");assert.ok(!JSON.stringify(view).includes('"77"'));
 await s.act("bell:off",key);assert.equal(s.saved().bell,undefined);
 for(const bad of ["bell:","bell:de","bell:ru:1","bell"])await assert.rejects(s.act(bad),/invalid_request/);
 assert.throws(()=>cleanLair({...lair(0),bell:{l:"ru",to:"x"}}),/invalid_lair_state/);
});
test("a raid tells the server whom to warn, once, and only when the neighbour wants it",async()=>{
 for(const bell of [undefined,{l:"fr",to:"99"}]){
  const told=[],s=service(lair(0,{scout:9}),{...lair(1),...(bell?{bell}:{})},n=>told.push(n)),order="strike:"+cells[1]+":9.0.0";
  const r=await s.act(order);assert.deepEqual(await s.act(order),r);assert.ok(!JSON.stringify(r).includes("99"));
  assert.equal(told.length,bell?1:0);if(bell){assert.equal(told[0].to,"99");assert.equal(told[0].language,"fr");assert.equal(told[0].there,s.saved().army.strike.there);}
 }
});
test("the result comes after the battle, once, also when the server has slept",async()=>{
 const sent=[],timers=[],looks=[],alarm=createAlarm({post:async(...a)=>{sent.push(a);},look:async(...a)=>{looks.push(a);},clock:()=>T,after:(f,ms)=>timers.push([f,ms])}),there=T+12*60000;
 alarm.coming({key,to:"99",language:"ru",there,now:T},"Клык","proof","7");assert.match(sent[0][2],/Клык.*12 мин/);assert.equal(timers[0][1],12*60000+STRIKE.fight+3000);
 timers[0][0]();await new Promise(r=>setImmediate(r));assert.deepEqual(looks,[["proof","7"]]);
 const world=(now,x={},roll=0)=>({now,players:[{key:"other"},{key,raid:{state:{...lair(1),bell:{l:"ru",to:"99"},...x},strikes:[{name:"Клык",strike:{v:key,name:"B",home:cells[1],level:5,units:{scout:9,guard:0,fang:0},start:T,there,leave:there+60000,end:there+720000,attack:900,carry:90,roll,plunder:true,gold:0}}]}}]});
 sent.length=0;alarm.seen(world(there+1000));assert.equal(sent.length,0,"the fight goes on");
 alarm.seen(world(there+70000,{bell:undefined}));assert.equal(sent.length,0,"not asked for");
 alarm.seen(world(there+70000));alarm.seen(world(there+75000));assert.equal(sent.length,1);assert.match(sent[0][2],/ограбил/);assert.equal(sent[0][0],"99");
 const fresh=()=>createAlarm({post:async(...a)=>{sent.push(a);},look(){},clock:()=>T});
 fresh().seen(world(there+70000,{},9999));assert.match(sent[1][2],/отбило/);
 fresh().seen(world(there+3000000));fresh().seen(world(there+70000,{map:{...lair(1).map,struck:there}}));fresh().seen(null);assert.equal(sent.length,2,"too old, already seen by the player, no world");
});
test("the whole clan hears of the enemy at the palace and of the end of the battle, each in the own words and once",async()=>{
 const A="a1",B="b1",now=T,sent=[],timers=[],rows=[["p1","11",A],["p2","22",A],["p3","33",A],["q1","44",B],["z","55",null]].map(([key,subject,clan])=>({key,subject,clan}));
 const e={at:T-60000,name:"Тіто",clan:"Moon",won:false,c:B,o:A,foe:"Legion",n:30,a:200,duels:[{name:"W",n:9,d:50,won:false}],left:2,hurt:10,dead:5};
 const raw=told=>({me:null,clan:null,forts:[1,2,3,4].map(id=>({id,state:id>1?{}:{palace:true,clan:A,since:1,paid:T,truce:0,tired:0,squads:[{k:"p1",c:A,n:"W",h:cells[0],u:{scout:0,guard:9,fang:0},a:9,d:50,start:1,there:2,r:5,f:0}],coming:[],gone:[],log:[e],heralds:{p1:"uk",p2:"off"},...(told?{told}:{})}})),
  clans:[{id:A,name:"Legion",crest:1},{id:B,name:"Moon",crest:2}],members:rows.filter(r=>r.clan).map(r=>({k:r.key,c:r.clan,n:r.key}))});
 let row=raw(),claims=0;const claim=async()=>{claims++;const w=settleForts(fortWorld(row),now).world,got=newsOf(w,now,1800000);if(got)row={...row,forts:row.forts.map(f=>f.id===1?{id:1,state:{...f.state,told:e.at}}:f)};return got;};
 const alarm=createAlarm({post:async(...a)=>{sent.push(a);},look:async()=>{},claim,pause:async()=>{},clock:()=>T,after:(f,ms)=>timers.push(ms)});
 const news={palace:A,foe:"Moon",name:"Тіто",there:T+12*60000,now};alarm.siege(news,{rows,forts:settleForts(fortWorld(row),now).world},"proof","44");alarm.siege(news,{rows,forts:settleForts(fortWorld(row),now).world},"proof","44");
 await new Promise(r=>setTimeout(r,5));assert.deepEqual(sent.map(x=>[x[0],x[1]]),[["11","uk"],["33","ru"]]);assert.match(sent[0][2],/Moon.*Тіто.*12 хв/);assert.equal(timers[0],12*60000+3000);sent.length=0;
 const map=()=>({now,players:rows,forts:row});await Promise.all([alarm.hall(map(),"proof"),alarm.hall(map(),"proof")]);await alarm.hall(map(),"proof");
 assert.equal(claims,1);assert.deepEqual(sent.map(x=>x[0]).sort(),["11","33","44"]);assert.match(sent.find(x=>x[0]==="33")[2],/устоял.*2/);assert.match(sent.find(x=>x[0]==="44")[2],/Штурм/);
 for(const l of BELLS){const all=[siegeText(l,"C","N",60000),...[[true,A],[true,B],[false,A],[false,B]].map(([won,clan])=>hallText(l,{...e,won},clan))];assert.equal(new Set(all).size,5);assert.ok(all.every(t=>!t.includes("undefined")&&!t.includes("${")));}
});

test("bot messages show the public name of a world wolf",()=>{
 for(const lang of ["ru","uk","en","fr","zh","ar"]){
  const messages=n=>[comingText(lang,n,30000),resultText(lang,n,true),resultText(lang,n,false),siegeText(lang,"Стая",n,30000)];
  assert.deepEqual(messages("NPC Рагнар"),messages("Рагнар"));
 }
});
