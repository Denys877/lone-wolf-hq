import test from "node:test";
import assert from "node:assert/strict";
import {FIRE,mountFire} from "./camp-fire.mjs";
import {TREES,mountTrees} from "./camp-trees.mjs";
import {SCENE} from "./camp-scene.mjs";
const setup=({calm=false,webgl=true,mount=mountFire}={})=>{
 const s={draws:0,frames:[],images:[],listeners:{},watch:null};
 const gl=new Proxy({isContextLost:()=>false,getProgramParameter:()=>true,drawArrays:()=>{s.draws++;}},{get:(o,k)=>k in o?o[k]:/^[A-Z_0-9]+$/.test(String(k))?1:()=>({})});
 const canvas={hidden:false,parentNode:{},getContext:()=>webgl?gl:null,addEventListener:(k,f)=>{s.listeners[k]=f;}};
 const defaultView={matchMedia:()=>({matches:calm}),requestAnimationFrame:f=>s.frames.push(f),cancelAnimationFrame:()=>{s.frames.length=0;},IntersectionObserver:class{constructor(f){s.watch=on=>f([{isIntersecting:on}]);}observe(){}}};
 const fire=mount({canvas,doc:{defaultView,createElement:()=>{const i={};s.images.push(i);return i;}}});
 s.tick=now=>{for(const f of s.frames.splice(0))f(now);};
 return {s,canvas,fire};
};
test("the flame lies inside the painting, whole pixels on the 16 grid",()=>{
 const [l,t,r,b]=FIRE.box;assert.ok(FIRE.box.every(n=>n%16===0));assert.ok(l>0&&t>0&&r<SCENE.width&&b<SCENE.height);
});
test("the fire draws only in a visible camp, about 30 times a second",()=>{
 const {s,canvas,fire}=setup();fire.show(0);assert.equal(canvas.hidden,true);s.images[0].onload();assert.equal(canvas.hidden,false);
 for(let ms=1000;ms<2000;ms+=1000/60)s.tick(ms);assert.ok(s.draws>=28&&s.draws<=31,String(s.draws));
 const n=s.draws;s.watch(false);s.tick(3000);assert.equal(s.draws,n);s.watch(true);s.tick(4000);assert.equal(s.draws,n+1);
 fire.hide();s.tick(5000);assert.equal(s.draws,n+1);assert.equal(canvas.hidden,true);
 fire.show(2);s.listeners.webglcontextlost({preventDefault(){}});assert.equal(canvas.hidden,true);
});
test("without WebGL or with less motion the painted fire stays",()=>{
 const a=setup({webgl:false});a.fire.show(0);assert.equal(a.canvas.hidden,true);assert.equal(a.s.images.length,0);
 const b=setup({calm:true});b.fire.show(0);b.s.images[0].onload();assert.equal(b.canvas.hidden,true);assert.equal(b.s.frames.length,0);
});
test("the trees wait for their painting and stand still while it changes",()=>{
 const [l,t,r,b]=TREES.box;assert.ok(l===0&&r===SCENE.width&&t%8===0&&b<SCENE.height);
 const {s,canvas,fire:trees}=setup({mount:mountTrees});trees.show(1);assert.equal(s.images.length,1);s.images[0].onload();assert.equal(canvas.hidden,true);
 trees.picture("s",{});assert.equal(canvas.hidden,false);s.tick(1000);assert.equal(s.draws,1);
 trees.picture("s",null);assert.equal(canvas.hidden,true);s.tick(2000);assert.equal(s.draws,1);
 trees.picture("s",{});s.listeners.webglcontextlost({preventDefault(){}});assert.equal(canvas.hidden,true);s.listeners.webglcontextrestored();assert.equal(canvas.hidden,false);
});
