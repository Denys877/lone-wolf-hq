import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createLairService} from "./lair/service.mjs";
import {newLair} from "./lair/rules.mjs";
import {emptyArmy} from "./lair/army.mjs";
import {DEFAULT_RULES} from "./rules.mjs";
test("only warriors at home leave, exactly as many as were named, once and without a refund",async()=>{
 const T=1800000000000;let lair={...newLair(T),army:{...emptyArmy(),units:{scout:10,guard:10,fang:6}}},paid=0;lair.levels.barracks=3;
 const tx={lockCharacter:async()=>({state:{totalXp:10500,health:9,healthAt:T,energy:9,energyAt:T},rules:DEFAULT_RULES}),serverTime:async()=>T,readLair:async()=>structuredClone(lair),saveLair:async v=>{lair=JSON.parse(JSON.stringify(v));},creditGold:async()=>{paid++;},gainMaterial:async()=>{paid++;}};
 const act=createLairService({random:()=>0,verifySession:async()=>({provider:"telegram",subject:"7"}),store:{transaction:(_,fn)=>fn(tx)}}),go=(command,requestId=randomUUID())=>act({proof:"p",command,requestId});
 const id=randomUUID(),wood=lair.wood,r=await go("disband:4.0.2",id);assert.equal(r.disbanded,6);assert.deepEqual(await go("disband:4.0.2",id),r);
 assert.deepEqual(lair.army.units,{scout:6,guard:10,fang:4});assert.equal(lair.wood,wood);assert.equal(paid,0);
 for(const bad of ["disband:0.0.0","disband:7.0.0","disband:0.0.5"])await assert.rejects(go(bad),/lair_unavailable/,bad);
 for(const bad of ["disband:-1.0.0","disband:1.0","disband:1.0.0:x","disband","disband:01.0.0"])await assert.rejects(go(bad),/invalid_request/,bad);
 assert.deepEqual(lair.army.units,{scout:6,guard:10,fang:4});
});
