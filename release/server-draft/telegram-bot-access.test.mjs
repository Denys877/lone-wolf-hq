import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {accessDenied} from "./telegram-bot/access.mjs";
function database({locked=false,blocked=false,failure=null}={}){
 return {from(table){
  const result=table==="fortress_state"?{data:{locked},error:failure}:{data:blocked?{until_at:"2099-01-01"}:null,error:failure};
  const q={select:()=>q,eq:()=>q,gt:()=>q,single:async()=>result,maybeSingle:async()=>result};return q;
 }};
}
const ask=(rank,raw,callback=false,state={})=>accessDenied(database(state),rank&&{id:7,rank},raw,raw.split(" ")[0].toLowerCase(),callback);
test("lockdown stops every way to change data, for ALPHA too",async()=>{
 const state={locked:true};
 for(const rank of ["ALPHA","OFFICER"]){
  for(const raw of ["/addpoints 5 10 win","/removepoints","/award","/bind 5 6","/promote 5"])assert.equal(await ask(rank,raw,false,state),"lockdown",raw);
  for(const raw of ["a:token:ok","w:ok:token","z:ok:token"])assert.equal(await ask(rank,raw,true,state),"lockdown",raw);
  assert.equal(await ask(rank,"reason typed for a draft",false,state),"lockdown");
 }
});
test("reading still works in a lockdown and changes work without one",async()=>{
 for(const raw of ["/start","/members","/history 5","/admin","/cancel"])assert.equal(await ask("OFFICER",raw,false,{locked:true}),null,raw);
 assert.equal(await ask("FANG","hello",false,{locked:true}),null);
 assert.equal(await ask("OFFICER","/addpoints 5 10 win"),null);
 assert.equal(await ask("ALPHA","a:token:ok",true),null);
});
test("a personal block covers officers but never ALPHA; guests are untouched",async()=>{
 assert.equal(await ask("OFFICER","/members",false,{blocked:true}),"blocked");
 assert.equal(await ask("ALPHA","/members",false,{blocked:true}),null);
 assert.equal(await ask(null,"/start",false,{blocked:true,locked:true}),null);
});
test("an unreadable or unexpected state never allows a change",async()=>{
 await assert.rejects(ask("ALPHA","/addpoints",false,{failure:Error("db")}),/db/);
 assert.equal(await ask("ALPHA","/addpoints",false,{locked:null}),"lockdown");
});
test("the gate runs before the first draft or member write",async()=>{
 const source=await readFile(new URL("./telegram-bot/index.ts",import.meta.url),"utf8");
 const gate=source.indexOf("await accessDenied(");
 assert.ok(gate>0);
 for(const write of ["bot_award_drafts","bot_admin_drafts","bot_points_drafts","process_points_update","process_admin_update","confirm_award_draft"])assert.ok(source.indexOf(write)>gate,write);
});
