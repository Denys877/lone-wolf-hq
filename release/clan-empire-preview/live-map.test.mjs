import test from "node:test";
import assert from "node:assert/strict";
import {read} from "./live-files.mjs";
import {along,route} from "./map-ground.mjs";
import {progress} from "./map-view.mjs";
import {createSquads,marchPose,packOf,showing,veil,veils,workOf} from "./map-squads.mjs";
import {alarmWords,countdown,defenseSum} from "./map-alarm.mjs";
import {clearOf,spread} from "./map-tags.mjs";
import {hornOrder,isHasteOrder} from "./dust-world.mjs";
import {ROADS,aidTrip,marchWords,marchCard} from "./map-march.mjs";
import {mistIn} from "./map-weather.mjs";
import {createFloor,createShelf} from "./map-gl.mjs";
import {createReports,mountWorld,parts} from "./map-door.mjs";
const road=()=>route({x:1000,y:1000},{x:2400,y:1900},[]),far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
test("the wolves walk where the server puts the squad and turn round for the way home",()=>{
 const r=road(),m={start:0,there:1000,leave:3000,end:4000};
 for(const now of [0,250,500,850]){const {k,back}=progress(m,now),[q]=packOf(r,k,back,3);assert.ok(far(q,along(r,k))<=(1-k)*1e-6+(k>.78?130:1),"leader at "+now);assert.ok(q.dx>0);}
 for(const now of [3200,3500,3900]){const {k,back}=progress(m,now),[q]=packOf(r,k,back,3);assert.ok(far(q,along(r,k))<115);if(k<.7)assert.ok(q.dx<0,"on the way home");}
 // Coming back to the page later gives the same place as watching all the time.
 const late=progress(m,3500);assert.deepEqual(packOf(r,late.k,late.back,3),packOf(r,progress(m,3500).k,true,3));
});
test("a squad is one to nine wolves, none jumps, and at work they stand",()=>{
 const r=road();assert.deepEqual([0,1,2,3,5,40].map(n=>packOf(r,.5,false,n).length),[1,1,2,3,5,9]);
 assert.deepEqual([1,2,3,4,10,11,25,26,50,51,100,101,900].map(showing),[1,2,3,3,3,4,4,5,5,7,7,9,9]);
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
 for(const f of ["map-gl.mjs","map-fight.mjs","battle-watch.mjs","map-squads.mjs","map-march.mjs","map-alarm.mjs","map-tags.mjs","map-weather.mjs"]){const text=await read(f);assert.doesNotMatch(text,/\bfetch\(|\bact\(|\border\(|setInterval|requestAnimationFrame/,f);}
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
test("on the spot the first two keep watch and the others carry sacks away from the place",()=>{
 const seen=new Set();for(let t=0;t<8000;t+=250)for(const q of workOf([0,0],5,t,false)){assert.ok(Math.hypot(q.x,q.y)<200);if(q.i<2)assert.ok(q.still);else{seen.add(!!q.sack);assert.equal(!!q.sack,q.dy>0);}}
 assert.deepEqual([...seen].sort(),[false,true]);assert.ok(workOf([0,0],5,900,true).every(q=>q.still));
});
test("a reinforcement called home turns round where it is",()=>{
 const T=1000,out=aidTrip({start:0,there:T});assert.deepEqual([progress(out,400).k,!!progress(out,400).back,!!progress(out,1200).busy],[.4,false,true]);
 // Called at 300 it is home at 600; called from its post at 5000 it needs the whole road.
 for(const [g,now,k] of [[{start:0,there:T,end:600},300,.3],[{start:0,there:T,end:600},450,.15],[{start:0,there:T,end:6000},5500,.5]]){const p=progress(aidTrip(g),now);assert.ok(p.back);assert.ok(Math.abs(p.k-k)<1e-9,JSON.stringify([g,now,p]));}
});
test("every kind of trip has its own colour and its words in six languages",()=>{
 assert.equal(new Set(["take","raid","aid","fort","back"].map(k=>ROADS[k])).size,5);
 const keys=Object.keys(marchWords("ru"));for(const l of ["uk","en","fr","zh","ar"]){assert.deepEqual(Object.keys(marchWords(l)),keys,l);assert.ok(Object.values(marchWords(l)).every(Boolean));}
});
test("a recall is asked about first, and a trip the rules do not let back has no button",async()=>{
 const card=await read("map-march.mjs"),map=await read("map-view.mjs");
 assert.match(card,/trip\.recall\?button\(w\.call,\(\)=>\{end\.disabled=false;confirmPay\(/);
 assert.deepEqual([...map.matchAll(/recall:"([a-z-]+)"/g)].map(m=>m[1]),["guard-back"]);
 for(const f of ["guard-view.mjs","fort-view.mjs"])assert.match(await read(f),/recall\(\(\)=>run\("(guard|fort)-back"\)\)/,f);
});
test("in the wedge nobody covers anybody, whichever way the road goes, and it turns without a jump",()=>{
 for(let a=0;a<360;a+=45){
  const r=route({x:4000,y:4000},{x:4000+1500*Math.cos(a/57.3),y:4000+1500*Math.sin(a/57.3)},[]);
  for(const n of [2,3,4,5,7,9])for(const back of [false,true]){
   let last=null;for(let s=0;s<=r.length;s+=6){const k=s/r.length,p=packOf(r,back?1-k:k,back,n);
    for(let i=0;i<n;i++)for(let j=0;j<i;j++)assert.ok(Math.abs(p[i].x-p[j].x)>55||Math.abs(p[i].y-p[j].y)>84,`${a} ${n} ${i}-${j} at ${k}`);
    if(last)p.forEach((q,i)=>assert.ok(far(q,last[i])<45,`${a} wolf ${i} jumps`));last=p;}
  }
 }
 const straight={p:[[4000,4000],[8000,4000]],d:[0,4000],length:4000};
 // The leader first, the standard-bearer in the middle of the wedge.
 const [lead,flag,...rest]=packOf(straight,.5,false,7);assert.ok(rest.every(q=>q.x<lead.x)&&rest.some(q=>q.x>flag.x)&&rest.some(q=>q.x<flag.x));assert.ok(Math.abs(flag.y-lead.y)<12);
});
test("plates of close lairs never cover each other and the own one stays",()=>{
 for(const count of [10,20])for(const f of [1,1.7,2.6]){
  const list=Array.from({length:count},(_,i)=>({id:i,x:(i%5)*256,y:Math.floor(i/5)*256+(i%2)*9,w:(90+(i*47)%190)*f,h:26*f,rank:i===7?0:3})),by=spread(list,3);
  assert.equal(by.get(7),0);assert.deepEqual([...by.keys()].length,count);
  const box=list.map(p=>({...p,y:p.y+by.get(p.id)}));for(const p of box)for(const q of box)if(p.id<q.id)assert.ok(Math.abs(p.x-q.x)>=(p.w+q.w)/2||Math.abs(p.y-q.y)>=p.h,`${p.id} and ${q.id} at ${f}`);
  assert.deepEqual([...spread([...list].reverse(),3)].sort((a,b)=>a[0]-b[0]),[...by].sort((a,b)=>a[0]-b[0]));
 }
 assert.equal(spread([{id:1,x:0,y:0,w:50,h:26,rank:3},{id:2,x:300,y:0,w:50,h:26,rank:3}]).get(2),0);
});
test("a name hangs over its own walls, never over the roof of the lair below",()=>{
 const plate=(id,x,y)=>({id,x,y:y+46,w:200,h:64}),lair=(id,x,y)=>({id,x,w:240,top:y-220,tall:180});
 const homes=[lair(1,0,0),lair(2,128,256),lair(3,600,0)],[a,b,c]=clearOf([plate(1,0,0),plate(2,128,256),plate(3,600,0)],homes);
 assert.ok(a.y+a.h<=homes[1].top+18+1e-6);assert.ok(a.y>=46-76);assert.equal(b.y,302);assert.equal(c.y,46);
 // Side by side nothing moves, and a place in the way of two goes by the higher one.
 assert.deepEqual(clearOf([plate(1,0,0),plate(4,256,0)],[lair(1,0,0),lair(4,256,0)]).map(p=>p.y),[46,46]);
});
test("the clock of an attack counts to the second",()=>{
 assert.deepEqual([1498000,1497001,60000,59999,1000,1,0,-5,3849000].map(countdown),["24:58","24:58","01:00","01:00","00:01","00:01","00:00","00:00","1:04:09"]);
 const keys=Object.keys(alarmWords("ru"));for(const l of ["uk","en","fr","zh","ar"]){assert.deepEqual(Object.keys(alarmWords(l)),keys);assert.ok(Object.values(alarmWords(l)).every(Boolean));}
});
test("the card tells how much of the help counts",()=>{
 const d=defenseSum({own:45,help:300},"en");assert.match(d.total,/ 90$/);assert.match(d.parts[1],/\+45 .* 45 .* 300$/);assert.ok(d.extra);
 const all=defenseSum({own:435,help:300},"en");assert.match(all.total,/ 735$/);assert.match(all.parts[1],/\+300 .* 435$/);assert.equal(all.extra,"");
 const none=defenseSum({own:178,help:0},"en");assert.match(none.total,/ 178$/);assert.match(none.parts[1],/nobody here now .* 178$/);
});

test("palace marches keep all eight steps in light mode, stop at the gate and respect reduced motion",()=>{
 const doc={createElement(){const sheet={getContext:()=>({drawImage:(_,x)=>{sheet.frame=x;}})};return sheet;}};
 const army=createSquads({doc,load:(_,ready)=>ready({})}),r=road();
 const frames=(k,back,calm=false)=>{
  const [leader]=packOf(r,k,back,2),seen=new Set();
  const c={save(){},restore(){},translate(){},scale(){},beginPath(){},ellipse(){},fill(){},drawImage(sheet){seen.add(sheet.frame);}};
  for(let t=0;t<840;t+=105)army.draw(c,leader,t,marchPose(calm,2));
  return seen.size;
 };
 assert.equal(frames(.5,false),8);
 assert.equal(frames(.5,true),8);
 assert.equal(frames(1,false),1);
 assert.equal(frames(.5,false,true),1);
});

test("the moving squad card uses the horn on the selected leg, not while working",()=>{
 const add=()=>({dataset:{},style:{},append(){},setAttribute(){}}),buttons=[],orders=[];
 const button=(label,click,disabled)=>{const b={label,click,disabled};buttons.push(b);return b;};
 const snapshot={character:{nickname:"Wolf",form:"black"},lair:{haste:{hornq:1,hornm:2,horn:5,left:2}}};
 const m={start:10,there:100,leave:300,end:400};
 const tick=marchCard({add,button,language:"ru",t:{h:"ч",m:"мин"},trip:{key:"take",kind:"take",m,n:4},cell:50,snapshot,progress,watched:()=>false,run:x=>orders.push(x)});
 const [short,medium,horn]=buttons.filter(b=>b.label.includes("Волчий рог"));
 assert.match(short.label,/15 мин/);assert.match(medium.label,/30 мин/);
 tick(25);assert.equal(horn.hidden,false);short.click();
 tick(110);assert.equal(horn.hidden,true);assert.equal(short.hidden,true);horn.click();
 tick(301);assert.equal(horn.hidden,false);medium.click();
 tick(400);assert.equal(horn.hidden,true);
 assert.deepEqual(orders,["haste:hornq:take-out:100","haste:hornm:take-back:400"]);
 for(const key of ["take","raid","boss","aid","fort","fort1","fort2","part0","part4"])
  assert.ok(isHasteOrder(hornOrder(key,m,310)));
 assert.equal(hornOrder("aid",aidTrip({start:0,there:20}),30),null);
});
