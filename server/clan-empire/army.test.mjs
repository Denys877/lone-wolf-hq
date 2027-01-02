import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {newLair,cleanLair,settleLair,lairView,COSTS,WOOD_CAP,HOUR} from "./lair/rules.mjs";
import {UNITS,UNIT,CAPACITY,emptyArmy,raidOffer,finishRaid,total,heroBonus,headcount} from "./lair/army.mjs";
import {LEADER,LEADERS,LEVEL_XP,leaderLevel,leadership,raidXp} from "./lair/leaders.mjs";
import {createLairService} from "./lair/service.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
import {validateLair} from "../../release/clan-empire-preview/lair-view.mjs";
const HEAL=3*HOUR,T=1800000000000,none={attack:0,defense:0,places:0};
function world({gold=5000,wood=500,barracks=2,army,roll=0,beaten=[]}={}){
 const w={now:T,gold,roll,stock:{hide:99,bone:99,fang:99,ore:99,meat:99},lair:{...newLair(T),levels:{den:3,sawmill:1,store:3,barracks},wood,...(army?{army}:{})}};
 const tx={lockCharacter:async()=>({state:{totalXp:310000,health:10,healthAt:T,energy:50,energyAt:T},rules:DEFAULT_RULES}),serverTime:async()=>w.now,
  readLair:async()=>structuredClone(w.lair),saveLair:async v=>{w.lair=JSON.parse(JSON.stringify(v));},readStock:async()=>w.stock,spendMaterial:async(k,n)=>{w.stock[k]-=n;},
  gainMaterial:async(k,n)=>{w.stock[k]=(w.stock[k]??0)+n;},hasBeaten:async id=>beaten.includes(id),creditGold:async(_,n)=>{w.gold+=n;},readWild:async()=>null,saveState:async()=>{},readEquipmentBonuses:async()=>({strength:2,defense:0,endurance:0}),
  debitGold:async(_,n)=>{if(w.gold<n)throw Error("insufficient_gold");w.gold-=n;}};
 const act=createLairService({random:()=>w.roll,verifySession:async()=>({provider:"telegram",subject:"7"}),store:{transaction:(_,fn)=>fn(tx)}});
 w.act=(command,requestId=randomUUID())=>act({proof:"p",command,requestId});
 return w;
}
const squad=(scout,guard,fang)=>({...emptyArmy(),units:{scout,guard,fang}});
test("a lair saved before the barracks keeps working",()=>{
 const old=newLair(T),clean=cleanLair(old);
 assert.equal(clean.levels.barracks,0);assert.deepEqual(clean.army,emptyArmy());
 const v=validateLair(lairView(old,T,1));
 assert.equal(v.buildings.length,3);assert.deepEqual([v.army.barracks.level,v.army.barracks.next.to,v.army.barracks.block,v.army.capacity],[0,1,"den",0]);
});
test("barracks follow the den and fit the storehouse",async()=>{
 COSTS.barracks.forEach((c,i)=>assert.ok(c.wood<=WOOD_CAP[c.den-1],"level "+(i+1)));
 const w=world({barracks:0});
 await assert.rejects(w.act("build:barracks:2"),/lair_unavailable/);
 await w.act("build:barracks:1");w.now+=15*60000;
 assert.equal(settleLair(cleanLair(w.lair),w.now).levels.barracks,1);
 const top=world({barracks:3});await assert.rejects(top.act("build:barracks:4"),/lair_unavailable/);
});
test("warriors are paid once, train offline and never exceed the room",async()=>{
 const w=world(),id=randomUUID(),before=w.gold;
 const paid=await w.act("train:scout:10",id);assert.deepEqual(await w.act("train:scout:10",id),paid);
 assert.deepEqual([w.gold,w.stock.meat,w.lair.wood],[before-300,89,450]);
 await assert.rejects(w.act("train:guard:1"),/lair_unavailable/);
 w.now=paid.end;const room=CAPACITY[2]+heroBonus({endurance:10+44-1}).places;
 await assert.rejects(w.act("train:guard:"+(room-9)),/lair_unavailable/);
 await w.act("train:guard:"+(room-10));assert.equal(w.lair.army.units.scout,10);assert.equal(headcount(cleanLair(w.lair).army),room);
 await assert.rejects(world({barracks:1}).act("train:fang:1"),/lair_unavailable/);
 for(const [o,e] of [[{gold:29},"insufficient_gold"],[{wood:4},"insufficient_materials"]]){const p=world(o),s=JSON.stringify([p.lair,p.stock]);await assert.rejects(p.act("train:scout:1"),new RegExp(e));assert.equal(JSON.stringify([p.lair,p.stock]),s);}
 for(const c of ["train:scout:0","train:scout:201","train:scout:01","train:wolf:1","raid:moon","raid:grove:1","return:1","build:barracks:0","build:barracks:6"])await assert.rejects(w.act(c),/invalid_request/,c);
});
test("every barracks has four more places than before",()=>assert.deepEqual([...CAPACITY],[0,14,24,39,64,104]));
test("a raid settles once, pays what was promised and nobody dies",async()=>{
 for(const roll of [0,.999]){
  const w=world({army:squad(10,5,5),roll});await w.act("raid:grove");
  const {chance,loot}=w.lair.army.raid;await assert.rejects(w.act("raid:grove"),/lair_unavailable/);await assert.rejects(w.act("return"),/lair_unavailable/);
  w.now+=HOUR;const gold=w.gold,hide=w.stock.hide,wood=settleLair(cleanLair(w.lair),w.now).wood,id=randomUUID(),r=await w.act("return",id);
  assert.deepEqual(await w.act("return",id),r);await assert.rejects(w.act("return"),/lair_unavailable/);
  assert.equal(r.won,roll*100<chance);assert.deepEqual([w.gold-gold,w.lair.wood-wood,w.stock.hide-hide],[r.loot.gold,r.loot.wood,r.loot.materials.hide??0]);
  if(r.won)assert.deepEqual(r.loot,loot);else assert.ok(r.loot.wood<=loot.wood/4);
  assert.equal(headcount(w.lair.army),20);
  assert.deepEqual(settleLair(cleanLair(w.lair),w.now+HEAL).army.units,{scout:10,guard:5,fang:5});
 }
 await assert.rejects(world({army:squad(2,0,0)}).act("raid:grove"),/lair_unavailable/);
});
test("wounds and offers stay within bounds for every squad",()=>{
 for(let s=0;s<12;s++)for(let g=0;g<12;g++)for(let f=0;f<12;f++)for(const a of f%4?[0]:[0,5]){
  const units={scout:s,guard:g,fang:f,...(a?{raider:a}:{})};if(total(units)<3)continue;
  const o=raidOffer("pass",units,none);assert.ok(o.chance>=5&&o.chance<=95);
  for(const roll of [0,.9999]){const r=finishRaid({units,...o},roll),n=total(r.wounded);
   assert.equal(n,Math.max(r.won?0:1,Math.floor(total(units)*(r.won?.05:.4))));for(const id of UNITS){const well=r.healthy[id]??0,hurt=r.wounded[id]??0;assert.ok(well>=0&&hurt>=0);assert.equal(well+hurt,units[id]??0);}assert.equal("raider" in units,"raider" in r.healthy||"raider" in r.wounded);}
 }
 assert.ok(raidOffer("pass",{scout:0,guard:10,fang:10},none).chance>raidOffer("pass",{scout:0,guard:20,fang:0},none).chance);
});
test("damaged squads are refused; a full state stays small and valid",()=>{
 for(const army of [null,{},{...emptyArmy(),units:{scout:-1,guard:0,fang:0}},{...emptyArmy(),train:{unit:"wolf",n:1,start:T,end:T}},{...emptyArmy(),raid:{id:"moon"}}])assert.throws(()=>cleanLair({...newLair(T),army}),/invalid_lair_state/);
 const units={scout:100,guard:100,fang:100},span={start:T,end:T+9*HOUR};
 const full={...newLair(T),levels:{den:5,sawmill:5,store:5,barracks:5},army:{units,train:{unit:"fang",n:200,...span},raid:{id:"ruins",units,...span,...raidOffer("ruins",units,none)},hurt:Array.from({length:6},()=>({units,until:T+HOUR}))},last:{id:randomUUID(),result:{command:"return",won:true,wounded:9,loot:{gold:999,wood:999,materials:{fang:9,ore:9,essence:9}}}}};
 assert.ok(JSON.stringify(full).length<2500);
 const v=validateLair(lairView(full,T,100,{strength:200,defense:100,endurance:100}));assert.equal(v.army.capacity,CAPACITY[5]+20);
 assert.throws(()=>validateLair({...v,army:{...v.army,used:-1}}),/invalid_response/);
});
const led=(leaders,units={scout:10,guard:5,fang:5})=>({...emptyArmy(),units,leaders});
test("commanders join once, only when earned and paid for",async()=>{
 const w=world();w.stock.claw=99;w.stock.trophy=99;
 const id=randomUUID();assert.deepEqual(await w.act("recruit:wind",id),{command:"recruit:wind",hired:true});await w.act("recruit:wind",id);
 assert.deepEqual([w.gold,w.stock.meat,w.lair.army.leaders],[4700,89,{wind:0}]);
 for(const c of ["recruit:wind","recruit:granite","recruit:snarl","recruit:sage"])await assert.rejects(w.act(c),/lair_unavailable/,c);
 const h=world({barracks:3,beaten:["forest_guardian","blood_fang"]});Object.assign(h.stock,{claw:10,trophy:3});
 for(const c of ["granite","snarl","sage"])await h.act("recruit:"+c);
 assert.deepEqual([h.gold,h.stock.claw,h.stock.trophy,h.stock.fang],[1700,0,0,84]);
 await assert.rejects(world({gold:299}).act("recruit:wind"),/insufficient_gold/);
 for(const c of ["recruit:fox","recruit:wind:1","raid:grove:fox","raid:grove:","raid:grove:wind:1"])await assert.rejects(w.act(c),/invalid_request/,c);
 await assert.rejects(world({army:squad(5,5,5)}).act("raid:grove:wind"),/lair_unavailable/);
});
test("each commander changes exactly what the card promises",()=>{
 const units={scout:0,guard:10,fang:10},base=raidOffer("pass",units,none);
 for(const id of LEADERS){
  const o=raidOffer("pass",units,none,leadership(id,150));
  assert.deepEqual(o.loot,base.loot);assert.equal(o.ms,id==="wind"?base.ms*.7:base.ms);
  if(["granite","snarl"].includes(id))assert.ok(o.chance>base.chance);else assert.equal(o.chance,base.chance);
 }
 const lost=n=>total(finishRaid({units,...base},.999,n).wounded);
 assert.equal(lost(0),8);assert.equal(lost(leadership("granite",150).fewerHurt),4);
 assert.deepEqual([leadership("sage",0).heal,leadership("sage",150).heal,leadership().heal],[2.5*HOUR,HOUR,HEAL]);
 assert.deepEqual([0,9,10,35,80,150,9999].map(leaderLevel),[1,1,2,3,4,5,5]);
 assert.deepEqual([[1,true],[1,false],[8,true],[8,false]].map(([h,w])=>raidXp(h*HOUR,w)),[1,1,8,4]);
});
test("a commander's raid settles once with experience and a promotion",async()=>{
 const w=world({army:led({wind:9,sage:150})}),end=(await w.act("raid:grove:wind")).end;
 assert.equal(end,T+HOUR*.9);assert.equal(w.lair.army.raid.lead,"wind");
 w.now=end;const id=randomUUID(),r=await w.act("return",id);
 assert.deepEqual([r.lead,r.xp,r.level,r.promoted],["wind",1,2,true]);assert.deepEqual(await w.act("return",id),r);
 assert.deepEqual(w.lair.army.leaders,{wind:10,sage:150});
 const s=world({army:led({sage:150}),roll:.999});await s.act("raid:grove:sage");s.now+=HOUR;const lost=await s.act("return");
 assert.ok(!lost.won&&lost.wounded>0);assert.equal(s.lair.army.hurt[0].until,s.now+HOUR);
 const plain=world({army:led({wind:0})});await plain.act("raid:grove");plain.now+=HOUR;assert.equal((await plain.act("return")).lead,undefined);
});
test("commanders are shown with their reason and pass the client check",()=>{
 const raw={...newLair(T),levels:{den:3,sawmill:1,store:1,barracks:2},army:led({wind:12})};
 const v=validateLair(lairView(raw,T,20,{strength:20,defense:9,endurance:15},{forest_guardian:1,blood_fang:0}));
 assert.deepEqual(v.army.leaders.map(c=>[c.id,c.block,c.level]),[["wind","hired",2],["granite",null,0],["snarl","boss",0],["sage","barracks",0]]);
 assert.deepEqual(Object.keys(v.army.raids[0].led),["wind"]);assert.ok(v.army.raids[2].led.wind.ms<v.army.raids[2].ms);
 assert.equal(validateLair(lairView(raw,T,20)).army.leaders[1].block,"boss");
 for(const leaders of [null,[],{fox:1},{wind:-1}])assert.throws(()=>cleanLair({...raw,army:led(leaders)}),/invalid_lair_state/);
 assert.throws(()=>cleanLair({...raw,army:{...led({}),raid:{id:"grove",units:raw.army.units,start:T,end:T,chance:5,loot:{gold:1,wood:1,materials:{}},lead:"wind"}}}),/invalid_lair_state/);
});

