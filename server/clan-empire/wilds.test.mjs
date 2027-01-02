import test from "node:test";
import assert from "node:assert/strict";
import {ANIMALS,INTENTS,TIERS,PLACES,WEATHER,CONDITIONS} from "./wilds/animals.mjs";
import {QUESTS,EVENTS} from "./wilds/quests.mjs";
import {findQuest,choose,fight,settle,sceneOf,danger,hunterRank,rankXp,MOVES} from "./wilds/engine.mjs";
import {createWildService} from "./wilds/service.mjs";
import {hunterView} from "./wilds/view.mjs";
import {DEFAULT_RULES,xpThreshold,progression} from "./rules.mjs";
import {MATERIALS} from "./materials.mjs";
import {loadText} from "../../release/clan-empire-preview/wilds/text.mjs";
import {GIFTS,STORIES,FOLLOWS,PICKS,guestView,guestChoice,isGuestView} from "../../release/clan-empire-preview/guest.mjs";
import {guestText} from "../../release/clan-empire-preview/guest-text.mjs";
import {guestStart} from "../../release/clan-empire-preview/camp-guest.mjs";
import {validateWild,validateHunter,parseWildCommand} from "../../release/clan-empire-preview/wild-client.mjs";

function rng(seed){return()=>{seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296;};}
const words=new Set("open aim trap weak strong fury loot far ambush hurt heal swap duo clear storm peace lost".split(" "));
test("catalogue: 24 animals, 50+ hunts and every reference resolves",()=>{
 assert.equal(Object.keys(ANIMALS).length,24);
 assert.ok(Object.keys(QUESTS).length>=50);
 assert.ok(Object.keys(EVENTS).length>=8);
 const used=new Set();
 for(const [id,a] of Object.entries(ANIMALS)){
  assert.ok(TIERS[a.tier-1],id);
  for(const table of [a.calm,a.hurt])for(const k of Object.keys(table))assert.ok(INTENTS[k],id+" "+k);
  for(const k of Object.keys(a.drops))assert.ok(MATERIALS.includes(k),id+" "+k);
 }
 for(const i of Object.values(INTENTS))if(i.next)assert.ok(INTENTS[i.next]);
 const check=(scene,scenes,where)=>{
  assert.equal(scene.length,3,where);
  for(const c of scene){
   assert.ok(c.chance>0&&c.chance<=1,where);
   if(c.chance<1)assert.ok(c.fail.length||c.ok.length,where);
   for(const w of [...c.ok,...c.fail])if(w.startsWith("go:"))assert.ok(scenes?.[w.slice(3)],where+" "+w);
   else assert.ok(words.has(w.replace(/\d+$/,"")),where+" "+w);
  }
 };
 for(const [id,q] of Object.entries(QUESTS)){
  assert.ok(TIERS[q.tier-1]&&PLACES[q.place]&&q.animals.length,id);
  if(q.rules.weather)assert.ok(WEATHER[q.rules.weather],id);
  for(const a of q.animals){assert.ok(ANIMALS[a],id+" "+a);used.add(a);}
  for(const [s,scene] of Object.entries(q.scenes))check(scene,q.scenes,id+"/"+s);
 }
 assert.deepEqual([...used].sort(),Object.keys(ANIMALS).sort());
 for(const [id,e] of Object.entries(EVENTS))check(e.scene,null,id);
});
test("animals differ in habits and hunts differ in structure",()=>{
 const habits=Object.values(ANIMALS).map(a=>JSON.stringify([a.calm,a.hurt]));
 assert.equal(new Set(habits).size,habits.length);
 const shapes=Object.values(QUESTS).map(q=>JSON.stringify([q.animals,q.place,q.scenes,q.rules]));
 assert.equal(new Set(shapes).size,shapes.length);
});
for(const language of ["ru","uk","en","fr","zh","ar"])test("stories are complete and unique: "+language,async()=>{
 const t=await loadText(language),expected={};
 for(const [id,q] of Object.entries(QUESTS))for(const [s,scene] of Object.entries(q.scenes))expected[id+"/"+s]=scene;
 for(const [id,e] of Object.entries(EVENTS))expected["!"+id]=e.scene;
 assert.deepEqual(Object.keys(t.scenes).sort(),Object.keys(expected).sort());
 for(const [id,scene] of Object.entries(expected)){
  const s=t.scenes[id];assert.ok(s.text.length>(language==="zh"?8:20),id);
  scene.forEach((c,i)=>{assert.ok(s.choices[i].label&&s.choices[i].ok,id);assert.equal(!!s.choices[i].fail,c.chance<1,id+" "+i);});
 }
 const texts=Object.values(t.scenes).map(s=>s.text);
 assert.equal(new Set(texts).size,texts.length);
 assert.equal(new Set(Object.values(t.titles)).size,Object.keys(QUESTS).length);
 for(const [table,ids] of [[t.animals,ANIMALS],[t.intents,INTENTS],[t.places,PLACES],[t.weather,WEATHER],[t.conditions,CONDITIONS]])
  assert.deepEqual(Object.keys(table).sort(),Object.keys(ids).sort());
 assert.deepEqual(Object.keys(t.moves).sort(),[...MOVES].sort());
 assert.equal(t.danger.length,TIERS.length);
});
const player=(extra={})=>({level:20,rank:0,health:290,maxHealth:290,strength:70,defense:40,mitigation:0,base:{health:290,strength:48,defense:24},...extra});
function duel(animal,intent,extra={}){
 return {quest:"wolf_bridge",tier:ANIMALS[animal].tier,animal,place:"forest",weather:"clear",condition:"normal",scene:null,phase:"fight",events:0,mods:{},last:null,turns:12,wave:1,
  fight:{hp:500,max:500,turn:1,intent,traps:1,flight:0,buff:0,log:[],...extra}};
}
test("each move has its moment and its price",()=>{
 const mid=()=>.5,go=(a,i,m,x,r=mid)=>fight(duel(a,i,x),player(),m,r);
 // Guard punishes a charge, but a feint slips past it.
 const charge=go("wild_boar","charge","guard"),bare=go("wild_boar","charge","strike");
 assert.ok(charge.run.last.received<bare.run.last.received&&charge.run.last.dealt>bare.run.last.dealt);
 const feint=go("red_fox","feint","guard");
 assert.equal(feint.run.last.dealt,0);assert.ok(feint.run.last.notes.includes("fooled"));
 // A bear's falling blow breaks a guard; stepping aside exposes the bear.
 assert.ok(go("brown_bear","crush","guard").run.last.received>charge.run.last.received);
 const dodge=go("brown_bear","crush","dodge");
 assert.equal(dodge.run.last.received,0);assert.equal(dodge.run.fight.intent,"stagger");
 // Aim sacrifices a turn, then hits surely and harder.
 const aim=go("forest_wolf","bite","aim");
 assert.equal(aim.run.last.dealt,0);assert.ok(aim.run.last.received>0&&aim.run.fight.aimed);
 assert.ok(go("forest_wolf","bite","strike",{aimed:true}).run.last.dealt>go("forest_wolf","bite","strike").run.last.dealt);
 // A power blow misses more often and leaves the hunter open.
 assert.equal(go("forest_wolf","circle","power",{},()=>.4).run.last.dealt,0);
 assert.ok(go("forest_wolf","circle","strike",{},()=>.4).run.last.dealt>0);
 // A trap stops a charge and prevents an escape.
 const trap=go("deer","flee","trap");
 assert.equal(trap.outcome,null);assert.equal(trap.run.fight.intent,"snared");assert.equal(trap.run.fight.traps,0);
 // Two successful escapes end the hunt; a hard blow cuts one off.
 assert.equal(go("deer","flee","guard",{flight:1},()=>.99).outcome,"lost");
 assert.ok(fight(duel("deer","flee",{hp:60,max:60}),player(),"strike",()=>.99).run.last.notes.includes("cut_off"));
 // Retreat is always possible; a fast beast bites once but never kills.
 const wolf=fight(duel("forest_wolf","bite"),player({health:1}),"retreat",mid);
 assert.equal(wolf.outcome,"retreat");assert.equal(wolf.health,1);
 assert.equal(go("brown_bear","swipe","retreat").run.last.received,0);
});
test("habits: bleeding, theft, ambush, helpers and healing",()=>{
 const mid=()=>.5,go=(a,i,m,x)=>fight(duel(a,i,x),player(),m,mid);
 assert.ok(go("black_wolf","gore","strike").run.fight.bleed>0);
 assert.equal(go("raccoon","steal","strike").run.fight.stolen,true);
 assert.equal(go("lynx","vanish","aim").run.fight.intent,"stagger");
 assert.equal(go("lynx","vanish","strike").run.fight.intent,"pounce");
 assert.ok(go("pack_alpha","call","strike").run.fight.call>0);
 assert.ok(go("moon_fox","moon","guard",{hp:100}).run.fight.blind);
});
test("thousands of random hunts always end, stay bounded and pass the client checks",()=>{
 const random=rng(7),outcomes=new Set(),dangers=new Set();
 for(let i=0;i<6000;i++){
  const tier=1+i%5,p=player();
  let run={id:"11111111-1111-4111-8111-111111111111",step:0,player:p,health:p.health,...findQuest(tier,[],random)},outcome=null,steps=0;
  while(!outcome){
   assert.ok(++steps<40);
   dangers.add(danger(run));
   const state={xp:100,run};assert.ok(JSON.stringify(state).length<8000);
   validateHunter(hunterView(state,{}));
   const now={...p,health:run.health};
   const next=run.phase==="fight"?fight(run,now,MOVES[Math.floor(random()*6)],random):choose(run,now,Math.floor(random()*3),{bait:random()<.2},random);
   assert.ok(next.health>=0&&next.health<=p.maxHealth&&Number.isInteger(next.health));
   run={...next.run,step:run.step+1,health:next.health};outcome=next.outcome;
  }
  outcomes.add(outcome);
  const gain=settle(run,p,outcome,random);
  for(const n of [gain.xp,gain.gold,gain.hunterXp,...Object.values(gain.materials)])assert.ok(Number.isSafeInteger(n)&&n>=0);
  if(outcome!=="win")assert.equal(gain.xp+gain.gold,0);
 }
 assert.deepEqual([...outcomes].sort(),["loss","lost","spared","timeout","win"]);
 assert.deepEqual([...dangers].sort(),[1,2,3,4,5]);
});
test("a hunter cannot see hidden beasts or feints",()=>{
 const base={id:"11111111-1111-4111-8111-111111111111",step:3,player:player(),health:100};
 const hidden={...duel("lynx","swipe"),quest:"night_hunt",...base};
 assert.equal(hunterView({run:hidden},{}).run.animal,null);
 assert.equal(hunterView({run:{...hidden,seen:true}},{}).run.animal,"lynx");
 const fox={...duel("red_fox","feint"),...base};
 assert.equal(hunterView({run:fox},{}).run.fight.intent,"bite");
 fox.fight.aimed=true;
 assert.equal(hunterView({run:fox},{}).run.fight.intent,"feint");
});
function fixture({random=()=>.5,state={},wild=null,stock={},classicActive,moonAt}={}){
 const db={character:{rules:DEFAULT_RULES,state:{totalXp:xpThreshold(30),health:390,healthAt:1000,energy:100,energyAt:1000,...state}},wild,stock,receipts:new Map(),gold:0,log:[]};
 const tx={lockCharacter:async()=>structuredClone(db.character),readWild:async()=>structuredClone(db.wild),saveWild:async v=>{db.wild=structuredClone(v);},
  readStock:async()=>({...db.stock}),spendMaterial:async(id,n)=>{assert.ok(db.stock[id]>=n);db.stock[id]-=n;},
  readReceipt:async id=>db.receipts.get(id)??null,readLoot:async()=>null,serverTime:async()=>db.now??1000,
  readEquipmentBonuses:async()=>({strength:0,defense:0,endurance:0}),saveState:async s=>{db.character.state=s;},
  creditReward:async(_,r)=>{db.gold+=r.gold;},debitCrystals:async(_,n)=>{if((db.crystals??0)<n)throw Error("insufficient_crystals");db.crystals-=n;},debitGold:async(_,n)=>{if(db.gold<n)throw Error("insufficient_gold");db.gold-=n;},creditMaterials:async(_,m)=>{for(const k in m)db.stock[k]=(db.stock[k]??0)+m[k];},
  insertReceipt:async(id,r)=>{assert.ok(!db.receipts.has(id));db.receipts.set(id,structuredClone(r));},
  gainMaterial:async(id,n)=>{db.stock[id]=(db.stock[id]??0)+n;},recordLevel:async(...a)=>db.log.push(a[0]+a[2]),
  recordHuntChronicle:async()=>db.log.push("chronicle"),recordAchievement:async()=>db.log.push("achievement"),awardLoot:async()=>null};
 const act=createWildService({random,classicActive,moonAt,verifySession:async()=>({provider:"telegram",subject:"1"}),store:{transaction:(_,fn)=>fn(tx)}});
 let n=0;const newId=()=>"00000000-0000-4000-8000-"+String(++n).padStart(12,"0");
 return {db,tx,newId,act:(action,arg,extra={})=>act({proof:"p",requestId:newId(),action,arg,...extra})};
}
test("service: energy once, one hunt per character, stale presses only read",async()=>{
 const f=fixture(),r=validateWild(await f.act("start","1"));
 assert.equal(f.db.character.state.energy,90);
 // A second device joins the same hunt and pays nothing.
 assert.equal((await f.act("start","1")).run,r.run);
 assert.equal(f.db.character.state.energy,90);
 const next=await f.act("choose","2",{step:0,run:r.run});
 if(next.ongoing){
  const again=await f.act("choose","0",{step:0,run:r.run});
  assert.deepEqual(again,next);
 }
 await assert.rejects(f.act("choose","0",{step:1,run:f.newId()}),/enemy_unavailable/);
});
test("service: leaving before a decision refunds the hunt, later it does not",async()=>{
 const f=fixture(),r=await f.act("start","2");
 const out=await f.act("leave","x",{step:0,run:r.run});
 assert.equal(out.outcome,"left");assert.equal(f.db.character.state.energy,98);
 assert.equal(f.db.wild.run,null);assert.equal(f.db.gold,0);assert.deepEqual(f.db.log,[]);
 // The same request after settlement returns the receipt.
 assert.equal((await f.act("leave","x",{step:0,run:r.run})).outcome,"left");
 assert.equal(f.db.receipts.size,1);
});
test("service: a full hunt settles once with rewards, hunter XP and a trophy book",async()=>{
 const random=rng(3);let wins=0;
 for(let i=0;i<60&&wins<3;i++){
  const f=fixture({random,stock:{claw:4,meat:3}});
  let r=await f.act("start","2"),last;
  while(r.ongoing){
   validateWild(r);
   last=r.phase==="fight"?["move",r.fight.intent==="charge"?"guard":"strike"]:["choose","0b"];
   if(last[0]==="choose"&&!r.stock.meat)last=["choose","0"];
   last.push({step:r.step,run:r.run});r=await f.act(...last);
  }
  validateWild(r);
  assert.equal(f.db.receipts.size,1);assert.equal(f.db.wild.run,null);
  assert.equal(f.db.character.state.energy,88);
  if(r.outcome!=="win")continue;
  wins++;
  assert.ok(r.xp>0&&f.db.gold===r.reward.gold&&r.reward.gold>0&&r.first);
  assert.equal(f.db.wild.xp,9);assert.equal(f.db.wild.kills[r.enemyId],1);
  assert.deepEqual(f.db.log,["chronicle","achievement"]);
  const gold=f.db.gold;await f.act(...last);assert.equal(f.db.gold,gold);
 }
 assert.equal(wins,3);
});
test("the hunter's book lists beaten beasts and how many times",()=>{
 const known=hunterView({kills:{wolf_king:1,red_fox:3}},{});validateHunter(structuredClone(known));
 assert.deepEqual(hunterView(null,{}).book,[]);assert.deepEqual(known.book,[{id:"red_fox",kills:3},{id:"wolf_king",kills:1}]);
 const {book,...old}=structuredClone(known);validateHunter(old);assert.equal(book.length,2);
 for(const bad of [{id:"<b>",kills:1},{id:"hare",kills:0},{id:null}])assert.throws(()=>validateHunter({...structuredClone(old),book:[bad]}),/invalid_response/);
});
test("service: a hunt keeps the moon it began with, and the moon pays once",async()=>{
 const seen={};
 for(const moon of ["silver","blood","dark","fog",null])for(let seed=1;seed<60&&!seen[moon];seed++){
  let sky=moon;const f=fixture({random:rng(seed),stock:{claw:4},moonAt:()=>sky});
  let r=await f.act("start","2"),last;sky="fog";
  assert.equal(f.db.wild.run.mods.atk??0,moon==="blood"?.1:0);
  while(r.ongoing){last=r.phase==="fight"?["move",r.fight.intent==="charge"?"guard":"strike"]:["choose","0"];last.push({step:r.step,run:r.run});r=await f.act(...last);}
  validateWild(r);
  if(r.outcome!=="win"||["blood","dark"].includes(moon)&&!r.moon){assert.ok(r.outcome==="win"||!r.moon);continue;}
  seen[moon]=r;assert.equal(r.moon?.id,["fog",null].includes(moon)?undefined:moon);
  if(moon==="dark")assert.equal(f.db.stock.essence,1);
  const total=f.db.character.state.totalXp;await f.act(...last);assert.equal(f.db.character.state.totalXp,total);
  assert.equal(total,xpThreshold(30)+r.xp);
 }
 assert.deepEqual(Object.keys(seen).sort(),["blood","dark","fog","null","silver"]);
 const young=fixture({moonAt:()=>"blood",state:{totalXp:0,health:100}});await young.act("start","1");assert.equal(young.db.wild.run.mods.atk,undefined);
});
test("service: refusals leave nothing behind",async()=>{
 const low=fixture({state:{totalXp:0,health:100}});
 await assert.rejects(low.act("start","2"),/enemy_unavailable/);
 await assert.rejects(fixture().act("start","3"),/enemy_unavailable/);
 await assert.rejects(fixture({wild:{xp:rankXp(4)},state:{energy:20}}).act("start","5"),/insufficient_energy/);
 await assert.rejects(fixture({state:{health:0}}).act("start","1"),/character_recovering/);
 await assert.rejects(fixture({classicActive:async()=>true}).act("start","1"),/enemy_unavailable/);
 for(const bad of [["start","9"],["choose","0"],["fly","1"],["camp","toString"]])await assert.rejects(fixture().act(...bad));
 assert.equal(low.db.wild,null);assert.equal(low.db.character.state.energy,100);
});
test("service: camp meals and trades use supplies once",async()=>{
 const f=fixture({stock:{meat:5,trophy:1},state:{health:100}});
 const max=progression(f.db.character.state.totalXp).stats.health;
 const r=validateWild(await f.act("camp","cook"));
 assert.equal(r.healed,Math.ceil(max*.35));assert.equal(f.db.character.state.health,100+r.healed);assert.equal(f.db.stock.meat,0);
 await assert.rejects(f.act("camp","cook"),/insufficient_materials/);
 assert.equal((await f.act("camp","trade")).gold,160);assert.equal(f.db.gold,160);
 await assert.rejects(f.act("camp","trade"),/insufficient_materials/);
});
test("ranks and commands",()=>{
 assert.equal(hunterRank(0),0);assert.equal(hunterRank(rankXp(1)),1);assert.equal(hunterRank(rankXp(4)-1),3);
 const id="11111111-1111-4111-8111-111111111111",longest="wild:move:retreat:99:"+id;
 assert.ok(longest.length<=64);
 assert.deepEqual(parseWildCommand(longest),{action:"move",arg:"retreat",step:99,run:id});
 for(const bad of ["wild:start:1:0","wild:move:strike","wild:choose:0:0:x","wild:hack:1"])assert.throws(()=>parseWildCommand(bad),/invalid_request/);
 assert.equal(sceneOf({phase:"fight"}),null);
});

