import test from "node:test";
import assert from "node:assert/strict";
import {picture,sentries,lamps,onCourt} from "./map-palace.mjs";
import {through,castle,wallAt,gateway,natureOf,bossAt,palace,route,size,wallsOf,WORLD,CELL,heart,middle} from "./map-ground.mjs";
import {wideHome} from "./map-homes.mjs";
import {YARD,SECTORS,groundOf,inYard,placesIn,near,at,WAVE,BOSS_SPOTS,PALACE,SIZE,pickHome,placesAt,canLive,tooClose} from "./map-world.mjs";
const own={x0:YARD.x*CELL,y0:YARD.y*CELL,x1:(YARD.x+YARD.size)*CELL,y1:(YARD.y+YARD.size)*CELL};
test("the palace covers its cells, keeps its shape and is the largest thing on the map",()=>{
 assert.ok(PALACE.wide>=4&&PALACE.deep>=4);assert.ok(Math.abs(picture.w/picture.h-1261/933)<1e-6);assert.equal(palace.x,WORLD/2);
 assert.ok(PALACE.wide*CELL>size.boss*2&&size.boss>wideHome(10)&&wideHome(10)>wideHome(1));
 // Neighbours stand wall to wall, so a lair keeps to its own square.
 assert.ok(wideHome(10)<=2*CELL*1.12&&wideHome(7)<=2*CELL*1.12);
 // With its flag it stays on its own land, in the middle of it.
 assert.ok(picture.tip.y-112>own.y0&&picture.y+picture.h<own.y1&&picture.x>own.x0&&picture.x+picture.w<own.x1);assert.equal(castle.x0+castle.x1,WORLD);assert.equal((castle.x1-castle.x0)/CELL,9);
 assert.deepEqual([0,1,2,3,4].map(n=>bossAt(n).cell),[...BOSS_SPOTS,BOSS_SPOTS[0]]);
});
test("no squad walks through the palace, the boss or a lair, near or far",()=>{
 let seed=11;const random=()=>(seed=seed*48271%2147483647)/2147483647,homes=[];while(homes.length<300)homes.push(pickHome(homes,random));
 const walls=wallsOf(homes),gate=h=>{const p=heart(h);return {x:p.x,y:p.y+80};},inside=(x,y)=>walls.some(q=>Math.abs(x-q.x)<q.w-2&&Math.abs(y-q.y)<q.h-2),places=placesAt(Date.UTC(2027,0,5));
 let roads=0;const look=(r,name)=>{roads++;for(let i=1;i<r.p.length;i++)for(let k=0;k<=8;k++){const [a,b]=[r.p[i-1],r.p[i]],x=a[0]+(b[0]-a[0])*k/8,y=a[1]+(b[1]-a[1])*k/8;assert.ok(!inside(x,y),name+" "+i+"/"+r.p.length+" "+Math.round(x)+" "+Math.round(y));}};
 for(let i=0;i<24;i++){
  const h=homes[i],n=homes[(i*7+30)%300];
  {const r=route(gate(h),gateway,walls),t=through(r);look(r,"palace");assert.deepEqual(t.p.at(-1),[palace.x+4,castle.y1+4]);assert.ok(Math.abs(r.p.at(-1)[0]-palace.x)<1&&t.length>r.length&&t.d.length===t.p.length);}look(route(gate(h),{x:middle(BOSS_SPOTS[i%4]).x,y:middle(BOSS_SPOTS[i%4]).y+175},walls),"boss");look(route(gate(h),gate(n),walls),"raid");
  const p=[...places].sort((a,b)=>Math.hypot(a.cell%SIZE-h%SIZE,(a.cell-h)/SIZE)-Math.hypot(b.cell%SIZE-h%SIZE,(b.cell-h)/SIZE))[2];look(route(gate(h),middle(p.cell),walls),"place");
 }
 assert.equal(roads,96);
});
test("squads leave a crowd of lairs along the seams between them",()=>{
 const homes=[];for(let c=3*SIZE+3;homes.length<200;c++){if(c%SIZE>40){c+=SIZE-38;continue;}if(canLive(c)&&!tooClose(c,homes))homes.push(c);}
 const walls=wallsOf(homes),gate=h=>{const p=heart(h);return {x:p.x,y:p.y+80};};let deepest=0,all=0,bad=0;
 for(let i=0;i<60;i++){
  const r=route(gate(homes[i*3]),i%2?gateway:gate(homes[(i*41+90)%200]),walls);
  for(const [x,y] of r.p){all++;const d=Math.max(...walls.map(q=>Math.min(q.w-Math.abs(x-q.x),q.h-Math.abs(y-q.y))));deepest=Math.max(deepest,d);if(d>40)bad++;}
 }
 assert.ok(bad/all<.01,bad+" of "+all+", deepest "+Math.round(deepest));
});
test("the land of the palace is ten by ten cells and nobody settles or hunts there",()=>{
 assert.deepEqual([own.x0+own.x1,own.y0+own.y1,own.x1-own.x0],[WORLD,WORLD,10*CELL]);assert.ok(PALACE.cells.every(inYard));
 for(let s=0;s<SECTORS;s++){const g=groundOf(s),all=[...g.sites.flat(),...g.rocks.map(r=>r.cell)];assert.equal(new Set(all).size,all.length);
  for(const c of all){const {x,y}=at(c);assert.ok(x<YARD.x-1||x>YARD.x+YARD.size||y<YARD.y-1||y>YARD.y+YARD.size);assert.ok(all.every(d=>d===c||near(c,d)>1));}}
 for(const s of [27,28,35,36])for(let w=0;w<40;w++)assert.ok(placesIn(s,Date.UTC(2027,0,3)+w*WAVE,36).every(p=>!inYard(p.cell)));
});
test("woods come up to the palace, but no tree stands in it or before its gate",()=>{
 let around=0;
 for(const s of [27,28,35,36])for(const n of natureOf(s)){
  if(n.x>own.x0&&n.x<own.x1&&n.y>own.y0&&n.y<own.y1)around++;
  const low=wallAt(n.x);assert.ok(low===null||n.y<castle.y0||n.y>low+20,n.k+" "+Math.round(n.x-WORLD/2)+" "+Math.round(n.y-WORLD/2));
  assert.ok(Math.hypot(n.x-gateway.x,(n.y-gateway.y)*1.2)>200);
 }
 assert.ok(around>12,"trees "+around);
 assert.equal(wallAt(castle.x0-1),null);assert.equal(wallAt(WORLD/2),castle.y1);
});

