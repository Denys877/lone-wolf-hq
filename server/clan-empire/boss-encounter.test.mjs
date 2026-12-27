import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {BOSSES,BOSS_BATTLE,BOSS_ENERGY} from "./boss.mjs";
import {DEFAULT_RULES,progression,xpThreshold} from "./rules.mjs";
import {ITEM_CATALOG} from "./item-catalog.mjs";
import {createEncounters} from "./hunt-encounter.mjs";
import {createHuntService} from "./hunt-service.mjs";
import {bossTrophies,createSnapshotV2Service} from "./snapshot-v2-service.mjs";
import {validateHunt} from "../../release/clan-empire-preview/hunt-client.mjs";
import {bossActions} from "../../release/clan-empire-preview/boss-actions.mjs";
import {pendingKey,createPendingOperation} from "../../release/clan-empire-preview/pending-operation.mjs";

function gear(level){
 const sum={strength:0,defense:0,endurance:0};
 for(const slot of new Set(ITEM_CATALOG.map(t=>t.slot))){
  const item=ITEM_CATALOG.filter(t=>t.slot===slot&&t.minLevel<=level).sort((a,b)=>b.minLevel-a.minLevel)[0];
  for(const [k,v] of Object.entries(item.bonuses))if(k in sum)sum[k]+=v;
 }
 return sum;
}
function fixture(level,{random=()=>0.8,equipped=true,enableBosses=true}={}){
 const totalXp=xpThreshold(level);
 const character={rules:DEFAULT_RULES,state:{energy:100,energyAt:0,health:progression(totalXp).stats.health,healthAt:0,totalXp}};
 const ledger=new Map(),gold=[],materials=[];
 const tx={lockCharacter:async()=>character,readReceipt:id=>ledger.get(id),serverTime:()=>1000,readEquipmentBonuses:async()=>equipped?gear(level):{strength:0,defense:0,endurance:0},
  insertReceipt:(id,r)=>{assert(!ledger.has(id));ledger.set(id,r);},saveState:s=>character.state=s,
  creditReward:(_,v)=>gold.push(v),creditMaterials:(_,v)=>materials.push(v)};
 const hunt=createHuntService({verifySession:async()=>({provider:"telegram",subject:"1"}),store:{transaction:(_,fn)=>fn(tx)},
  enableRewards:true,enableEquipment:true,enableMaterials:true,enableBosses,encounter:createEncounters(random)});
 async function fight(enemyId,choose){
  let r;
  for(let turn=1;turn<=12;turn++){
   const last={requestId:randomUUID(),enemyId,move:choose(r),turn,...(r?{fight:r.fight}:{})};
   r=await hunt(last);r=structuredClone(r);
   if(!r.ongoing)return {result:r,replay:()=>hunt(last)};
  }
 }
 return {character,ledger,gold,materials,hunt,fight};
}
const smart=r=>r?.intent==="rush"?"guard":r?.intent==="open"?"power":"strike";
function rng(seed){return ()=>{seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296;};}

