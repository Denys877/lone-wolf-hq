import test from "node:test";
import assert from "node:assert/strict";
import {access,readFile,readdir} from "node:fs/promises";
import {CAMP_VIEWS,SPOTS,airOf,campPads,campView,followView,glowName,homeOf,scenePath,spotOf,stageOf,windSize} from "./camp-views.mjs";
import {moonPlace} from "./camp-moon.mjs";
import {image} from "../../server/clan-empire/render-alpha.mjs";
const {night,tall,wide}=CAMP_VIEWS,file=name=>new URL(scenePath(name),import.meta.url),inside=(v,[l,t,r,b])=>l>=0&&t>=0&&l<r&&t<b&&r<=v.width&&b<=v.height;
// Rooms of the camp measured in the game: phones, tablets and computers, upright and on their side.
const upright=[[320,324],[360,430],[390,508],[390,592],[402,703],[430,760],[600,720],[768,772],[820,928]],lying=[[667,216],[740,232],[844,274],[932,314],[760,508],[1024,516],[1180,560],[1366,610],[1440,742],[1920,944],[2560,904],[3440,1264]];
test("without a choice it is day, and the night has one painting for every screen",async()=>{
 for(const [w,h] of upright)assert.equal(campView(w,h),tall,w+"x"+h);
 for(const [w,h] of lying)assert.equal(campView(w,h),wide,w+"x"+h);
 for(const [w,h] of [...upright,...lying])assert.equal(campView(w,h,"night"),night);
 for(const stage of [0,2,3])for(const name of [night.scene(stage),night.over(stage),night.side(stage,"left"),night.side(stage,"right")])await access(file(name));
});
test("every painting of the day is here in its own size and may leave the server",async()=>{
 for(const [v,w,h] of [[tall,1024,1536],[wide,3000,1000]])for(const stage of [0,2,3]){
  const art=await readFile(file(v.scene(stage)));assert.equal(art.toString("ascii",12,16),"VP8 ");
  assert.deepEqual([art.readUInt16LE(26)&16383,art.readUInt16LE(28)&16383],[w,h]);assert.deepEqual([v.width,v.height],[w,h]);
 }
 const over=await readFile(file(tall.over(0)));assert.deepEqual([over.readUInt16LE(26)&16383,over.readUInt16LE(28)&16383],[1024,400]);assert.equal(wide.over(2),null);
 const used=new Set();
 for(const v of [tall,wide]){
  for(const n of [v.fire.sheet,v.wind.sheet,v.sky.sheet])used.add(n);
  for(const stage of [0,2,3]){used.add(v.scene(stage));if(v.over(stage))used.add(v.over(stage));for(const id of [...SPOTS.map(s=>s.id),"eyes"]){const name=glowName(v,id,stage);if(v.glows[name])used.add(v.glow(name));}}
  for(const id of Object.keys(v.pits))used.add(v.glow("pit-"+id));
 }
 for(const n of used){await access(file(n));assert.ok(image.test("assets/scenes/"+n+".webp"),n);}
 // Nothing lies there unused.
 for(const f of await readdir(new URL("./assets/scenes/day/",import.meta.url),{recursive:true}))if(f.endsWith(".webp"))assert.ok(used.has("day/"+f.slice(0,-5)),f);
});
test("a painting of the day fills every screen, and all that can be tapped is seen whole and big enough",()=>{
 const check=(v,w,h,pads)=>{
  const f=v.frame(w,h,pads),[a,b]=pads,top=f.top,left=f.left,name=v.id+" "+w+"x"+h+" "+pads;
  assert.ok(left<=.01&&left+v.width*f.scale>=w-.01,"no gap at the sides "+name);
  assert.ok(top+v.height*f.scale>=h-.01&&(top<=.01||v.over(0)&&top<=400*f.scale+.01),"no gap above or below "+name);
  for(const stage of [2,3])for(const {id} of SPOTS){
   const {box:[l,t,r,bt],at}=spotOf(v,id,stage);
   const X=[l*f.scale+left,r*f.scale+left],Y=[t*f.scale+top,bt*f.scale+top],seen=[Math.min(X[1],w-b)-Math.max(X[0],a),Math.min(Y[1],h)-Math.max(Y[0],0)];
   const least=h<260?34:h<300?40:43;
   assert.ok(seen[0]>=least&&seen[1]>=least,id+" "+seen.map(Math.round)+" "+name);
   if(id!=="lair"&&id!=="shop"&&id!=="guide")assert.ok(X[0]>=a-1&&X[1]<=w-b+1&&Y[0]>=-1&&Y[1]<=h+1,id+" is cut "+name);
   if(at){const x=at[0]*f.scale+left,y=at[1]*f.scale+top;assert.ok(x>=a+8&&x<=w-b-8&&y>=8&&y<=h-8,"mark of "+id+" "+name);}
  }
 };
 for(const [w,h] of upright)check(tall,w,h,[0,0]);
 for(const [w,h] of lying)check(wide,w,h,[0,0]);
 // The sides of a computer screen cover a part of the painting.
 for(const [w,h,p] of [[1280,590,72],[1366,610,166],[1440,742,166],[1600,742,166],[1920,944,184],[2560,1304,184],[2560,904,184]])check(wide,w,h,[p,p]);
});
test("each look has every place, and no place leaves its painting",()=>{
 for(const v of [night,tall,wide]){
  assert.deepEqual(Object.keys(v.spots).sort(),SPOTS.map(s=>s.id).sort());
  for(const s of SPOTS){const own=v.spots[s.id];assert.ok(inside(v,own.box),v.id+" "+s.id);assert.equal(!!own.at,!!s.at,s.id);}
  for(const b of [v.wolf,v.bag,v.eyes,v.trail.box,v.fire.box,...Object.values(v.pits)])assert.ok(inside(v,b),v.id+" "+b);
  for(const stage of [0,2,3]){const {x,y}=moonPlace(stage,0,v.sky);assert.ok(x>v.sky.box[0]&&x<v.sky.box[2]&&y<v.sky.box[3]);assert.ok(v.cell(stage)>0&&v.cell(stage)<v.fire.cells);}
  const [l,t,r,b]=v.trail.box;for(const [id,{box}] of Object.entries(v.spots))assert.ok(box[2]<=l||box[0]>=r||box[3]<=t||box[1]>=b,v.id+": the tracks are clear of "+id);
 }
});
test("the fortress is tapped as wide as it stands, and the eyes of the wolves stay off its walls",()=>{
 const foot={night:279,tall:279,wide:1281};
 for(const v of [night,tall,wide]){
  for(const {id} of SPOTS)for(const stage of [0,2])assert.equal(spotOf(v,id,stage),v.spots[id]);
  assert.deepEqual(Object.keys(v.spots3),["lair","hunt"]);
  const lair=spotOf(v,"lair",3),hunt=spotOf(v,"hunt",3),now=v.spots;
  for(const s of [lair,hunt])assert.ok(inside(v,s.box));
  assert.ok(lair.box[2]-lair.box[0]>1.25*(now.lair.box[2]-now.lair.box[0]));assert.deepEqual(lair.at,now.lair.at);
  for(const k of [0,1]){const n=hunt.box[k+2]-hunt.box[k];assert.ok(n>=.95*(now.hunt.box[k+2]-now.hunt.box[k]),"as easy to hit as before");}
  // The eyes look out to the left of the wall; only the blur of their light ends past its foot.
  const eyes=v.glows[glowName(v,"eyes",3)];assert.ok(inside(v,eyes));assert.ok((eyes[0]+eyes[2])/2<foot[v.id]&&eyes[2]-foot[v.id]<=4,v.id+" "+eyes);
  assert.equal(glowName(v,"eyes",2),"eyes");assert.equal(glowName(v,"hunt",3),"hunt-3");assert.match(v.glow("eyes-3"),/^glow\//);
 }
});
test("a turned screen keeps the old painting until the new one has come",()=>{
 const asked=[],doc={defaultView:{innerWidth:390,innerHeight:844},createElement:()=>{const n={};Object.defineProperty(n,"src",{set(v){n.path=v;asked.push(n);}});return n;}},root={clientWidth:0,clientHeight:0},turns=[];
 const eye=followView({doc,root,stage:()=>2,turn:(img,stage)=>turns.push([img?.path.split("/").pop()??null,stage])});
 assert.equal(eye.view,tall);eye.look(true);assert.deepEqual(turns,[]);
 Object.assign(root,{clientWidth:844,clientHeight:274});eye.look();eye.look();
 assert.equal(eye.view,tall);assert.equal(asked.length,1);asked[0].onload();assert.equal(eye.view,wide);assert.deepEqual(turns,[["wide-2.webp",2]]);
 // Turned back before the picture came: it is no longer wanted.
 Object.assign(root,{clientWidth:390,clientHeight:592});eye.look();Object.assign(root,{clientWidth:844,clientHeight:274});eye.look();asked[1].onload();assert.equal(eye.view,wide);assert.equal(turns.length,1);
 // A lost connection leaves the camp as it is, the next look asks again.
 Object.assign(root,{clientWidth:390,clientHeight:592});eye.look();asked[2].onerror();assert.equal(eye.view,wide);eye.look();assert.equal(asked.length,4);asked[3].onload();assert.equal(eye.view,tall);
 // Before anything is shown the fitting painting is taken at once.
 Object.assign(root,{clientWidth:1440,clientHeight:742});eye.look(true);assert.equal(eye.view,wide);assert.equal(asked.length,4);
 assert.deepEqual(campPads({ownerDocument:{defaultView:{getComputedStyle:()=>({paddingLeft:"72px",paddingRight:""})}}}),[72,0]);assert.deepEqual(campPads({}),[0,0]);
});
test("the tent and the hut stand in one place on the same clearing, by the level of the lair alone",async()=>{
 const levels=[0,1,2,3,4,9,10];assert.deepEqual(levels.map(homeOf),[null,"tent","hut","hut",null,null,null]);assert.deepEqual(levels.map(stageOf),[0,0,0,0,2,2,3]);
 // What stands there as a layer lies over the empty clearing and nowhere else, so nothing is seen twice.
 for(const n of levels)if(homeOf(n))assert.equal(stageOf(n),0);
 const used=new Set();
 for(const v of [night,tall,wide]){
  const [l,t,r,b]=v.home.box;assert.ok(inside(v,v.home.box));assert.ok(Math.abs((r-l)/(b-t)-920/760)<.002,"not stretched "+v.id);
  // A tap finds it, and the wolf, the board and the fire stay clear of it.
  const [L,T,R,B]=v.spots.lair.box,x=(l+r)/2,y=(t+b)/2;assert.ok(x>L&&x<R&&y>T&&y<B,v.id);assert.ok(v.fire.box[1]>b);assert.ok(v.spots.daily.box[1]>=b-16);
  for(const id of ["tent","hut"])for(const name of [v.home.picture(id),"home/"+id+"-lit"]){
   used.add(name);assert.ok(image.test("assets/scenes/"+name+".webp"),name);const art=await readFile(file(name));assert.equal(art.toString("ascii",12,16),"VP8X");assert.ok(art[20]&16,"see-through");
   assert.deepEqual([art.readUIntLE(24,3)+1,art.readUIntLE(27,3)+1],[920,760]);
  }
 }
 assert.deepEqual(night.home.box,tall.home.box);assert.notEqual(night.home.picture("hut"),tall.home.picture("hut"));
 for(const f of await readdir(new URL("./assets/scenes/home/",import.meta.url)))assert.ok(used.has("home/"+f.slice(0,-5)),f);
 // Only the hut has a chimney.
 assert.deepEqual([["tent",0],["hut",0],[null,0],[null,2],[null,3]].map(a=>airOf(...a)),[0,1,0,2,3]);
 // At home and on a visit the layer lies over the air and under the wolf.
 for(const f of ["camp-scene.mjs","camp-yard.mjs"]){const code=await readFile(new URL("./"+f,import.meta.url),"utf8"),at=s=>code.indexOf('"'+s+'"');assert.ok(at("camp-home")>code.indexOf("mountMoon({")&&at("camp-home")<at("camp-wolf"),f);assert.ok(code.includes("airOf("));}
});
test("the clearing is never seen empty once the lair is founded",async()=>{
 const scene=await readFile(new URL("./camp-scene.mjs",import.meta.url),"utf8");
 // The loading screen waits for the pictures that lie in the camp, so these two lie there before they have come.
 assert.match(scene,/if\(\(to===back\|\|to===home\)&&!to\.firstChild\)\{img\.style\.visibility="hidden";to\.append\(img\);\}/);
 // Before the founding the tent is fetched ahead; the old house leaves only when the painting of the hall is here.
 assert.match(scene,/if\(!level\)\{const path=new URL\(scenePath\(view\.home\.picture\(homeOf\(1\)\)\)/);assert.match(scene,/if\(house\|\|drawn===scene\)picture\(home,house\);/);
});
test("another painting comes together with the tent or the hut on it",()=>{
 const asked=[],doc={defaultView:{innerWidth:390,innerHeight:844},createElement:()=>{const n={};Object.defineProperty(n,"src",{set(v){n.path=v;asked.push(n);}});return n;}},root={clientWidth:390,clientHeight:592},turns=[];let now="day";
 const eye=followView({doc,root,time:()=>now,stage:()=>0,home:()=>"tent",turn:(img,stage,house)=>turns.push([img?.path.split("/scenes/")[1],stage,house?.path])});
 now="night";eye.look();assert.deepEqual(asked.map(n=>n.path.split("/scenes/")[1]),["camp-0.webp","home/tent-night.webp"]);
 asked[0].onload();assert.equal(eye.view,tall);asked[1].onload();assert.equal(eye.view,night);assert.deepEqual(turns,[["camp-0.webp",0,"./assets/scenes/home/tent-night.webp"]]);
 // One of the two lost: the camp stays as it is and asks again.
 now="day";eye.look();asked[3].onerror();asked[2].onload();assert.equal(eye.view,night);eye.look();assert.equal(asked.length,6);
});
test("the wind costs a phone on its side no more than before",()=>{
 const at=(v,w,h,d)=>windSize(v,{screen:{width:w,height:h},devicePixelRatio:d}),area=([w,h])=>w*h;
 assert.deepEqual(at(night,390,844,3),[1024,528]);assert.deepEqual(at(tall,390,844,3),[1024,528]);
 for(const [w,h,d] of [[390,844,3],[360,800,2],[430,932,3]])assert.ok(area(at(wide,w,h,d))<1.3*1024*528,w+"x"+h);
 // A computer and a tablet keep every dot; without the facts of a screen nothing is made smaller.
 for(const [w,h,d] of [[1920,1080,1],[820,1180,2],[2560,1440,1]])assert.deepEqual(at(wide,w,h,d),[2040,460]);assert.deepEqual(windSize(wide,{}),[2040,460]);
});
test("the home camp and a visited one both follow the screen and lay everything out again",async()=>{
 const [scene,yard,css]=await Promise.all(["camp-scene.mjs","camp-yard.mjs","home.css"].map(f=>readFile(new URL("./"+f,import.meta.url),"utf8")));
 for(const code of [scene,yard])for(const call of ["eye.look();","eye.look(true)","campPads(root)","moon.over(","sides.look(view)"])assert.ok(code.includes(call),call);
 assert.match(scene,/if\(img\)layout\(\);/);
 assert.match(css,/\.camp-day :is\(\.camp-wolf,\.camp-shield,\.camp-pack\)\{filter:brightness/);
});
