import test from "node:test";
import assert from "node:assert/strict";
import {awardLockedHuntLoot,LOOT_SQL} from "./loot-store.mjs";
const base={accountId:"account",requestId:"request",level:1,random:()=>0};
test("existing receipt prevents reroll including empty loot",async()=>{
 for(const item_id of [null,"item"]){
 const result=await awardLockedHuntLoot({...base,random:()=>assert.fail("reroll"),query:async(sql,args)=>{assert.equal(sql,LOOT_SQL.receipt);assert.deepEqual(args,["account","request"]);return [{item_id}];}});
 assert.equal(result,item_id);
 }
});
test("winning hunt records owned item and receipt",async()=>{
 const calls=[];
 const result=await awardLockedHuntLoot({...base,query:async(sql,args)=>{
 calls.push(sql);assert.equal(args[0],"account");
 if(sql===LOOT_SQL.receipt)return [];
 if(sql===LOOT_SQL.hunt)return [{result:{victory:true}}];
 if(sql===LOOT_SQL.count)return [{count:0}];
 if(sql===LOOT_SQL.item){assert.match(args[1],/_common$/);return [{id:"item"}];}
 if(sql===LOOT_SQL.record){assert.equal(args[2],"item");return [{item_id:"item"}];}
 assert.fail("unexpected SQL");
 }});
 assert.equal(result,"item");assert.deepEqual(calls,[LOOT_SQL.receipt,LOOT_SQL.hunt,LOOT_SQL.count,LOOT_SQL.item,LOOT_SQL.record]);
});
test("defeat records null without creating item",async()=>{
 const result=await awardLockedHuntLoot({...base,random:()=>assert.fail("unexpected roll"),query:async(sql,args)=>{
 if(sql===LOOT_SQL.receipt)return [];
 if(sql===LOOT_SQL.hunt)return [{result:{victory:false}}];
 if(sql===LOOT_SQL.count)return [{count:0}];
 if(sql===LOOT_SQL.record){assert.equal(args[2],null);return [{item_id:null}];}
 assert.fail("unexpected SQL");
 }});
 assert.equal(result,null);
});
test("missing hunt cannot award loot",async()=>{
 await assert.rejects(awardLockedHuntLoot({...base,query:async()=>[]}),/invalid_hunt_receipt/);
});
