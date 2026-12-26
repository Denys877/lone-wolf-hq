import test from "node:test";
import assert from "node:assert/strict";
import {createAccess,inviteCode,PENDING_MS,DENIED_MS} from "./access.mjs";
const code=inviteCode("s".repeat(32));
function world(o={}){
 const w={now:1e9,wolves:new Set(o.wolves),queries:0,saved:o.saved};
 w.a=createAccess({listed:s=>s==="1",blocked:s=>s==="9",invite:code,limit:3,now:()=>w.now,
  roleQuery:async(role,sql,[p,s])=>{assert.equal(role+p,"clan_empire_runtimetelegram");w.queries++;return {rows:[{character:w.wolves.has(s)?{}:null}]};},
  countPlayers:async()=>w.saved===undefined?w.wolves.size:w.saved,...o.options});
 return w;
}
test("invite code is stable, replaceable and fits a Telegram link",()=>{
 assert.match(code,/^[A-Za-z0-9_-]{16}$/);assert.equal(inviteCode("s".repeat(32)),code);
 assert.notEqual(inviteCode("s".repeat(32),"2"),code);assert.notEqual(inviteCode("t".repeat(32)),code);
});
test("link admits newcomers; without it only known players enter; blocking always wins",async()=>{
 const w=world({wolves:["5","9"]});
 assert.equal(await w.a.admit("1"),null);assert.equal(await w.a.admit("5"),null);
 for(const c of [undefined,null,"",code+"x",code.toLowerCase()+"!"])assert.equal(await w.a.admit("7",c),"INVITE");
 assert.equal(await w.a.allow("7"),false);
 assert.equal(await w.a.admit("7",code),null);assert.equal(await w.a.allow("7"),true);
 assert.equal(await w.a.admit("9",code),"INVITE");assert.equal(await w.a.allow("9"),false);
 const q=w.queries;await w.a.allow("5");assert.equal(w.queries,q);
 const off=world({options:{invite:null}});assert.equal(await off.a.admit("7",null),"INVITE");assert.equal(await off.a.admit("7",code),"INVITE");
});
test("places are limited even for simultaneous arrivals and return when unused",async()=>{
 const w=world({wolves:["5"]});
 assert.deepEqual((await Promise.all(["11","12","13","14"].map(s=>w.a.admit(s,code)))).sort(),["FULL","FULL",null,null]);
 w.wolves.add("11");assert.equal(await w.a.allow("11"),true);
 w.now+=PENDING_MS+1;assert.equal(await w.a.allow("12"),false);assert.equal(await w.a.allow("11"),true);
 assert.equal(await w.a.admit("15",code),null);assert.equal(await w.a.admit("16",code),"FULL");
 for(const saved of [null,NaN])assert.equal(await world({options:{countPlayers:async()=>saved}}).a.admit("7",code),"FULL");
});
test("repeated refusals do not load the database; failures are not refusals",async()=>{
 const w=world();for(let i=0;i<50;i++)assert.equal(await w.a.admit("7"),"INVITE");
 assert.equal(w.queries,1);w.now+=DENIED_MS+1;await w.a.admit("7");assert.equal(w.queries,2);
 const bad=createAccess({listed:()=>false,limit:3,roleQuery:async()=>{throw Error("db");},countPlayers:async()=>0});
 await assert.rejects(bad.admit("7"),/db/);
});
