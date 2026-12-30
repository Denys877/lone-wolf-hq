import test from "node:test";
import assert from "node:assert/strict";
import {forestActions} from "./forest-actions.mjs";
import {ENEMIES} from "../../server/clan-empire/hunt.mjs";
import {DEFAULT_RULES} from "../../server/clan-empire/rules.mjs";

test("forest controls mirror server level, energy and health boundaries in three languages",()=>{
 const cost=DEFAULT_RULES.costs.hunt;
 for(const lang of ["ru","uk","en","fr","zh","ar"]){
  const list=(level,energy=cost,health=1)=>forestActions({character:{level,energy,health}},lang);
  assert.deepEqual(list(100).map(a=>a.args[0]),Object.keys(ENEMIES));
  for(const [index,enemy] of Object.values(ENEMIES).entries()){
   const level=enemy.minLevel;
   const unlocked=list(level)[index],locked=list(level-1)[index];
   assert.equal(unlocked.disabled,false);
   assert.ok(unlocked.label.includes(String(cost)));
   assert.equal(locked.disabled,true);
   assert.ok(locked.label.includes(String(level)));
   assert.equal(list(level,cost-1)[index].disabled,true);
   assert.equal(list(level,cost,0)[index].disabled,true);
  }
 }
});
