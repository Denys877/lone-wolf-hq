import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {DEFAULT_RULES,xpThreshold} from "./rules.mjs";
import {createEncounters} from "./hunt-encounter.mjs";
import {createHuntService} from "./hunt-service.mjs";
import {createCharacterApi} from "./character-api.mjs";

export function fixture(random=()=>0.8){
 const character={rules:DEFAULT_RULES,state:{energy:100,energyAt:0,health:100,healthAt:0,totalXp:0}};
 const ledger=new Map(), rewards=[];
 const tx={lockCharacter:async()=>character,readReceipt:key=>ledger.get(key),serverTime:()=>1000,
  insertReceipt:(id,result)=>{assert(!ledger.has(id));ledger.set(id,result);},
  saveState:value=>character.state=value,creditReward:(_,v)=>rewards.push(v)};
 const hunt=createHuntService({verifySession:async()=>({provider:"telegram",subject:"1"}),store:{transaction:(_,fn)=>fn(tx)},enableRewards:true,encounter:createEncounters(random)});
 const id=randomUUID();
 const play=(turn,move="strike",fight=id)=>hunt({requestId:turn===1?id:randomUUID(),enemyId:"forest_beast",turn,move,...(turn>1?{fight}:{})});
 return {character,ledger,rewards,play,hunt,id};
}
test("guard a rush, punish the opening, settle only once",async()=>{
 const {character,ledger,rewards,play}=fixture();
 const a=await play(1);
 assert.equal(a.intent,"rush");
 assert.equal(ledger.size,0);
 assert.deepEqual(await play(1),a);
 await assert.rejects(play(3),/enemy_unavailable/);
 await assert.rejects(play(2,"power",randomUUID()),/enemy_unavailable/);
 const b=await play(2,"guard");
 assert.equal(b.intent,"open");
 assert.deepEqual(await play(2,"escape"),b);
 const c=await play(3,"power");
 assert.equal(c.victory,true);
 assert.deepEqual(await play(3,"power"),c);
 assert.equal(ledger.size,1);
 assert.equal(rewards.length,1);
 assert.equal(character.state.energy,90);
 assert.equal(character.state.totalXp,20);
});
test("a missed power attack can cause defeat with no reward",async()=>{
 const {character,rewards,play}=fixture(()=>0);
 let r;
 for(let i=1;i<=12;i++){r=await play(i,"power");if(!r.ongoing)break;}
 assert.equal(r.victory,false);
 assert.equal(character.state.health,0);
 assert.equal(character.state.energy,90);
 assert.equal(rewards.length,0);
 assert.equal(r.xp,0);
});
test("retreat charges once and keeps damage",async()=>{
 const {play,character,rewards}=fixture();
 const start=await play(1);
 assert.equal((await play(2,"escape")).escaped,true);
 await play(2,"escape");
 assert.equal(character.state.health,start.rounds[0].health);
 assert.equal(character.state.energy,90);
 assert.equal(rewards.length,0);
});
test("no energy or locked enemy",async()=>{
 const {play,hunt,character}=fixture();
 await assert.rejects(hunt({requestId:randomUUID(),enemyId:"wild_wolf"}),/enemy_unavailable/);
 character.state.energy=9;
 await assert.rejects(play(1),/insufficient_energy/);
});
test("HTTP accepts turn commands and rejects client damage",async()=>{
 const {hunt,id}=fixture();
 const origin="https://game.example";
 const api=createCharacterApi({allowedOrigins:[origin],rateLimit:async()=>true,service:{get(){},register(){}},huntService:hunt});
 const post=(extra)=>api(new Request(origin+"/v1/hunt/resolve",{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({proof:"test",enemyId:"forest_beast",requestId:id,move:"strike",turn:1,...extra})}),{rateKey:"test"});
 assert.equal((await post({dealt:9000})).status,400);
 const a=await post({});
 assert.equal(a.status,200);
 assert.equal((await a.json()).hunt.intent,"rush");
 const b=await post({fight:id,requestId:randomUUID(),turn:2,move:"guard"});
 assert.equal((await b.json()).hunt.intent,"open");
});
test("a new hunt after settlement gets its own ledger key",async()=>{
 const {hunt,play,ledger}=fixture();
 await play(1); await play(2,"escape");
 const requestId=randomUUID();
 const second=await hunt({requestId,enemyId:"forest_beast",move:"guard"});
 assert.equal(second.fight,requestId);
 assert.equal(ledger.size,1);
});
test("every enemy supports a full encounter at its unlock level",async()=>{
 for(const [enemyId,level] of Object.entries({forest_beast:1,wild_wolf:5,dark_hunter:10,pack_leader:25,ancient_predator:50})){
  const {hunt,character,ledger}=fixture();
  character.state.totalXp=xpThreshold(level);
  character.state.health=100+10*(level-1);
  let result;
  for(let turn=1;turn<=12;turn++){
   const move=result?.intent==="rush"?"guard":result?.intent==="open"?"power":"strike";
   result=await hunt({requestId:randomUUID(),enemyId,move,turn,fight:result?.fight});
   if(!result.ongoing)break;
  }
  assert.equal(result.victory,true,enemyId);
  assert.equal(ledger.size,1);
 }
});
test("scout is free and cannot reroll or forge an opening",async()=>{
 const {character,ledger,play,hunt}=fixture(()=>0);
 const first=await play(1,"scout");
 assert.equal(first.scene,"snare");
 assert.deepEqual(await hunt({requestId:randomUUID(),enemyId:"forest_beast",move:"scout"}),first);
 assert.equal(ledger.size,0);
 assert.equal(character.state.energy,100);
 await assert.rejects(play(1,"ridge"),/enemy_unavailable/);
 const result=await play(1,"snare");
 assert.equal(result.rounds[0].received,0);
 assert.equal(result.rounds[0].dealt,6);
 assert.deepEqual(await play(1,"snare"),result);
 await assert.rejects(play(2,"snare"),/enemy_unavailable/);
 await play(2,"escape");
 assert.equal(character.state.energy,90);
});
test("ridge, fog, cache and quiet trail resolve on the server",async()=>{
 for(const [roll,move,damage,taken] of [[.25,"ridge",16,26],[.45,"fog",4,0],[.65,"cache",20,0],[.65,"cache",0,13],[.95,"quiet",8,13]]){
  const values=[roll,damage ? 0.8 : 0.1];
  const {play}=fixture(()=>values.shift()??0);
  assert.equal((await play(1,"scout")).scene,move);
  const r=await play(1,move==="quiet"?"strike":move);
  assert.equal(r.rounds[0].dealt,damage);
  assert.equal(r.rounds[0].received,taken);
  if(move==="fog")assert.equal(r.intent,"open");
 }
});

