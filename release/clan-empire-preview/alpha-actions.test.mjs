import test from "node:test";
import assert from "node:assert/strict";
import {alphaActions} from "./alpha-actions.mjs";
import {BOSSES,BOSS_ENERGY} from "../../server/clan-empire/boss.mjs";

test("private features remain opt-in and daily claims send no price, reward or date",()=>{
 const snapshot={character:{level:100,energy:100,health:1}};
 assert.deepEqual(alphaActions(snapshot,"ru"),[]);
 assert.deepEqual(alphaActions(snapshot,"ru",{enableDaily:1,enableBosses:"true"}),[]);
 for(const lang of ["ru","uk","en","fr","zh","ar"]){
  const [daily]=alphaActions(snapshot,lang,{enableDaily:true});
  assert.equal(daily.kind,"daily");assert.deepEqual(daily.args,[]);
  assert.ok(daily.label.length>0);
 }
});

test("boss actions reflect all server thresholds without sending combat stats",()=>{
 for(const lang of ["ru","uk","en","fr","zh","ar"]){
  const list=(level,energy=BOSS_ENERGY,health=1)=>alphaActions({character:{level,energy,health}},lang,{enableBosses:true});
  assert.equal(list(100).length,Object.keys(BOSSES).length);
  for(const [index,boss] of Object.values(BOSSES).entries()){
   const level=boss.minLevel,action=list(level)[index];
   assert.deepEqual(action.args,[boss.id]);
   assert.equal(action.disabled,false);
   assert.ok(action.label.includes(String(BOSS_ENERGY)));
   assert.equal(list(level-1)[index].disabled,true);
   assert.equal(list(level,BOSS_ENERGY-1)[index].disabled,true);
   assert.equal(list(level,BOSS_ENERGY,0)[index].disabled,true);
  }
 }
});
