import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
// The size grid of the interface, described in SIZES.md. A new size must come
// from here; if the design really needs another step, change the grid first.
const space=[0,1,2,4,8,12,16,24,48],radius=[4,8,12,16,99],font=[12,14,16,20,24,32],control=[44,48,64];
const files=["splash.css","character.css","inventory.css","shop.css","home.css","skin.css","desk.css"];
const plain=v=>{let depth=0,out="";for(const c of v){if(c==="(")depth++;if(!depth)out+=c;if(c===")")depth--;}return out;};
const sizes=v=>[...plain(v).matchAll(/(?<![\w.#])-?(\d*\.?\d+)(px|rem)\b/g)].map(m=>Number(m[1])*(m[2]==="rem"?16:1));
test("every spacing, radius, font and control size is on the grid",async()=>{
 const wrong=[];
 for(const file of files){
  const css=(await readFile(new URL(file,import.meta.url),"utf8")).replace(/\/\*[\s\S]*?\*\//g,"");
  for(const [,name,value] of css.matchAll(/[;{]\s*([a-z-]+)\s*:\s*([^;}]+)/g)){
   const scale=/^(padding|margin|gap|row-gap|column-gap)/.test(name)?space:name==="border-radius"?radius:/^font(-size)?$/.test(name)?font:null;
   if(scale)for(const n of sizes(value))if(!scale.includes(n))wrong.push(`${file} ${name}:${value}`);
   if(name==="min-height")for(const n of sizes(value))if(n>=40&&n<=64&&!control.includes(n))wrong.push(`${file} ${name}:${value}`);
  }
 }
 assert.deepEqual(wrong,[]);
});