import {createPalace,paintVista,palaceVista,siege} from "./map-palace.mjs";
import {crestColor} from "./clan-view.mjs";
// A canvas that writes down what is done with it.
const canvasOn=(log,node={})=>Object.assign(node,{width:0,height:0,getContext:()=>new Proxy({canvas:node},{get:(o,k)=>k in o?o[k]:(...a)=>{log.push([k,...a]);return {addColorStop(){},data:[]};},set:(o,k,v)=>{log.push(["="+k,v]);return true;}})});
test("the map loads the keep and its cloth once, and draws them at the gate",()=>{
 const files=[],calls=[],keep=createPalace({doc:{createElement:()=>canvasOn([])},load:name=>{files.push(name);return {naturalWidth:945};}});
 const ctx={drawImage:(...args)=>calls.push(args)};
 assert.deepEqual(files,[]);
 for(const z of [.16,1.6])assert.equal(keep.draw(ctx,z,null),true);
 assert.deepEqual(files,["palace-keep","palace-cloth"]);
 const [,x,y,w,h]=calls[0];
 assert.equal(x+w/2,palace.x);assert.equal(y+h*.99,castle.y1);assert.ok(calls[0][0].width<calls[1][0].width,"a small copy from afar");
});
test("every banner takes the colour of the clan, once for each owner, and nobody's palace has none",()=>{
 const log=[],keep=createPalace({doc:{createElement:()=>canvasOn(log)},load:()=>({naturalWidth:945})}),ctx={drawImage(){}},dyes=()=>log.filter(([k,v])=>k==="=fillStyle").map(([,v])=>v);
 keep.draw(ctx,1,null);assert.deepEqual(dyes(),[]);
 for(let i=0;i<3;i++)keep.draw(ctx,1,crestColor(2));keep.draw(ctx,1,crestColor(3));keep.draw(ctx,1,null);
 assert.deepEqual(dyes(),[crestColor(2),crestColor(3)]);
 const free=[],held=[];const doc={createElement:()=>canvasOn([])};
 for(const [l,owner] of [[free,null],[held,{crest:4}]]){const node=canvasOn(l,{ownerDocument:doc});paintVista(node.getContext(),{},{owner,log:[]},0,0);}
 const colours=l=>l.filter(([k])=>k==="=fillStyle").map(([,v])=>v);
 for(let crest=1;crest<=4;crest++)assert.equal(colours(free).includes(crestColor(crest)),false,"nobody's palace wears crest "+crest);
 assert.ok(colours(held).includes(crestColor(4)));
});
test("a phone without a window over the page keeps the panorama in the card, and closing leaves nothing",()=>{
 const on={},timers=new Set();let n=0;
 const doc={hidden:false,body:{append(){throw Error("no window here");}},addEventListener:(k,f)=>{on[k]=f;},removeEventListener:k=>{delete on[k];},createElement:()=>Object.assign(canvasOn([]),{append(){},remove(){},setAttribute(){},isConnected:true,naturalWidth:9,clientWidth:300}),
  defaultView:{setTimeout:()=>{timers.add(++n);return n;},clearTimeout:t=>timers.delete(t),performance:{now:()=>0}}};
 let button;const card={querySelector:s=>s==="h2"?{after:b=>{button=b;}}:{getAttribute:()=>"x"}},v=palaceVista(doc,()=>0,()=>({owner:null,log:[]}),false);
 v.attach(card,"Palace");button.onclick();v.attach(card,"Palace");assert.equal(timers.size,1,"one clock whatever is redrawn");
 v.stop();assert.equal(timers.size,0);assert.deepEqual(Object.keys(on),[]);
});
test("scorch marks follow a recorded battle only and fade away",()=>{
 const battle={log:[{at:10000}]};
 assert.equal(siege({log:[]},10000),0);
 assert.deepEqual([9000,10000,160000,310000,500000].map(t=>siege(battle,t)),[0,1,.5,0,0]);
});
test("four guards: two keep the gate, two walk the square smoothly and never under the walls",()=>{
 assert.deepEqual(sentries(0),sentries(18000));
 for(let t=0;t<18000;t+=50){
  const list=sentries(t),next=sentries(t+50);assert.equal(list.length,4);assert.equal(list.filter(q=>q.walks).length,2);
  list.forEach((q,i)=>{
   assert.ok(onCourt(q.x,q.y));assert.ok(q.y>wallAt(q.x));
   assert.ok(Math.abs(q.x-gateway.x)>=(q.walks?200:120),"the way in stays free");
   assert.ok(Math.hypot(next[i].x-q.x,next[i].y-q.y)<3,"no jumps");
   if(!q.walks)assert.deepEqual(next[i],q);
  });
  for(const side of [-1,1]){const [a,b]=list.filter(q=>(q.x-gateway.x)*side>0);assert.ok(Math.abs(a.x-b.x)>70,"nobody walks through the post");}
 }
});
test("the name plate hangs below the steps at every zoom and is painted once for each owner",()=>{
 let long=100;const log=[],put=[],c={drawImage:(...a)=>put.push(a)},real=()=>log.filter(([k])=>k==="fillText").length;
 const doc={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>(...a)=>{log.push([k,...a]);return {addColorStop(){},width:long};},set:()=>true})})},view=createPalace({doc,load:()=>({complete:true,naturalWidth:906})});
 for(const z of [.16,.45,1.6])assert.equal(view.plate(c,"Red Fang",3,"#fff",z),true);
 assert.equal(real(),1);view.plate(c,"Red Fang",4,"#fff",1);assert.equal(real(),2);
 for(const [,x,y,w] of put){assert.ok(y>=castle.y1+320,"the gate and the steps stay in sight");assert.ok(Math.abs(x+w/2-palace.x)<1);}
 // On the screen it takes 116 points from afar; a long name widens it a little and stays readable.
 const at=(name,z)=>{put.length=0;view.plate(c,name,3,"#fff",z);return put[0][3]*z;};
 assert.equal(Math.round(at("Red Fang",.3)),116);long=1200;assert.ok(at("A very long name of a clan",.3)<=151);long=100;
 const half=createPalace({doc,load:()=>({complete:false,naturalWidth:906})});
 assert.equal(half.plate(c,"Red Fang",3,"#fff",1),false,"half a picture is never painted into a copy");
});
test("the approach is loaded once and kept clear of trees",()=>{
 const files=[],keep=createPalace({doc:{createElement:()=>canvasOn([])},load:name=>{files.push(name);return {naturalWidth:1050,naturalHeight:700};}});
 const c=canvasOn([]).getContext("2d");
 keep.ground(c,0);keep.ground(c,100);
 assert.deepEqual(files,["palace-yard"]);
 keep.scene(c,0,1,()=>Infinity);keep.scene(c,9,1,()=>Infinity);assert.deepEqual(files.slice(1),["palace-guard","palace-lamp","palace-statue"]);
 // The ground with its shadows is one picture: one draw in a frame, nothing is baked on the phone but the soft light.
 const made=[],full=createPalace({doc:{createElement:()=>{made.push(1);return canvasOn([]);}},load:()=>({naturalWidth:1302,naturalHeight:1302})}),seen=[];
 for(let i=0;i<3;i++)full.ground(new Proxy({},{get:(o,k)=>(...q)=>{if(k==="drawImage")seen.push(q);return {addColorStop(){}};},set:()=>true}),i);
 assert.equal(made.length,1);assert.equal(seen.filter(q=>q[3]===1480).length,3);
 // A tree is kept away by its crown, not only by its trunk, and the statues stand in the open.
 for(const x of [-362,362])assert.ok(onCourt(gateway.x+x,castle.y1+215,40));
 for(const y of [300,600,900])assert.ok(onCourt(gateway.x+185,castle.y1+y,40),"a crown never hangs over the road");
 assert.ok(onCourt(gateway.x,gateway.y+250));
 assert.ok(!onCourt(gateway.x+500,gateway.y+250));
 assert.equal(lamps.length,4);for(const p of lamps)assert.ok(onCourt(p.x,p.y),"no tree grows into a lantern");
});
