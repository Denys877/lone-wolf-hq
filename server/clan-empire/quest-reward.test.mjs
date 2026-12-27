import test from "node:test";
import assert from "node:assert/strict";
import {createQuestReward,QUEST_REWARD_SQL} from "./quest-reward.mjs";
import {CHRONICLE_SQL} from "./chronicle-store.mjs";
const R={max_energy:100,regen_ms:300000,hunt_cost:10,pvp_cost:20,training_cost:5,xp_base:100,max_level:100};
for(const k of ["health","strength","defense","endurance"]){R["base_"+k]=10;R[k+"_per_level"]=1;}
function setup(result,{heroes=1}={}){
 const calls=[];
 const claim=createQuestReward({verifySession:async p=>{if(p!=="good")throw Error("invalid_credentials");return {provider:"telegram",subject:"7"};},driver:{transaction:fn=>fn(async(sql,args)=>{
  calls.push([sql,args]);
  if(sql===QUEST_REWARD_SQL.lock)return Array(heroes).fill({account_id:"acc",total_xp:"0",rules:R});
  if(sql===QUEST_REWARD_SQL.claim)return [{result}];
  return [{}];
 })}});
 return {claim,calls,told:()=>calls.filter(c=>c[0]===CHRONICLE_SQL.insert).map(c=>c[1][2])};
}
const fresh={alreadyClaimed:false,reward:{gold:15,crystals:0,xp:30},startMs:1798329600000};
test("a paid quest is written down once; a repeated one leaves no trace",async()=>{
 const a=setup(fresh);assert.deepEqual(await a.claim("good","daily_hunts"),{questId:"daily_hunts",alreadyClaimed:false,reward:{gold:15,crystals:0,xp:30}});
 assert.ok(a.told().includes("quest_claim"));assert.deepEqual(a.calls[1],[QUEST_REWARD_SQL.claim,["acc","daily_hunts"]]);
 const b=setup({...fresh,alreadyClaimed:true});assert.equal((await b.claim("good","daily_hunts")).alreadyClaimed,true);assert.deepEqual(b.told(),[]);
});
test("unknown quests, strangers and any crystals are refused",async()=>{
 const a=setup(fresh);for(const id of ["toString","",null,"daily"])await assert.rejects(a.claim("good",id),/unknown_quest/);
 await assert.rejects(a.claim("bad","daily_hunts"),/invalid_credentials/);assert.deepEqual(a.calls,[]);
 await assert.rejects(setup(fresh,{heroes:0}).claim("good","daily_hunts"),/unknown_character/);
 await assert.rejects(setup({...fresh,reward:{gold:100,crystals:1,xp:150}}).claim("good","weekly_hunts"),/invalid_database_response/);
});
