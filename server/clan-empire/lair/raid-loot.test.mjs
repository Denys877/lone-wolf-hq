import test from "node:test";
import assert from "node:assert/strict";
import {createLairService} from "./service.mjs";
import {applyStrikes,settleStrikes,woodAtRisk} from "./strikes.mjs";
import {emptyArmy} from "./army.mjs";
import {newHome} from "./map.mjs";
import {newLair} from "./rules.mjs";
import {DEFAULT_RULES} from "../rules.mjs";

const v="11111111-1111-4111-8111-111111111111",t=1700000000000;
const squad={v,name:"B",home:15,level:3,start:t-1000,there:t,leave:t+60000,end:t+61000,
 units:{scout:3,guard:0,fang:0},attack:80,carry:1,roll:0,plunder:true,gold:0};
const lair=home=>({...newLair(t-1),map:newHome(home),army:emptyArmy(),wood:109});
test("round down each resource independently",()=>{
 assert.deepEqual([0,3,4,10,109,600].map(wood=>woodAtRisk({wood})),[0,0,1,3,32,180]);
});
for(const first of [true,false])for(const win of [true,false]){
 test("raid settlement: defender first="+first+", win="+win,async()=>{
  let me=lair(6),other=lair(15),victimGold=107,ownGold=1;
  const strike={...squad,roll:win?0:9999},rows=[{name:"A",strike}];
  me.army.strike=strike;
  const tx={
   lockCharacter:()=>({state:{totalXp:0},rules:DEFAULT_RULES}),readLair:()=>me,serverTime:()=>strike.end,
   readStrikes:()=>[],lockRival:()=>({state:other,strikes:rows}),
   raidDebit:(id,at)=>{assert.equal(id,v);assert.equal(at,t);assert.ok(win);assert.equal(victimGold,107);victimGold-=32;return 32;},
   creditGold:(_,n)=>{ownGold+=n;},saveRival:(_,s)=>{other=s;},saveLair:s=>{me=s;}
  };
  if(first){
   other=await settleStrikes(tx,other,rows,t);
   other.map.log=[]; // The public report can expire before collection.
   other=JSON.parse(JSON.stringify(other));
  }
  const act=createLairService({verifySession:()=>({provider:"telegram",subject:"1"}),store:{transaction:(_,fn)=>fn(tx)},random:()=>0});
  const order={requestId:"22222222-2222-4222-8222-222222222222",command:"regroup"};
  const result=await act(order);
  assert.equal(result.won,win);
  assert.deepEqual(await act(order),result);
  assert.equal(result.loot.gold,win?32:0);
  assert.equal(result.loot.wood,win?32:0);
  assert.equal(victimGold+ownGold,108);
  assert.equal(me.wood+other.wood,218);
  assert.equal(other.map.pendingRaids[t],undefined);
  assert.equal(me.army.strike,null);
 });
}
test("a legacy raid still respects the old carrying limit",()=>{
 const s=applyStrikes(lair(15),[{name:"A",strike:{...squad,plunder:false,gold:45}}],t);
 assert.ok(s.map.log[0].wood<32);
});
