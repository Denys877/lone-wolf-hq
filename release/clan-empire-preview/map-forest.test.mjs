import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {read} from "./live-files.mjs";
import {natureOf,route} from "./map-ground.mjs";
import {birdsAt,isWood,lean,lookOf} from "./map-forest.mjs";
import {trail} from "./map-land.mjs";
// The number changed once more when the roads were cleared.
test("the new look of the woods moves no tree and no road",()=>{
 const h=createHash("sha256");
 for(let s=0;s<64;s+=3)for(const o of natureOf(s))h.update([o.k,o.x.toFixed(3),o.y.toFixed(3),o.r].join());
 for(const [a,b,c,d] of [[1000,1000,2400,1900],[6000,9000,7600,8000],[12000,12000,13200,13900]])h.update(route({x:a,y:b},{x:c,y:d},[]).length.toFixed(3));
 assert.equal(h.digest("hex").slice(0,24),"9a655ece6b855e302a76e4d0");
});
test("every tree of the land has its own look, the same at every visit",()=>{
 const seen={};
 for(const o of natureOf(9)){const l=lookOf(o);assert.equal(!!l,isWood(o.k));if(!l)continue;assert.deepEqual(lookOf({...o}),l);assert.ok(l.s>=.92&&l.s<=1.2);(seen[o.k]??=new Set()).add(l.n);}
 assert.ok(seen.firs.size===4&&seen.trees.size===4&&seen.fir.size>=5,JSON.stringify(Object.keys(seen)));
});
test("twelve kinds of trees and bushes, all of them planted, all inside the picture",async()=>{
 const text=await read("map-forest.mjs"),cells=[...text.matchAll(/\b([a-e]\d):\[(\d+),(\d+),(\d+),(\d+)\]/g)];assert.equal(cells.length,12);
 for(const [,n,x,y,w,h] of cells){assert.ok(+x+ +w<=1226&&+y+ +h<=484,n);assert.match(text,new RegExp('"'+n+" -?\\d"),n);}
 // The bushes of the land are cut from the same places of the picture.
 const land=await read("map-land.mjs");for(const n of ["d1","d2"])assert.ok(land.includes("["+cells.find(c=>c[1]===n).slice(2).join()+"]"),n);
});
test("old paths come and go, and most of the land is free of them",()=>{
 let on=0,all=0;for(let y=3000;y<9000;y+=25)for(let x=3000;x<9000;x+=25){const t=trail(x,y);assert.ok(t>=0&&t<=1);all++;on+=t>.5;}
 assert.ok(on/all>.005&&on/all<.08,String(on/all));
});
test("the wind is light and the birds are rare",()=>{
 for(let t=0;t<9000;t+=70)assert.ok(Math.abs(lean(5000,7000,t))<=.018);
 let with_=0,n=0;for(let t=0;t<600000;t+=250){const l=birdsAt(t);n++;with_+=l.length>0;assert.ok(l.length<=6&&l.every(b=>[b.x,b.y,b.s,b.f].every(Number.isFinite)));}
 assert.ok(with_/n>.2&&with_/n<.5,String(with_/n));
});