test("night guest: fourteen stories, whole in three languages, fair and for any wolf",()=>{
 assert.equal(STORIES,14);
 for(const lang of ["ru","uk","en","fr","zh","ar"]){
  const short=lang==="zh"?.3:1,t=guestText(lang);assert.equal(t.stories.length,STORIES);assert.deepEqual(Object.keys(t.ui),Object.keys(guestText("ru").ui));
  for(const [i,s] of t.stories.entries()){
   const where=lang+(i+1),starts=typeof s.start==="string"?[s.start]:Object.values(s.start);
   assert.deepEqual(typeof s.start==="string"?null:Object.keys(s.start),FOLLOWS[i+1]?["a","b","c"]:null,where);
   assert.ok(s.title.length<=34&&s.picks.length===3&&starts.every(x=>x.length>60*short&&x.length<=300),where);
   for(const [label,end] of s.picks)assert.ok(label.length<=34&&end.length>30*short&&end.length<=170,where+" "+label+" "+label.length+" "+end.length);
   // "You" never carries a gender in Russian or Ukrainian.
   assert.doesNotMatch(JSON.stringify(s),/(^|[^а-яёіїє])ти?ы? [а-яёіїє]+(л|ла|лся|лась|в|вся)(?![а-яёіїє])/iu,where);
  }
 }
 for(const list of GIFTS){assert.equal(new Set(list.map(g=>Object.keys(g)[0])).size,3);for(const g of list)assert.equal(Object.keys(g).length,1);}
 assert.equal(new Set(guestText("ru").stories.map(s=>s.title)).size,14);
});
test("night guest: one story a day in order, later stories remember, a missed day loses nothing",()=>{
 const day=86400000;let saved,now=5*day+7;const starts=[];
 for(let n=1;n<=STORIES;n++){
  const v=guestView(saved,now);assert.ok(isGuestView(v));assert.equal(v.story,n);starts.push(guestStart(v,guestText("ru").stories[n-1]));
  const pick=PICKS[n%3];assert.equal(guestChoice(saved,(n%14+1)+"a",now),null);
  const made=guestChoice(saved,n+pick,now);assert.deepEqual(made.gift,GIFTS[n-1][n%3]);saved=made.saved;
  assert.equal(guestChoice(saved,(n+1)+"a",now),null);
  assert.deepEqual(guestView(saved,now),{story:null,next:n<STORIES?(Math.floor(now/day)+1)*day:null});
  now+=day*(n%4===0?9:1);
 }
 assert.ok(starts.every(x=>typeof x==="string"));assert.deepEqual(saved.picks,{1:"b",6:"a",9:"a"});
 for(const bad of ["0a","15a","1d","a1","1a ","01a",""])assert.equal(guestChoice(null,bad,now),null);
 for(const bad of [{story:4,after:null},{story:1,after:"a"},{story:15,after:null},{story:null}])assert.equal(isGuestView(bad),false);
});
test("night guest: the gift is given once, during a hunt too, and survives it",async()=>{
 const f=fixture(),run=await f.act("start","1");f.db.now=86400000*3;
 const v=validateHunter(structuredClone(hunterView(f.db.wild,{},f.db.now)));assert.deepEqual(v.guest,{story:1,after:null});
 const id=f.newId(),xp=f.db.character.state.totalXp,r=validateWild(structuredClone(await f.act("guest","1b",{requestId:id})));
 assert.deepEqual(r,{wild:true,guest:1,pick:"b",gift:{xp:25}});assert.equal(f.db.character.state.totalXp,xp+25);
 assert.deepEqual(await f.act("guest","1b",{requestId:id}),r);assert.equal(f.db.character.state.totalXp,xp+25);
 await assert.rejects(f.act("guest","1a"),/enemy_unavailable/);await assert.rejects(f.act("guest","2a"),/enemy_unavailable/);
 let x=run;while(x.ongoing)x=await f.act(...(x.phase==="fight"?["move","strike"]:["choose","0"]),{step:x.step,run:x.run});
 assert.equal(f.db.wild.guest.n,1);f.db.now+=86400000;
 const meat=f.db.stock.meat??0;await f.act("guest","2b");assert.equal(f.db.stock.meat,meat+3);
 f.db.now+=86400000;const gold=f.db.gold;await f.act("guest","3b");assert.equal(f.db.gold,gold+20);
 assert.deepEqual(parseWildCommand("wild:guest:14c"),{action:"guest",arg:"14c"});
 assert.throws(()=>validateWild({wild:true,guest:1,pick:"b",gift:{crystals:5}}),/invalid_response/);
});
test("camp fire: each gift once, a blessed victory brings more, a hunt under way survives",async()=>{
 const f=fixture({moonAt:()=>"fog"});f.db.now=86400000*4;
 const v=validateHunter(structuredClone(hunterView(f.db.wild,{},f.db.now)));assert.deepEqual(v.flame,{tale:1,wish:"hide",moon:true,bless:null,food:{left:3,pot:null,stock:{},full:false},next:86400000*5});
 const run=await f.act("start","1"),id=f.newId(),r=validateWild(structuredClone(await f.act("flame","t1a",{requestId:id})));
 assert.deepEqual(r,{wild:true,flame:"tale",tale:1,pick:"a",gift:{gold:15}});assert.equal(f.db.gold,15);
 assert.deepEqual(await f.act("flame","t1a",{requestId:id}),r);assert.equal(f.db.gold,15);
 for(const arg of ["t1b","t2a"])await assert.rejects(f.act("flame",arg),/enemy_unavailable/);
 const hide=f.db.stock.hide??0;await f.act("flame","whide");assert.equal(f.db.stock.hide,hide+1);await assert.rejects(f.act("flame","wgold"),/enemy_unavailable/);
 validateWild(structuredClone(await f.act("flame","mgold")));await assert.rejects(f.act("flame","mxp"),/enemy_unavailable/);
 assert.equal(f.db.wild.run.id,run.run);
 let seen=0;
 for(let n=0;n<40&&!seen;n++){
  f.db.character.state={...f.db.character.state,health:390,healthAt:f.db.now,energy:100,energyAt:f.db.now};
  let x=n?await f.act("start","1"):run;while(x.ongoing)x=await f.act(...(x.phase==="fight"?["move","strike"]:["choose","0"]),{step:x.step,run:x.run});
  validateWild(structuredClone(x));if(!x.victory){assert.equal(x.bless,undefined);continue;}
  seen++;assert.deepEqual(x.bless,{id:"gold",add:{gold:Math.max(1,Math.round((x.reward.gold-x.bless.add.gold)*.1))}});
 }
 assert.ok(seen);assert.ok(JSON.stringify(f.db.wild).length<4000);
 f.db.now+=7200000;let y;do{f.db.character.state={...f.db.character.state,health:390,healthAt:f.db.now,energy:100,energyAt:f.db.now};y=await f.act("start","1");while(y.ongoing)y=await f.act(...(y.phase==="fight"?["move","strike"]:["choose","0"]),{step:y.step,run:y.run});}while(!y.victory);
 assert.equal(y.bless,undefined);
 assert.deepEqual(parseWildCommand("wild:flame:t14c"),{action:"flame",arg:"t14c"});
});
test("food: paid once, waits for the fire, collected once, never above full energy",async()=>{
 const f=fixture({stock:{meat:20},state:{energy:85}}),now=f.db.now=86400000*4,food=()=>validateHunter(structuredClone(hunterView(f.db.wild,{},f.db.now))).flame.food;
 f.db.character.state.energyAt=now;f.db.gold=30;
 const id=f.newId(),r=validateWild(structuredClone(await f.act("flame","cstew",{requestId:id})));
 assert.deepEqual(r,{wild:true,flame:"cook",dish:"stew",ready:now+1800000});assert.deepEqual([f.db.stock.meat,f.db.gold],[16,5]);
 assert.deepEqual(await f.act("flame","cstew",{requestId:id}),r);assert.deepEqual([f.db.stock.meat,f.db.gold],[16,5]);
 for(const arg of ["croast","take","estew"])await assert.rejects(f.act("flame",arg),/enemy_unavailable/);
 f.db.now+=1800000;validateWild(await f.act("flame","take"));await assert.rejects(f.act("flame","take"),/enemy_unavailable/);assert.deepEqual(food(),{left:2,pot:null,stock:{stew:1},full:false});
 // One point comes back every three minutes while the stew cooks.
 const had=85+10,ate=validateWild(await f.act("flame","estew"));assert.equal(ate.energy,100-had);assert.equal(f.db.character.state.energy,100);
 await assert.rejects(f.act("flame","estew"),/enemy_unavailable/);assert.deepEqual(food().stock,{});
 await assert.rejects(f.act("flame","cstew"),/insufficient_gold/);
 for(const left of [1,0]){await f.act("flame","croast");f.db.now+=600000;await f.act("flame","take");assert.equal(food().left,left);}
 await assert.rejects(f.act("flame","croast"),/enemy_unavailable/);
 f.db.character.state.energy=100;await assert.rejects(f.act("flame","eroast"),/already_full/);assert.deepEqual(food().stock,{roast:2},"a full wolf keeps the dish");
 f.db.now+=86400000;f.db.stock.meat=3;assert.equal(food().left,3);await assert.rejects(f.act("flame","croast"),/insufficient_materials/);
 assert.equal(food().pot,null);
});
test("fire pits: crystals are taken once by the server, a refused purchase takes nothing",async()=>{
 const f=fixture({});f.db.now=86400000*4;const pits=()=>validateHunter(structuredClone(hunterView(f.db.wild,{},f.db.now))).pits;
 assert.deepEqual(pits(),{own:["common"],on:"common"});f.db.crystals=4;
 await assert.rejects(f.act("pit","bmoon"),/insufficient_crystals/);assert.equal(f.db.crystals,4);assert.deepEqual(pits().own,["common"]);
 await assert.rejects(f.act("pit","selders"),/enemy_unavailable/);
 const id=f.newId(),r=validateWild(structuredClone(await f.act("pit","belders",{requestId:id})));
 assert.deepEqual(r,{wild:true,pit:"bought",id:"elders"});assert.equal(f.db.crystals,1);
 assert.deepEqual(await f.act("pit","belders",{requestId:id}),r);assert.equal(f.db.crystals,1);
 f.db.crystals=9;await assert.rejects(f.act("pit","belders"),/enemy_unavailable/);assert.equal(f.db.crystals,9);
 for(const arg of ["selders","scommon","selders"])validateWild(structuredClone(await f.act("pit",arg)));
 assert.equal(f.db.crystals,9);assert.deepEqual(pits(),{own:["common","elders"],on:"elders"});
 // The look stays through a hunt and other choices at the fire.
 await f.act("flame","t1a");await f.act("start","1");assert.equal(pits().on,"elders");
 assert.deepEqual(parseWildCommand("wild:pit:bmoon"),{action:"pit",arg:"bmoon"});
});
test("another name and look: paid once, checked by the server, everything else stays",async()=>{
 const f=fixture({});f.db.now=86400000*4;f.db.crystals=9;const hero={name:"Wolf",form:"black"};
 assert.equal((await f.act("hero","n2.Серый").catch(e=>e)).message,"enemy_unavailable","hidden before the migration");
 f.tx.changeHero=async(name,form)=>{assert.ok((name===null)!==(form===null));if(name===hero.name||form===hero.form)return false;if(name)hero.name=name;if(form)hero.form=form;return true;};
 const state=JSON.stringify(f.db.character),id=f.newId(),r=validateWild(structuredClone(await f.act("hero","n2. Серый: волк. ",{requestId:id})));
 assert.deepEqual(r,{wild:true,hero:"name",value:"Серый: волк."});assert.equal(f.db.crystals,7);
 assert.deepEqual(await f.act("hero","n2. Серый: волк. ",{requestId:id}),r);assert.equal(f.db.crystals,7);
 for(const arg of ["n2.","n2.  ","n2.x","n2."+"я".repeat(33),"n2.a\u0000b","n2.a\u202eb","n2.хуйня","n2.админ","f2.wolf","f2."])await assert.rejects(f.act("hero",arg),/name_rejected/,arg);
 for(const arg of ["n3.Клык","n0.Клык","f1.silver"])await assert.rejects(f.act("hero",arg),/enemy_unavailable/,arg);
 for(const arg of ["Клык","x2.Клык","n2"])await assert.rejects(f.act("hero",arg),/invalid_request/,arg);
 assert.equal(f.db.crystals,7);
 f.db.crystals=9;for(const form of ["silver","shadow","marked","black"]){validateWild(structuredClone(await f.act("hero","f2."+form)));assert.equal(hero.form,form);}
 assert.equal(f.db.crystals,1);assert.equal(JSON.stringify(f.db.character),state);
 f.db.crystals=1;await assert.rejects(f.act("hero","n2.Клык"),/insufficient_crystals/);assert.deepEqual([hero.name,f.db.crystals],["Серый: волк.",1]);
 assert.deepEqual(parseWildCommand("wild:hero:n2.Серый: волк."),{action:"hero",arg:"n2.Серый: волк."});
 for(const c of ["wild:hero:","wild:hero:x2.a","wild:hero:n2","wild:hero:n2."+"a".repeat(80)])assert.throws(()=>parseWildCommand(c),/invalid_request/);
});

import {EASY,mercy} from "./wilds/animals.mjs";
test("beasts spare young hunters, less from level eight, not at all from level ten",()=>{
 assert.deepEqual([1,7,8,9,10,100].map(mercy),[.65,.65,.8,.8,1,1]);assert.equal(EASY.at(-1)[0],10);
});