test("recall only the selected active barracks raid, preserving troops and commander XP",async()=>{
 const w=world({army:led({wind:3})}),before=cleanLair(w.lair).army;
 const recall="recall:"+T,id=randomUUID();
 await assert.rejects(w.act(recall),/lair_unavailable/);
 await w.act("raid:grove:wind");
 w.now+=1000;
 w.lair.army.units.guard=1;
 const r=await w.act(recall,id);
 assert.deepEqual(r,{command:recall,recalled:true});
 assert.deepEqual(await w.act(recall,id),r);
 before.units.guard++;
 assert.deepEqual(w.lair.army,before);
 assert.equal(w.gold,5000);
 await assert.rejects(w.act("return"),/lair_unavailable/);
 const start=w.now,{end}=await w.act("raid:grove:wind");
 await assert.rejects(w.act(recall),/lair_unavailable/);
 w.now=end;
 await assert.rejects(w.act("recall:"+start),/lair_unavailable/);
 assert.equal((await w.act("return")).lead,"wind");
});
test("raiders are hired like everybody else: barracks of level 3, paid once, one lesson at a time, never beyond the room",async()=>{
 const u=UNIT.raider,w=world({barracks:3}),id=randomUUID(),before=[w.gold,w.stock.bone,w.lair.wood];
 const v=validateLair(lairView(w.lair,T,100,none));assert.deepEqual(v.army.units.map(x=>x.id),UNITS);assert.deepEqual([v.army.units[3].attack,v.army.units[3].defense,v.army.units[3].gold,v.army.units[3].opens],[u.attack,u.defense,u.gold,3]);
 const paid=await w.act("train:raider:6",id);assert.deepEqual(await w.act("train:raider:6",id),paid);
 assert.deepEqual([w.gold,w.stock.bone,w.lair.wood],[before[0]-6*u.gold,before[1]-6*u.materials.bone,before[2]-6*u.wood]);assert.equal(paid.end-T,6*u.ms);
 for(const other of ["raider","fang"])await assert.rejects(w.act(`train:${other}:1`),/lair_unavailable/);
 w.now=paid.end;const room=CAPACITY[3]+heroBonus({endurance:10+44-1}).places;await assert.rejects(w.act("train:raider:"+(room-5)),/lair_unavailable/);await w.act("train:guard:1");
 assert.deepEqual(w.lair.army.units,{scout:0,guard:0,fang:0,raider:6});assert.equal(headcount(cleanLair(w.lair).army),7);
 for(const barracks of [1,2])await assert.rejects(world({barracks}).act("train:raider:1"),/lair_unavailable/);
 for(const [o,e] of [[{gold:u.gold-1},"insufficient_gold"],[{wood:u.wood-1},"insufficient_materials"]]){const p=world({barracks:3,...o}),s=JSON.stringify([p.lair,p.stock]);await assert.rejects(p.act("train:raider:1"),new RegExp(e));assert.equal(JSON.stringify([p.lair,p.stock]),s);}
 for(const c of ["train:raider:0","train:raiders:1","train:raider:1.5","train:raider:-3"])await assert.rejects(w.act(c),/invalid_request/,c);
});
test("a lair without raiders is saved and told exactly as before, and squads of three numbers still go",async()=>{
 const army={...emptyArmy(),units:{scout:5,guard:5,fang:5}},w=world({barracks:3,army});
 assert.ok(!JSON.stringify(cleanLair(w.lair)).includes("raider"));const raw=lairView(w.lair,T,1);assert.equal(raw.army.units.length,3);
 // A page that was open before the raiders came reads the list of three and never sees the card of the range.
 assert.deepEqual(raw.army.units.map(u=>u.id),["scout","guard","fang"]);assert.equal(raw.army.range.ready,0);
 await w.act("disband:1.0.2");assert.deepEqual(w.lair.army.units,{scout:4,guard:5,fang:3});await w.act("disband:1.0.0.0");assert.deepEqual(w.lair.army.units,{scout:3,guard:5,fang:3});
 await assert.rejects(w.act("disband:0.0.0.1"),/lair_unavailable/);for(const c of ["disband:1.1","disband:1.1.1.1.1","disband:0.0.0.01"])await assert.rejects(w.act(c),/invalid_request/,c);
 for(const bad of [{scout:1,guard:0,fang:0,raider:-1},{scout:1,guard:0,fang:0,raider:1.5},{scout:1,guard:0,fang:0,archer:1},{scout:1,guard:0,raider:2}])assert.throws(()=>cleanLair({...newLair(T),army:{...emptyArmy(),units:bad}}),/invalid_lair_state/);
});
