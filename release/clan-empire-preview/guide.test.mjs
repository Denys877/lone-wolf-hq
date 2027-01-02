import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {CALM_HOURS,renderGuide} from "./guide-view.mjs";
import {MOVE_CALM} from "../../server/clan-empire/prices.mjs";
// The rules quote the numbers of the game itself, so they cannot grow old.
const folds=root=>root.children[0].children[1].children.filter(n=>n.tag==="details"),group=(root,key)=>folds(root).find(n=>n.dataset.section==="guide-"+key).children[1].children;
test("the rules stand in every language and carry no numbers of their own",async()=>{
 const text=await readFile(new URL("./guide-view.mjs",import.meta.url),"utf8"),laws=[...text.matchAll(/speed:\[([\s\S]*?)\]\],\n  pack:"[^"]+",packs:\[([\s\S]*?)\]\],/g)].map(m=>m[1]+"\n"+m[2]);
 assert.equal(laws.length,6);assert.equal((text.match(/ aim:\[/g)??[]).length,6);
 const used=laws.map(l=>[...l.matchAll(/\$\{([^}]+)\}/g)].map(m=>m[1]));assert.ok(used[0].length>12);
 for(const l of laws){assert.equal((l.match(/^ {3}\[/gm)??[]).length,48);assert.ok(!/\d/.test(l.replace(/\$\{[^}]+\}/g,"")));}
 assert.equal(CALM_HOURS*3600000,MOVE_CALM);
 assert.deepEqual(used[1],used[0]);assert.deepEqual(used[2],used[0]);
});

import {raidExample as ex} from "./guide-view.mjs";
import {applyStrikes} from "../../server/clan-empire/lair/strikes.mjs";
import {newLair,WOOD_CAP,REST_ENERGY,REST_PERCENT,REST_COOLDOWN,YOUNG_REST} from "../../server/clan-empire/lair/rules.mjs";
import {emptyArmy} from "../../server/clan-empire/lair/army.mjs";
import {strikeLoad,STRIKE} from "./map-world.mjs";
test("the raid example matches the server with and without a tight load",()=>{
 const s={...newLair(1),map:{home:15},army:emptyArmy(),wood:ex.wood};
 s.levels.store=WOOD_CAP.indexOf(ex.capacity)+1;
 const loot=carry=>{
  const strike={units:{scout:3,guard:0,fang:0},there:1,attack:100,roll:0,carry,plunder:true};
  const {gold,wood}=applyStrikes(s,[{name:"A",strike}],1,ex.gold).map.log[0];
  return [gold,wood];
 };
 assert.deepEqual(loot(1000),[ex.maxGold,ex.maxWood]);
 assert.deepEqual(loot(ex.load/strikeLoad(1)),[ex.take,ex.take]);
});

import {HEALTH_FULL_MS} from "../../server/clan-empire/health.mjs";
import {DEFAULT_RULES} from "../../server/clan-empire/rules.mjs";
test("recovery help matches the timers before and after onboarding in every language",()=>{
 const doc={createElement(tag){return {ownerDocument:doc,tag,dataset:{},children:[],
  append(...items){this.children.push(...items)},replaceChildren(){this.children=[]},
  setAttribute(){}}}};
 const hour=3600000;
 assert.equal(HEALTH_FULL_MS,100*60000);
 assert.equal(STRIKE.energy*DEFAULT_RULES.regenMs,hour);
 for(const language of ["ru","uk","en","fr","zh","ar"])for(const done of [false,true]){
  const root=doc.createElement("section");
  renderGuide(root,{character:{totalXp:+done},inventory:{items:[{equipped:done}]},
   lair:{founded:done,army:{barracks:{level:1},used:3}}},language);
  const topics=group(root,"recovery").map(p=>p.children[1].children[0].textContent);assert.equal(topics.length,7);
  for(const rule of topics)assert.ok(rule&&!/undefined|NaN/.test(rule));
  const numbers=i=>topics[i].match(/\d+/g).map(Number);
  assert.deepEqual(numbers(0),[100,1,50,50,EASY.at(-1)[0]]);
  assert.deepEqual(numbers(1).filter(n=>n!==1&&n!==10),[REST_COOLDOWN/hour,REST_PERCENT[0],REST_PERCENT.at(-1),STRIKE.den,YOUNG_REST/hour,REST_ENERGY]);
  const {regenMs,maxEnergy}=DEFAULT_RULES;
  assert.deepEqual(numbers(2),[1,regenMs/60000,STRIKE.energy,maxEnergy,maxEnergy*regenMs/hour]);
 }
});