test("scout and retries do not reload equipment; only new moves read current server stats",async()=>{
 const character={rules:DEFAULT_RULES,state:{energy:100,energyAt:0,health:100,healthAt:0,totalXp:0}};
 let reads=0;
 const ledger=new Map(),encounter=createEncounters(()=>0.8);
 const tx={lockCharacter:async()=>character,readReceipt:key=>ledger.get(key),serverTime:()=>1000,
  readEquipmentBonuses:async()=>{reads++;return {strength:0,defense:0,endurance:0};},
  insertReceipt:(id,result)=>ledger.set(id,result),saveState:value=>character.state=value};
 const hunt=createHuntService({verifySession:async()=>({provider:"telegram",subject:"1"}),store:{transaction:(_,fn)=>fn(tx)},enableEquipment:true,encounter});
 const requestId=randomUUID(),base={requestId,enemyId:"forest_beast",turn:1};
 await hunt({...base,move:"scout"});assert.equal(reads,0);
 const start=await hunt({...base,move:"strike"});assert.equal(reads,1);
 assert.equal(await encounter.hasActive("1",1000,id=>ledger.get(id)),true);
 assert.deepEqual(await hunt({...base,move:"strike"}),start);assert.equal(reads,1);
 const finish={...base,requestId:randomUUID(),turn:2,fight:requestId,move:"escape"};
 const receipt=await hunt(finish);assert.equal(reads,2);
 assert.equal(await encounter.hasActive("1",1000,id=>ledger.get(id)),false);
 assert.deepEqual(await hunt(finish),receipt);assert.equal(reads,2);
});

