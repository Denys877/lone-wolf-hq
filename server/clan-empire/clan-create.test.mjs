import test from "node:test";
import assert from "node:assert/strict";
import {prepareClanCreation,clanNameKey} from "./clan-create.mjs";
test("normalizes names and assigns founder as leader",()=>{
 assert.deepEqual(prepareClanCreation({playerId:"p1",name:"  Silver  Pack ",description:" Welcome "}),{name:"Silver Pack",nameKey:"silver pack",description:"Welcome",founderId:"p1",founderRole:"leader"});
 assert.equal(clanNameKey("ＳＩＬＶＥＲ Pack"),"silver pack");
});
test("reserves historical clan name",()=>{
 for(const name of ["LONE WOLF","lone-wolf","Lone_Wolf","LoneWolf"]) assert.throws(()=>prepareClanCreation({playerId:"p1",name}),/reserved_clan_name/);
});
test("rejects invalid founder, name and description",()=>{
 for(const input of [{playerId:"",name:"Silver Pack"},{playerId:"p1",name:"<script>"},{playerId:"p1",name:"Silver Pack",description:"a".repeat(501)},{playerId:"p1",name:"Silver Pack",description:42}]) assert.throws(()=>prepareClanCreation(input));
});
