import test from "node:test";
import assert from "node:assert/strict";
import {applyStrikes,burnsUntil,strikeRows} from "./lair/strikes.mjs";
import {newLair,cleanLair,lairView} from "./lair/rules.mjs";
import {emptyArmy} from "./lair/army.mjs";
import {createDistrictMemory,createMapService} from "./lair/map.mjs";
import {NO_FORTS} from "./district-fixture.mjs";
import {STRIKE} from "../../release/clan-empire-preview/map-world.mjs";
const T=1797900000000,m=60000,KEY="22222222-2222-4222-8222-222222222222",home=15;
const victim=()=>({...newLair(T-1e7),levels:{...newLair(T-1e7).levels,den:4,store:2,barracks:2},wood:900,army:{...emptyArmy(),units:{scout:2,guard:0,fang:0}},map:{home,moved:true,day:null,used:[]}});
const raid=attack=>({v:KEY,name:"B",home,level:4,start:T-30*m,there:T-5*m,leave:T-4*m,end:T+20*m,units:{scout:10,guard:0,fang:0},attack,carry:40,roll:0,gold:0,plunder:true});
const raw=attack=>[{name:"A",strike:raid(attack)}];
test("a robbed lair burns for an hour from the arrival, a defended one does not",()=>{
 const lost=applyStrikes(victim(),strikeRows(raw(900)),T),kept=applyStrikes(victim(),strikeRows(raw(1)),T);
 assert.equal(lost.map.log[0].won,true);assert.equal(lost.map.fire,T-5*m+STRIKE.fire);assert.equal(STRIKE.fire,60*m);assert.equal(kept.map.log[0].won,false);assert.equal(kept.map.fire,undefined);
 const view=(s,now)=>lairView(cleanLair(s),now,15,{strength:1,defense:1,endurance:1},undefined,{map:true,threats:[]}).map.fire;
 assert.equal(view(lost,T),T+55*m);assert.equal(view(lost,T+55*m),undefined);assert.equal(view(kept,T),undefined);
 // Rain and the same raid seen again: the fire stays out.
 assert.equal(applyStrikes({...lost,map:{...lost.map,fire:0}},strikeRows(raw(900)),T).map.fire,0);
 assert.equal(burnsUntil({state:victim(),strikes:raw(900)},T),T+55*m);assert.equal(burnsUntil({state:victim(),strikes:raw(1)},T),0);assert.equal(burnsUntil({state:{},strikes:null},T),0);
});
test("everybody sees the fire before the battle is counted, and nothing else of the lair",async()=>{
 const row=x=>({key:KEY,subject:"2",name:"B",den:4,build:null,home,shield:0,struck:0,march:null,strike:null,squad:null,boss:null,clan:null,role:null,...x});
 const ask=async(players,now=T)=>(await createMapService({verifySession:async()=>({provider:"telegram",subject:"9"}),memory:createDistrictMemory({ttl:0,burns:burnsUntil,query:async()=>({rows:[{world:{now,players,clans:{},taken:[],forts:NO_FORTS}}]})})})({proof:"x",area:"0.0.60.60"})).players[0];
 const open=await ask([row({raid:{state:victim(),strikes:raw(900)}})]);assert.equal(open.fire,T+55*m);assert.doesNotMatch(JSON.stringify(open),/wood|units|state|raid/);
 assert.equal((await ask([row({raid:{state:victim(),strikes:raw(1)}})])).fire,undefined);
 assert.equal((await ask([row({fire:T+m})])).fire,T+m);assert.equal((await ask([row({fire:T})])).fire,undefined);assert.equal((await ask([row({})])).fire,undefined);
});