// Models one committed character row; a failed transaction restores it.
function durable(random=()=>0.8){
 const row={hunt:null},character={rules:DEFAULT_RULES,state:{energy:100,energyAt:0,health:100,healthAt:0,totalXp:0}};
 const ledger=new Map();let fail=false,now=1000,encounter=createEncounters(random);
 const tx={lockCharacter:async()=>character,readReceipt:id=>ledger.get(id),serverTime:()=>now,
  insertReceipt:(id,r)=>{if(fail)throw Error("db_down");ledger.set(id,r);},saveState:s=>character.state=s,
  readBattle:async()=>structuredClone(row.hunt),saveBattle:async v=>{row.hunt=structuredClone(v);}};
 const transaction=async(_,fn)=>{const before=[structuredClone(row.hunt),character.state];
  try{return await fn(tx);}catch(e){[row.hunt,character.state]=before;throw e;}};
 const id=randomUUID();
 const play=(turn,move="strike",extra={})=>createHuntService({verifySession:async()=>({provider:"telegram",subject:"1"}),store:{transaction},encounter})
  ({requestId:turn===1?id:randomUUID(),enemyId:"forest_beast",turn,move,...(turn>1?{fight:id}:{}),...extra});
 return {row,character,ledger,play,id,restart:()=>{encounter=createEncounters(random);},fail:v=>{fail=v;},wait:ms=>{now+=ms;},
  busy:()=>encounter.hasActive("1",now,async i=>ledger.get(i),tx.readBattle)};
}
test("a saved fight continues after a restart and cannot be replaced",async()=>{
 const f=durable(),first=await f.play(1);
 f.restart();
 assert.equal(await f.busy(),true);
 assert.deepEqual(await f.play(1),first);
 assert.deepEqual(await f.play(1,"strike",{requestId:randomUUID()}),first);
 assert.equal((await f.play(2,"guard")).intent,"open");
 f.restart();
 assert.equal((await f.play(3,"power")).victory,true);
 assert.equal(f.row.hunt,null);assert.equal(await f.busy(),false);assert.equal(f.ledger.size,1);
 assert.equal(f.character.state.energy,90);
});
test("a failed commit keeps the last saved round",async()=>{
 const f=durable();await f.play(1);const saved=await f.play(2,"guard");
 f.fail(true);await assert.rejects(f.play(3,"power"),/db_down/);f.fail(false);
 assert.deepEqual(f.row.hunt.battle.result,saved);
 assert.equal((await f.play(3,"power")).victory,true);
});
test("a restart cannot reroll a scouted trail; an old fight expires",async()=>{
 const values=[0,0.9],f=durable(()=>values.shift()??0.8),seen=await f.play(1,"scout");
 f.restart();assert.deepEqual(await f.play(1,"scout"),seen);
 await f.play(1,"snare");
 f.wait(1800000);assert.equal(await f.busy(),false);
 await assert.rejects(f.play(2),/enemy_unavailable/);
});
test("classic enemies grow with the hunter, keep one size per fight and pay more",async()=>{
 const start=async level=>{
  const f=fixture(()=>0.5);f.character.state.totalXp=xpThreshold(level);f.character.state.health=100+10*(level-1);
  return {...f,first:await f.play(1)};
 };
 const novice=await start(1),grown=await start(11),strong=await start(40);
 assert.equal(novice.first.enemyMax,35);
 assert.ok(grown.first.enemyMax>novice.first.enemyMax&&strong.first.enemyMax>grown.first.enemyMax);
 // A beast no longer falls in one blow and a plain attack always costs something.
 for(const {first} of [grown,strong]){assert.equal(first.ongoing,true);assert.ok(first.rounds[0].received>=10);}
 let r=grown.first;
 for(let turn=2;r.ongoing;turn++){r=await grown.play(turn,r.intent==="rush"?"guard":r.intent==="open"?"power":"strike");assert.equal(r.enemyMax,grown.first.enemyMax);}
 assert.equal(r.victory,true);assert.equal(r.xp,30);assert.equal(grown.rewards[0].gold,15);
});
test("a fight saved before enemies grew still finishes",async()=>{
 const f=durable();await f.play(1);delete f.row.hunt.battle.result.enemyMax;
 assert.equal((await f.play(2,"guard")).enemyMax,undefined);
 const end=await f.play(3,"power");assert.equal(end.victory,true);assert.equal(end.rounds.length,3);
});
