import test from "node:test";
import assert from "node:assert/strict";
import {DAILY_SQL,createDailyLoginStore} from "./daily-login-store.mjs";

function setup(step,fail=false){
 const receipts=new Map(),credits=[];
 let claimed=false;
 const store=createDailyLoginStore({transaction:fn=>fn(async(sql,args)=>{
  if(sql===DAILY_SQL.account)return [{account_id:"player"}];
  assert.equal(args[0],"player");
  if(sql===DAILY_SQL.receipt)return receipts.has(args[1])?[{result:receipts.get(args[1])}]:[];
  if(sql===DAILY_SQL.claim){
   const result={step,day:"2026-03-01",gold:step===7?60:10,alreadyClaimed:claimed};
   claimed=true;
   return [{result}];
  }
  if(sql===DAILY_SQL.bonus){
   assert.match(sql,/10::bigint/);
   if(fail)return [];
   credits.push(args);
   return [{balance:{crystals:10}}];
  }
  if(sql===DAILY_SQL.insert){
   receipts.set(args[1],{day:args[2],step,alreadyClaimed:args[3]});
   return [{}];
  }
  throw Error("unexpected_sql");
 })},{enableCrystals:true});
 return {credits,claim:id=>store.claim({provider:"telegram",subject:"1"},id)};
}
test("a server-confirmed seventh day credits once across retries and new requests",async()=>{
 const {claim,credits}=setup(7);
 await claim("a");await claim("a");
 assert.equal((await claim("b")).alreadyClaimed,true);
 assert.deepEqual(credits,[["player","2026-03-01"]]);
});
test("no crystals on other days",async()=>{
 for(let i=1;i<7;i++){
  const {claim,credits}=setup(i);
  await claim("a");assert.equal(credits.length,0);
 }
});
test("failed credit aborts the claim transaction",async()=>{
 await assert.rejects(setup(7,true).claim("a"),/daily_bonus_failed/);
});