test("the dark moon adds essence to a beaten boss, other moons do not",async()=>{
 const play=async moon=>{
  const character={rules:DEFAULT_RULES,state:{energy:100,energyAt:0,health:progression(9e6).stats.health,healthAt:0,totalXp:9e6}},paid=[],ledger=new Map();
  const tx={lockCharacter:async()=>character,readReceipt:id=>ledger.get(id),serverTime:()=>1000,readEquipmentBonuses:async()=>({strength:900,defense:0,endurance:0}),insertReceipt:(id,r)=>ledger.set(id,r),saveState:s=>character.state=s,creditReward:()=>{},creditMaterials:(_,v)=>paid.push(v)};
  const hunt=createHuntService({verifySession:async()=>({provider:"telegram",subject:"1"}),store:{transaction:(_,fn)=>fn(tx)},enableRewards:true,enableEquipment:true,enableMaterials:true,enableBosses:true,random:()=>.4,moonAt:()=>moon,encounter:createEncounters(()=>.9)});
  const last={requestId:randomUUID(),enemyId:"forest_guardian",move:"strike",turn:1},r=await hunt(last);assert.equal(r.victory,true);
  assert.deepEqual(await hunt(last),r);assert.equal(paid.length,1);return [paid[0].essence,r.moon?.id,r.xp];
 };
 assert.deepEqual(await play("dark"),[2,"dark",90]);assert.deepEqual(await play("silver"),[1,undefined,90]);
});
test("every boss can be beaten at its level with fitting gear and pays once",async()=>{
 for(const [index,boss] of Object.values(BOSSES).entries()){
  const f=fixture(boss.minLevel,{random:rng(7)});
  const {result,replay}=await f.fight(boss.id,smart);
  assert.equal(result.victory,true,boss.id);
  assert.equal(result.enemyMax,boss.health*BOSS_BATTLE.health);
  assert.deepEqual(validateHunt(result,boss.id).reward,{gold:boss.gold,crystals:0});
  assert.deepEqual(result.materials,{essence:index+1,fang:index+1});
  assert.equal(f.character.state.energy,100-BOSS_ENERGY);
  assert.equal(f.character.state.totalXp,xpThreshold(boss.minLevel)+boss.xp);
  await replay();
  assert.equal(f.ledger.size,1);assert.equal(f.gold.length,1);assert.equal(f.materials.length,1);
 }
});
test("without gear most fights at the unlock level are lost, without a reward",async()=>{
 let wins=0,lost=null;
 for(let i=1;i<=60;i++){
  const boss=Object.values(BOSSES)[i%5],f=fixture(boss.minLevel,{random:rng(i*977),equipped:false});
  const {result}=await f.fight(boss.id,smart);
  if(result.victory)wins++;else lost={f,result};
 }
 assert.ok(wins<=12,"wins "+wins);
 assert.deepEqual(lost.result.reward,{gold:0,crystals:0});assert.deepEqual(lost.result.materials,{});assert.equal(lost.result.xp,0);
});
test("a boss becomes enraged below half health and then charges",async()=>{
 const f=fixture(10,{random:()=>0.6});
 let r=await f.hunt({requestId:randomUUID(),enemyId:"forest_guardian",move:"strike",turn:1}),turn=1;
 assert.equal(r.enraged,undefined);
 while(r.rounds.at(-1).enemyHealth*2>r.enemyMax)r=await f.hunt({requestId:randomUUID(),enemyId:"forest_guardian",move:smart(r),turn:++turn,fight:r.fight});
 assert.equal(r.enraged,true);
 assert.equal(validateHunt(r,"forest_guardian").enraged,true);
});
test("locked level, low energy, disabled server and unknown ids are refused before any charge",async()=>{
 const start=(f,enemyId)=>f.hunt({requestId:randomUUID(),enemyId,move:"strike",turn:1});
 await assert.rejects(start(fixture(4),"forest_guardian"),/enemy_unavailable/);
 await assert.rejects(start(fixture(100,{enableBosses:false}),"dark_lord"),/enemy_unavailable/);
 await assert.rejects(start(fixture(100),"constructor"),/enemy_unavailable/);
 const f=fixture(5);f.character.state.energy=BOSS_ENERGY-1;
 await assert.rejects(start(f,"forest_guardian"),/insufficient_energy/);
 assert.equal(f.ledger.size,0);
});
test("trophies reach the client only when the server supports bosses",async()=>{
 assert.deepEqual(bossTrophies({forest_guardian:2,wild_wolf:9}),{forest_guardian:2,blood_fang:0,cursed_werewolf:0,ancient_alpha:0,dark_lord:0});
 assert.throws(()=>bossTrophies({dark_lord:-1}),/invalid_snapshot/);
 assert.equal(typeof createSnapshotV2Service({verifySession(){},query(){}}),"function");
 const character={level:15,energy:50,health:10};
 assert.deepEqual(bossActions({character}),[]);
 const list=bossActions({character,bosses:bossTrophies({forest_guardian:2})},"ru");
 assert.equal(list.length,5);
 assert.equal(list[0].label,"Лесной страж · 20 энергии · 🏆 2");
 assert.deepEqual(list.map(a=>a.disabled),[false,false,true,true,true]);
 assert.ok(bossActions({character:{...character,energy:19},bosses:{}}).every(a=>a.disabled));
});
test("the longest boss command fits the durable journal; bad boss health is rejected",()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const op={kind:"hunt",args:["cursed_werewolf:2:12:"+randomUUID()],requestId:randomUUID()};
 createPendingOperation({storage,gameId:"g",locks:null}).save(op);
 assert.deepEqual(JSON.parse(map.get(pendingKey("g"))),op);
 const r={enemyId:"dark_lord",victory:false,xp:0,level:100,fight:randomUUID(),ongoing:true,intent:"rush",enemyMax:10,rounds:[{turn:1,move:"strike",intent:"strike",dealt:1,received:1,health:5,enemyHealth:11}]};
 assert.throws(()=>validateHunt(r,"dark_lord"),/invalid_response/);
});
