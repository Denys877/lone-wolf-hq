import test from "node:test";
import assert from "node:assert/strict";
import {characterSnapshot,createCharacterService} from "./character-service.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
const id="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const row={gameId:id,nickname:"Wolf",form:"black",totalXp:0,health:100,energy:100,energyAt:1000,now:1000,rules:DEFAULT_RULES};
test("fresh character snapshot",()=>assert.deepEqual(characterSnapshot(row),{gameId:id,nickname:"Wolf",form:"black",appearanceStage:1,level:1,totalXp:0,xpIntoLevel:0,xpToNext:100,health:100,maxHealth:100,energy:100,maxEnergy:100,strength:10,defense:5,endurance:10,nextEnergyInMs:null,serverTime:1000}));
test("energy regenerated on read without mutating state",()=>{
 const r={...row,energy:70,now:451000};const p=characterSnapshot(r);
 assert.equal(p.energy,71);assert.equal(p.nextEnergyInMs,150000);assert.equal(r.energy,70);
});
test("progression from stored XP",()=>{const p=characterSnapshot({...row,totalXp:150});assert.equal(p.level,2);assert.equal(p.xpIntoLevel,50);assert.equal(p.xpToNext,150);assert.equal(p.maxHealth,110);});
test("reject health beyond maximum",()=>assert.throws(()=>characterSnapshot({...row,health:101}),/invalid_character_health/));
test("reject future energy clock",()=>assert.throws(()=>characterSnapshot({...row,energyAt:2000})));
test("private fields excluded",()=>{const p=characterSnapshot({...row,accountId:"private",telegramId:"123"});assert.equal("accountId" in p,false);assert.equal("telegramId" in p,false);assert.equal("rules" in p,false);});
function setup(){let calls=[],registered=false;return {calls,s:createCharacterService({verifyTelegram:async(proof)=>{if(proof!=="valid")throw Error("bad proof");return {provider:"telegram",subject:"123"};},verifyWeb:async()=>({provider:"web",subject:id}),store:{read:async(ids)=>{calls.push(["read",ids]);return registered?row:null;},register:async(ids)=>{calls.push(["register",ids]);registered=true;}}})};}
test("unregistered identity returns null",async()=>{const {s}=setup();assert.equal(await s.get({provider:"telegram",proof:"valid"}),null);});
test("registration uses verified identity, never client subject",async()=>{const {s,calls}=setup();const p=await s.register({provider:"telegram",proof:"valid",subject:"999",accountId:"other"}," Wolf ","black");assert.equal(p.gameId,id);assert.deepEqual(calls,[["register",{provider:"telegram",subject:"123",nickname:"Wolf",form:"black"}],["read",{provider:"telegram",subject:"123"}]]);});
test("web read uses verified UUID",async()=>{const {s,calls}=setup();await s.get({provider:"web",proof:"valid",subject:"999"});assert.deepEqual(calls,[["read",{provider:"web",subject:id}]]);});
test("invalid proof cannot read or register",async()=>{const {s,calls}=setup();await assert.rejects(s.get({provider:"telegram",proof:"bad"}),/bad proof/);await assert.rejects(s.register({provider:"telegram",proof:"bad"},"Wolf","black"),/bad proof/);assert.deepEqual(calls,[]);});
test("invalid nickname cannot register",async()=>{const {s,calls}=setup();await assert.rejects(s.register({provider:"telegram",proof:"valid"},"a","black"),/invalid_nickname/);assert.deepEqual(calls,[]);});

test("linked web and renewed Telegram sessions restore the same stored character",async()=>{
 const stored={...row,totalXp:150,health:85,energy:70,now:451000};
 const reads=[];
 const options={verifyTelegram:async proof=>{assert.equal(proof,"fresh-init");return {provider:"telegram",subject:"123"};},verifyTelegramSession:async proof=>{assert.equal(proof,"renewed-session");return {provider:"telegram",subject:"123"};},verifyWeb:async proof=>{assert.equal(proof,"web-token");return {provider:"web",subject:id};},store:{read:async identity=>{reads.push(identity);return {...stored};},register:async()=>{throw Error("unexpected_registration");}}};
 const first=await createCharacterService(options).get({provider:"telegram",proof:"fresh-init"});
 const reopened=createCharacterService(options);
 assert.deepEqual(await reopened.get({provider:"telegram_session",proof:"renewed-session"}),first);
 assert.deepEqual(await reopened.get({provider:"web",proof:"web-token"}),first);
 assert.equal(first.level,2);assert.equal(first.totalXp,150);assert.equal(first.energy,71);assert.equal(first.health,85);
 assert.deepEqual(reads,[{provider:"telegram",subject:"123"},{provider:"telegram",subject:"123"},{provider:"web",subject:id}]);
});
