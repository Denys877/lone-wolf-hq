import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {SCALES,autoScale,scaleOf,typing,words} from "./desk.mjs";
import {ROOMY,roomy} from "./fold.mjs";
const read=name=>readFile(new URL(name,import.meta.url),"utf8");
test("the keys of a computer are named in every language",()=>{
 const all=["ru","uk","en","fr","zh","ar"].map(l=>words[l]);
 for(const w of all){assert.deepEqual(Object.keys(w),Object.keys(words.ru));assert.ok(Object.values(w).every(x=>typeof x==="string"&&x));}
 assert.equal(new Set(all.map(w=>w.scale)).size,6);
});
test("a phone and a tablet keep their size, a big monitor gets larger letters",()=>{
 for(const [w,h] of [[320,568],[390,844],[844,390],[820,1180],[1180,820]])assert.equal(autoScale(w,h),1,w+"x"+h);
 assert.equal(autoScale(1920,1080),1);assert.equal(autoScale(1280,720),.9);
 let last=0;for(const [w,h] of [[1366,768],[1920,1080],[2560,1440],[3840,2160]]){const n=autoScale(w,h);assert.ok(n>=last&&n>=.9&&n<=1.75,w+": "+n);last=n;}
 assert.equal(autoScale(3440,1080),autoScale(1920,1080));
});
test("a chosen size is kept, an unknown one is not believed, and a narrow phone never loses its buttons",()=>{
 for(const n of SCALES)assert.equal(scaleOf(String(n),1920,1080),n/100);
 for(const bad of ["auto",null,undefined,"","9999","NaN","<b>"])assert.equal(scaleOf(bad,1920,1080),1);
 assert.ok(320/scaleOf("150",320,568)>=300);assert.equal(scaleOf("80",320,568),.8);
});
test("a field that types keeps its letters",()=>{
 const field={closest:q=>q.includes("textarea")?field:null};assert.equal(typing(field),true);assert.equal(typing({closest:()=>null}),false);assert.equal(typing(null),false);
});
test("the wide looks never reach a phone",async()=>{
 const html=await read("closed-alpha.html"),css=(await read("desk.css")).replace(/\/\*[\s\S]*?\*\//g,"");
 assert.match(html,/href="desk\.css" media="\(min-width:768px\)"/);
 // Every rule lies inside one of the two blocks: a tablet with room for it, or a computer.
 let depth=0,head="";const tops=[];
 for(const c of css){if(c==="{"){if(!depth++)tops.push(head.trim());head="";}else if(c==="}"){depth--;head="";}else head+=c;}
 assert.equal(depth,0);assert.ok(tops.length&&tops.every(x=>/^@media[^{]*min-width:(768|1200)px/.test(x)),tops.filter(x=>!/^@media/.test(x)).join(" | "));
 assert.ok(tops[0].includes(ROOMY),"the parts of windows open by the same rule");
 assert.equal(roomy({}),false);
 assert.doesNotMatch(css,/(?:html|body|main)\s*\{[^}]*transform\s*:\s*scale/);
});
test("the wide screens come after the first picture and let go of everything they hold",async()=>{
 const start=await read("closed-alpha-bootstrap.mjs"),desk=await read("desk.mjs");
 assert.match(start,/import\("\.\/desk\.mjs"\)/);assert.doesNotMatch(start,/from "\.\/desk\.mjs"/);
 assert.match(desk,/cancelAnimationFrame\(asked\)/);assert.match(desk,/for\(const run of off\)run\(\)/);assert.doesNotMatch(desk,/fetch\(/);
});