import {siege} from "./guide-view.mjs";
import {FORT} from "./fort-world.mjs";
import {settleForts,fortWorld} from "../../server/clan-empire/lair/forts.mjs";
test("the help tells the chance of a siege the server really gives",()=>{
 const T=FORT.truce,N=6000;let seed=11;const dice=()=>(seed=seed*48271%2147483647);
 for(const n of [1,3,5]){
  let won=0;
  for(let i=0;i<N;i++){
   const squads=Array.from({length:n},(_,k)=>({k:"p"+k,c:"c",n:"W",h:15,u:{scout:0,guard:0,fang:10},a:100,d:40,start:T,there:T+k+1,r:dice(),f:0}));
   const state={palace:true,clan:null,since:0,paid:0,truce:0,tired:0,squads:[],coming:squads,gone:[],log:[]};
   const world=fortWorld({me:"p0",clan:"c",clans:[{id:"c",name:"A",crest:1}],members:squads.map(s=>({k:s.k,c:"c",n:"W"})),forts:[{id:1,state}]});
   if(settleForts(world,T+n+1).world.forts[0].clan==="c")won++;
  }
  assert.ok(Math.abs(100*won/N-siege(100,n))<2.5,n+": "+100*won/N+" / "+siege(100,n));
 }
});

import {RANK} from "./guide-view.mjs";
import {EASY} from "../../server/clan-empire/wilds/animals.mjs";
import {MAX_RANK,rankXp} from "../../server/clan-empire/wilds/engine.mjs";
import {TIERS} from "../../server/clan-empire/wilds/animals.mjs";
test("the help tells the real ranks of a hunter",()=>{
 assert.deepEqual(RANK,{first:rankXp(1),second:rankXp(2),most:MAX_RANK,open:TIERS.filter(t=>t.rank).map(t=>[t.level,t.rank])});
});

import {mayManage} from "./clan-world.mjs";
test("everything about clans stands together, and the roles are the real ones",()=>{
 const doc={createElement(tag){return {ownerDocument:doc,tag,dataset:{},children:[],append(...i){this.children.push(...i)},replaceChildren(){this.children=[]},setAttribute(){}}}};
 for(const [language,title] of [["ru","👥 Всё про клан"],["uk","👥 Усе про клан"],["en","👥 All about clans"],["fr","👥 Tout sur les clans"],["zh","👥 氏族大全"],["ar","👥 كل شيء عن العشائر"]]){
  const root=doc.createElement("section");renderGuide(root,{character:{totalXp:1},inventory:{items:[]}},language);
  const speed=group(root,"speed");
  assert.deepEqual(speed.map(topic=>Array.from(topic.children[0].textContent)[0]),["💎","📯","🌙","🪶"]);
  assert.match(speed[0].children[1].children[0].textContent,/15.*30.*1.*−.*\+/);
  const clan=group(root,"clan");
  assert.equal(folds(root).at(-1).children[0].textContent,title);assert.equal(clan.length,12);
  assert.match(clan[1].children[0].textContent,/^👑/);assert.match(clan[6].children[0].textContent,/^🏰/);
  // Every long text waits behind its own arrow, closed at first.
  const all=folds(root).flatMap(f=>f.children[1].children);assert.equal(folds(root).length,4);assert.equal(all.length,7+4+32+2+12);
  assert.ok([...folds(root),...all].every(f=>f.tag==="details"&&f.open===false));for(const f of all)assert.ok(f.children[1].children[0].textContent.length>20&&!/undefined|NaN|\$\{/.test(f.children[1].children[0].textContent));
 }
 const acts=["raise","lower","lead","grow","kick"],can=(role,target)=>acts.filter(a=>mayManage(role,a,target));
 assert.deepEqual([can("officer","member"),can("officer","officer"),can("member","member")],[["kick"],[],[]]);
 assert.deepEqual([can("leader","member"),can("leader","officer")],[["raise","lead","grow","kick"],["lower","lead","grow","kick"]]);
});
import {CLIMB} from "./guide-view.mjs";
import {STEEP} from "../../server/clan-empire/rules.mjs";
test("the help tells the real level from which experience costs more",()=>assert.deepEqual({...CLIMB},{...STEEP}));
