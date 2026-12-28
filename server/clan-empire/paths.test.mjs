import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {newLair,cleanLair,lairView,nextCost} from "./lair/rules.mjs";
import {emptyArmy,addHurt,UNIT} from "./lair/army.mjs";
import {defenders} from "./lair/strikes.mjs";
import {forget,learn,talent} from "./lair/paths.mjs";
import {createLairService} from "./lair/service.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
import {validateLair} from "../../release/clan-empire-preview/lair-view.mjs";
import {squadOf} from "../../release/clan-empire-preview/map-world.mjs";
import {squadPower} from "./lair/army.mjs";
import {PATH_REST,PATH_MAX,SKILLS,pathPoints} from "../../release/clan-empire-preview/path-world.mjs";
const T=1800000000000,HOUR=3600000,units=(scout,guard,fang)=>({scout,guard,fang});
function world(xp=10500){
 const w={now:T,lair:{...newLair(T),wood:90,levels:{den:3,sawmill:1,store:1,barracks:5},army:{...emptyArmy(),units:units(0,10,10)}}};
 const tx={lockCharacter:async()=>({state:{totalXp:xp,health:100,healthAt:T,energy:100,energyAt:T},rules:DEFAULT_RULES}),serverTime:async()=>w.now,readLair:async()=>structuredClone(w.lair),
  saveLair:async v=>{assert.ok(JSON.stringify(v).length<4096);w.lair=JSON.parse(JSON.stringify(v));},readEquipmentBonuses:async()=>({strength:0,defense:0,endurance:0}),
  readStock:async()=>({hide:99,bone:99,fang:99,ore:99}),spendMaterial:async()=>{},debitGold:async()=>{},creditGold:async()=>{},gainMaterial:async()=>{}};
 const act=createLairService({random:()=>.99,verifySession:async()=>({provider:"telegram",subject:"7"}),store:{transaction:(_,fn)=>fn(tx)}});
 w.act=(command,requestId=randomUUID())=>act({proof:"p",command,requestId});return w;
}
test("points come with levels and never suffice for everything",()=>{
 assert.deepEqual([1,3,4,15,100].map(pathPoints),[0,0,1,3,25]);assert.ok(pathPoints(100)<Object.keys(SKILLS).length*PATH_MAX);
 let s=newLair(T);for(let i=1;i<=5;i++)s=learn(s,"fury",i,100);assert.equal(talent(s,"fury"),10);assert.equal(learn(s,"fury",6,100),null);
});
test("one press teaches one step, points run out, a reset gives them back once a week",async()=>{
 const w=world(),id=randomUUID(),before=lairView(w.lair,T,15);assert.deepEqual([before.paths.points,before.paths.used],[3,0]);
 const r=await w.act("path:back:1",id);assert.deepEqual(await w.act("path:back:1",id),r);
 for(const bad of ["path:back:1","path:back:3"])await assert.rejects(w.act(bad),/lair_unavailable/);
 for(const bad of ["path:back:6","path:toString:1","path:back","path:back:1:1","path-reset:1"])await assert.rejects(w.act(bad),/invalid_request/,bad);
 await w.act("path:back:2");await w.act("path:herbs:1");await assert.rejects(w.act("path:fury:1"),/lair_unavailable/);
 await w.act("path-reset");await assert.rejects(w.act("path-reset"),/lair_unavailable/);assert.equal(lairView(w.lair,T,15).paths.used,0);
 await w.act("path:fury:1");await assert.rejects(w.act("path-reset"),/lair_unavailable/);w.now+=PATH_REST;await w.act("path-reset");assert.equal(forget(w.lair,w.now+PATH_REST),null);
});
test("every skill does exactly what the page says",async()=>{
 const w=world(100000000),plain=structuredClone(w.lair);for(const id of Object.keys(SKILLS))for(let i=1;i<=(id==="fury"?4:4);i++)await w.act(`path:${id}:${i}`);
 const v=validateLair(lairView(w.lair,T,100)),o=validateLair(lairView(plain,T,100));
 assert.equal(v.buildings[1].next.ms,nextCost(w.lair,"sawmill").ms*.92);assert.equal(v.army.units[2].ms,UNIT.fang.ms*.84);
 assert.equal(v.army.power.attack,Math.floor(140*(108+o.army.bonus.attack)/100));assert.equal(v.army.power.carry,Math.floor(20*1.12));assert.ok(v.army.raids[2].loot.wood>=o.army.raids[2].loot.wood);
 assert.equal(defenders(w.lair),Math.floor(defenders(plain)*1.16));
 assert.deepEqual(squadOf(v.army.units.map(u=>({...u,n:u.ready})),v.army.bonus),squadPower(w.lair.army.units,v.army.bonus),"the page counts like the server");
 assert.equal((await w.act("build:sawmill:2")).end,T+v.buildings[1].next.ms);assert.equal((await w.act("train:guard:2")).end,T+2*v.army.units[1].ms);
 await w.act("raid:grove");w.now+=HOUR;const hurt=(await w.act("return")).wounded,ward=lairView(w.lair,w.now,100).army.ward;
 assert.ok(hurt>0);assert.deepEqual(ward.map(h=>[h.units.reduce((a,b)=>a+b),h.from,h.until]),[[hurt,w.now,w.now+3*HOUR*.76]]);
});
test("the infirmary lists every group, old wounds and joined groups included",()=>{
 let hurt=[{units:units(1,0,0),until:T+HOUR}];for(let i=1;i<12;i++)hurt=addHurt(hurt,{units:units(0,1,0),from:T,until:T+3*HOUR+i});
 const s={...newLair(T),levels:{den:3,sawmill:1,store:1,barracks:5},army:{...emptyArmy(),hurt}},v=validateLair(lairView(cleanLair(s),T,1)).army.ward;
 assert.equal(v.reduce((n,h)=>n+h.units[0]+h.units[1],0),12);assert.ok(v.length<=8&&v.every((h,i)=>h.from<=T&&h.until>T&&(!i||h.until>=v[i-1].until)));
 assert.deepEqual(validateLair(lairView({...s,army:{...s.army,hurt:hurt.slice(0,0)}},T,1)).army.ward,[]);
 for(const bad of [{s:{fury:6},at:0},{s:{x:1},at:0},{s:{},at:-1},[]])assert.throws(()=>cleanLair({...newLair(T),paths:bad}),/invalid_lair_state/);
});
