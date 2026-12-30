import test from "node:test";
import assert from "node:assert/strict";
import {PAINTED,STAGES,RARITIES,stage,imagePath,stageImagePath,labels,stageName} from "./appearance.mjs";
test("eleven distinct stages, exact thresholds and responsive file paths",()=>{
 const paths=new Set();
 assert.deepEqual(STAGES,[1,11,21,31,41,51,61,71,81,91,100]);
 for(const form of PAINTED)for(let level=1;level<=100;level++){
  const id=level===100?11:Math.floor((level-1)/10)+1;
  assert.equal(stage(level),id);
  for(const size of [724,512,256]){
   const file=stageImagePath(id,size,form);
   assert.equal(imagePath(form,level,size),file);
   assert.ok(file.includes("/v2/"+form+"/"));
   assert.match(file,new RegExp("wolf_level_"+String(STAGES[id-1]).padStart(2,"0")+(size===724?"":"_"+size)+"\\.webp$"));
   paths.add(file);
  }
 }
 assert.equal(paths.size,66);
 assert.deepEqual(RARITIES,["Common","Uncommon","Uncommon","Rare","Rare","Epic","Epic","Legendary","Legendary","Mythic","Eternal"]);
});
test("all eleven names translated",()=>{for(const lang of ["ru","uk","en","fr","zh","ar"]){const t=labels(lang);assert.equal(t.stages.length,11);assert.equal(new Set(t.stages).size,11);assert.ok(t.missing&&t.fallback&&t.unlocked);for(const form of PAINTED){assert.ok(t[form]);assert.equal(new Set(STAGES.map((_,i)=>stageName(form,i+1,lang))).size,11);}}});
test("invalid inputs rejected",()=>{assert.throws(()=>imagePath("../other",1));for(const n of [0,-1,1.5,NaN])assert.throws(()=>stage(n));for(const n of [0,12,"1",NaN])assert.throws(()=>stageImagePath(n));assert.throws(()=>stageImagePath(1,99));assert.throws(()=>stageImagePath(1,512,"../other"));});
