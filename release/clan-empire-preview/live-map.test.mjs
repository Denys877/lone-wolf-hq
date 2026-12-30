import test from "node:test";
import assert from "node:assert/strict";
import {read} from "./live-files.mjs";
import {along,route} from "./map-ground.mjs";
import {progress} from "./map-view.mjs";
import {packOf,veils} from "./map-squads.mjs";
import {mistIn} from "./map-weather.mjs";
import {createFloor,createShelf} from "./map-gl.mjs";
import {createReports,mountWorld,parts} from "./map-door.mjs";
const road=()=>route({x:1000,y:1000},{x:2400,y:1900},[]),far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
test("the wolves walk where the server puts the squad and turn round for the way home",()=>{
 const r=road(),m={start:0,there:1000,leave:3000,end:4000};
 for(const now of [0,250,500,850]){const {k,back}=progress(m,now),[q]=packOf(r,k,back,3);assert.ok(far(q,along(r,k))<=(1-k)*1e-6+(k>.9?60:1),"leader at "+now);assert.ok(q.dx>0);}
 for(const now of [3200,3500,3900]){const {k,back}=progress(m,now),[q]=packOf(r,k,back,3);assert.ok(far(q,along(r,k))<60);assert.ok(q.dx<0,"on the way home");}
 // Coming back to the page later gives the same place as watching all the time.
 const late=progress(m,3500);assert.deepEqual(packOf(r,late.k,late.back,3),packOf(r,progress(m,3500).k,true,3));
});
test("a squad is one to three wolves, none jumps, and at work they stand",()=>{
 const r=road();assert.deepEqual([0,1,2,3,40].map(n=>packOf(r,.5,false,n).length),[1,1,2,3,3]);
 assert.ok(packOf(r,1,false,3).every(q=>q.still));assert.equal(packOf(r,.5,false,3).some(q=>q.still),false);
 const step=2/r.length;
 for(const back of [false,true]){let last=null;for(let k=0;k<=1;k+=step){const now=packOf(r,back?1-k:k,back,3);if(last)now.forEach((q,i)=>assert.ok(far(q,last[i])<14,`wolf ${i} at ${k} jumps ${far(q,last[i])}`));last=now;}}
 const work=packOf(r,1,false,3);assert.ok(far(work[0],work[1])>30&&far(work[1],work[2])>30);
});
test("only a tree in front of a wolf is seen through",()=>{
 const q={x:100,y:100};assert.equal(veils({x:110,y:150},130,q),true);assert.equal(veils({x:110,y:80},130,q),false);assert.equal(veils({x:400,y:150},130,q),false);
});
test("the mist never grows over its limit and stays where it was",()=>{
 const all={x0:0,x1:20000,y0:0,y1:20000};assert.ok(mistIn(all,0).length<=12);assert.deepEqual(mistIn(all,500),mistIn(all,500));
});
test("the shelf of textures keeps its size and gives away the oldest",()=>{
 const s=createShelf(3),o=[1,2,3,4].map(width=>({width}));s.next();for(const x of o.slice(0,3))assert.equal(s.put(x).fresh,true);
 assert.equal(s.put(o[3]),null,"all are in this picture");s.next();s.put(o[1]);s.put(o[2]);assert.deepEqual(s.put(o[3]),{layer:0,fresh:true});assert.equal(s.size(),3);
 o[1].width=0;s.next();assert.equal(s.size(),2);assert.equal(s.put(o[0]).layer,1);
});
// A video chip on paper: it counts what is made and what is given back.
function chip(broken){
 const alive={},on={},gl=new Proxy({isContextLost:()=>false,getError:()=>0,getShaderParameter:()=>broken!=="shader",getShaderInfoLog:()=>"x",getProgramParameter:()=>true,getExtension:()=>null},{get:(o,k)=>{
  if(k in o)return o[k];if(/^[A-Z_0-9]+$/.test(k))return k;
  const m=/^(create|delete)(Texture|Buffer|VertexArray|Program)$/.exec(k);if(m)return x=>{alive[m[2]]=(alive[m[2]]??0)+(m[1]==="create"?1:x?-1:0);return {};};return ()=>({});
 }});
 const canvas={style:{},width:0,height:0,getContext:()=>broken==="none"?null:gl,addEventListener:(k,f)=>{on[k]=f;},removeEventListener:k=>{delete on[k];},remove(){this.gone=true;}};
 return {alive,on,canvas,doc:{createElement:()=>canvas},left:()=>Object.values(alive).reduce((a,n)=>a+n,0)};
}
test("the WebGL floor gives everything back, and any failure returns to 2D",()=>{
 const under={before(){}};
 for(const why of ["none","shader"]){const x=chip(why);assert.throws(()=>createFloor({doc:x.doc,under,lost(){}}));if(why==="shader")assert.equal(x.canvas.gone,true);}
 const x=chip();let lost=0;const floor=createFloor({doc:x.doc,under,lost:()=>lost++});
 for(let i=0;i<20;i++){const pen=floor.begin(390,700,2);pen.drawImage({width:576,height:576},0,0,100,100);floor.end();floor.rest();assert.equal(x.left(),0);}
 floor.begin(390,700,2);x.on.webglcontextlost({preventDefault(){}});assert.equal(lost,1);assert.equal(x.left(),0);assert.equal(x.canvas.gone,true);assert.equal(floor.begin(1,1,1),null);assert.deepEqual(Object.keys(x.on),[]);floor.close();
 const y=chip(),other=createFloor({doc:y.doc,under,lost(){lost++;}});other.close();other.close();assert.equal(y.left(),0);assert.equal(lost,1);
});
// A page with nothing but the place of the map and a clock that is moved by hand.
function page(){
 const on={},timers=[],node=()=>({hidden:true,kids:[],setAttribute(){},append(...a){this.kids.push(...a);},replaceChildren(...a){this.kids=a;}}),root=node(),kept=new Map();
 const win={localStorage:{getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v)},setTimeout:f=>timers.push(f),clearTimeout:n=>{if(n)timers[n-1]=null;},location:{reload(){}}};
 return {win,root,timers,doc:{getElementById:()=>root,defaultView:win,body:{dataset:{}},createElement:node,addEventListener:(k,f)=>{on[k]=f;},removeEventListener:k=>{delete on[k];}},go(view){this.doc.body.dataset.view=view;on["clan-view"]?.();},on};
}
const calm=()=>new Promise(f=>setImmediate(f));
test("the map is fetched once, after the camp, and gets everything asked before",async()=>{
 const p=page(),seen=[];let n=0;const map=Object.fromEntries(["render","choose","look","close"].map(k=>[k,(...a)=>seen.push([k,...a])]));
 const door=mountWorld({doc:p.doc,read(){},fetch:async()=>{n++;return {mountMap:()=>map};}});
 assert.equal(n,0);door.render({language:"ru",a:1});door.render({language:"ru",a:2});assert.equal(n,0,"the camp first");
 door.look(7);p.go("map");assert.equal(p.root.hidden,false);assert.equal(p.root.kids.length,1);await calm();assert.equal(n,1);
 assert.deepEqual(seen,[["render",{language:"ru",a:2}],["look",7]]);for(const f of p.timers)f?.();p.go("home");p.go("map");await calm();assert.equal(n,1);door.close();assert.deepEqual(p.on,{});assert.deepEqual(seen.at(-1),["close"]);
});
test("a map that did not arrive says so and tries again by itself",async()=>{
 const p=page();let n=0;const door=mountWorld({doc:p.doc,read(){},fetch:async()=>{if(++n<2)throw Error("offline");return {mountMap:()=>({render(){},close(){}})};}});
 door.render({language:"en"});p.go("map");await calm();assert.equal(p.root.kids.length,2,"the news and a button");p.timers.findLast(Boolean)();await calm();assert.equal(n,2);door.close();
});
test("the camp knows of an attack and an unread report before the map is there",()=>{
 const p=page(),door=mountWorld({doc:p.doc,read(){},fetch:()=>new Promise(()=>{})}),lair={map:{threats:[{name:"Клык",there:900000}],log:[{in:true,at:50}]}};
 assert.match(door.news(lair,0,"ru").threat,/Клык.*15/);assert.deepEqual(door.news({map:{log:[{in:true,at:50}]}},1e6,"ru"),{threat:null,raided:true});
 createReports(p.win).mark(50);assert.equal(door.news({map:{log:[{in:true,at:50}]}},1e6,"ru").raided,false);assert.equal(door.news(undefined,0,"ru").raided,false);
});
test("the drawing files send no commands, and the map draws in 2D unless told otherwise",async()=>{
 for(const f of ["map-gl.mjs","map-squads.mjs","map-weather.mjs"]){const text=await read(f);assert.doesNotMatch(text,/\bfetch\(|\bact\(|\border\(|setInterval|requestAnimationFrame/,f);}
 const {createMarks}=await import("./map-guide.mjs"),kept=new Map(),win={localStorage:{getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v)}};
 assert.equal(createMarks(win).render(),"");kept.set("clan-empire:map-render",'"webgl"');assert.equal(createMarks(win).render(),"webgl");
 assert.doesNotMatch(await read("server-game-view.mjs"),/from "\.\/map-view\.mjs"/);
});
test("everything only the map needs is asked for at once",async()=>{
 const walk=async(name,seen)=>{
  if(seen.has(name))return seen;seen.add(name);
  for(const [,from] of (await read(name)).matchAll(/(?:^|\n)\s*(?:import|export)\s*(?:[^"';]*?from\s*)?"(\.[^"]+)"/g))await walk(new URL(from,new URL(name,"https://x/release/clan-empire-preview/")).pathname.replace("/release/clan-empire-preview/","").replace(/^\//,"../../"),seen);
  return seen;
 };
 const start=await walk("closed-alpha-bootstrap.mjs",new Set()),map=await walk("map-view.mjs",new Set());
 assert.deepEqual(parts.map(p=>p.slice(2)).concat("map-view.mjs").sort(),[...map].filter(n=>!start.has(n)).sort());
});
