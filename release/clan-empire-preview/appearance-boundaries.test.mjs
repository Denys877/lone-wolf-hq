import test from "node:test";
import assert from "node:assert/strict";
import {FORMS,STAGES,stage,imagePath,labels} from "./appearance.mjs";
test("ten unique artwork paths and exact stage boundaries",()=>{const paths=new Set();for(const form of FORMS){STAGES.forEach((level,i)=>{assert.equal(stage(level),i+1);if(i>0)assert.equal(stage(level-1),i);const path=imagePath(form,level);assert.equal(path,"./assets/werewolves/"+form+"/stage-"+(i+1)+".webp");paths.add(path);});}assert.equal(paths.size,10);});
test("all forms and stages localized",()=>{for(const lang of ["ru","uk","en"]){const t=labels(lang);for(const form of FORMS){assert.ok(t[form]);assert.equal(t[form+"Stages"].length,5);assert.ok(t[form+"Stages"].every(Boolean));}assert.ok(t.missing);}});
test("invalid form and level rejected",()=>{assert.throws(()=>imagePath("../other",1));assert.throws(()=>stage(0));assert.throws(()=>stage(1.5));});
