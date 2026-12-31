import test from "node:test";
import assert from "node:assert/strict";
import {resourceRows,shortCount} from "./resource-view.mjs";
import {RESOURCE_IDS} from "./resource-art.mjs";
import {MATERIALS} from "./materials.mjs";
const materials={hide:3,bone:0,fang:1,ore:2,essence:0,meat:5,claw:1,trophy:0,shard:0};
const snapshot={character:{serverTime:0},materials,lair:{founded:true,wood:10,cap:40,rate:30},wilds:{flame:{food:{stock:{roast:2,stew:1}}}}};
test("the backpack lists every resource with a picture and a place to get it, in three languages",()=>{
 for(const lang of ["ru","uk","en","fr","zh","ar"]){
  const rows=resourceRows(snapshot,lang);
  assert.deepEqual(rows.map(r=>r.id).sort(),[...RESOURCE_IDS].sort());
  assert.ok(rows.every(r=>r.name&&r.about.length>(lang==="zh"?8:20)));assert.equal(new Set(rows.map(r=>r.name)).size,rows.length);
  for(const id of [...MATERIALS,"meat","claw","trophy"])assert.equal(rows.find(r=>r.id===id).count,materials[id]);
  assert.equal(rows.find(r=>r.id==="food").count,3);
 }
});
test("wood grows as in the lair, and what a player has no access to is not shown",()=>{
 const wood=now=>resourceRows(snapshot,"ru",now).find(r=>r.id==="wood").count;
 assert.deepEqual([wood(0),wood(3600000),wood(9*3600000)],[10,40,40]);assert.equal(wood(1800000),25);
 assert.deepEqual(resourceRows({character:{serverTime:0},materials:{hide:1,bone:0,fang:0,ore:0,essence:0},lair:{founded:false}}).map(r=>r.id),["hide","bone","fang","ore","essence"]);
 assert.deepEqual(resourceRows(null),[]);
});
test("long numbers are cut down, never up",()=>assert.deepEqual([0,9999,10000,19999,999999,1290000].map(shortCount),["0","9999","10K","19K","999K","1.2M"]));
