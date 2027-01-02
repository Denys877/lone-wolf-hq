import test from "node:test";
import assert from "node:assert/strict";
import {access} from "node:fs/promises";
import {CELL,natureOf,size} from "./map-ground.mjs";
import {SIZE} from "./map-world.mjs";
import {LEVELS,cover,feel,growth,keepLevel,levelFor,spanOf} from "./map-land.mjs";
import {PICTURES,createBaker,looksLikeLand} from "./map-baker.mjs";
const flat={moss:.5,soil:.5,litter:.5};
test("the land is sharp at every zoom and one screen never needs too many pieces",()=>{
 for(const dpr of [1,2,3])for(let z=.16;z<=1.6;z+=.02){
  const k=levelFor(z*dpr);assert.ok(LEVELS[k]>=z*dpr*.6||k===0,`${z} ${dpr}`);
  const n=(Math.ceil(430/z/spanOf(k))+1)*(Math.ceil(800/z/spanOf(k))+1);assert.ok(n<=42,`${z} ${dpr} ${n}`);
 }
});
test("litter lies under the trees, and all four kinds of ground are met",()=>{
 const seen={moss:0,soil:0,litter:0,grass:0};let under=0,trees=0;
 for(const o of natureOf(9)){if(o.k!=="firs"&&o.k!=="trees")continue;const y=o.y-size[o.k]*.1,{wood,stone}=feel(o.x,y,8,2);trees++;if(cover(o.x,y,wood[0],stone[0],flat).litter>.8)under++;}
 assert.ok(trees>50&&under/trees>.95,under+"/"+trees);
 const n=100,d=40,{wood,stone}=feel(3200,3200,d,n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const c=cover(3200+i*d,3200+j*d,wood[j*n+i],stone[j*n+i],flat);for(const v of Object.values(c))assert.ok(v>=0&&v<=1);for(const k of ["moss","soil","litter"])if(c[k]>.7)seen[k]++;if(c.moss+c.soil+c.litter<.3)seen.grass++;}
 for(const [k,v] of Object.entries(seen))assert.ok(v>n*n*.05,k+" "+v);
});
test("tufts stand in the same places whichever piece is drawn, up to the edge of the map",()=>{
 const key=t=>t.x+":"+t.y,inside=(t,a,b,c,d)=>t.x>=a&&t.x<c&&t.y>=b&&t.y<d;
 const all=growth(5000,5000,5800,5800).filter(t=>inside(t,5100,5100,5700,5700)).map(key).sort();
 const parts=[[5100,5400],[5400,5700]].flatMap(([y,Y])=>[[5100,5400],[5400,5700]].flatMap(([x,X])=>growth(x-40,y-40,X+40,Y+40).filter(t=>inside(t,x,y,X,Y)))).map(key).sort();
 assert.ok(all.length>40);assert.deepEqual(parts,all);
 const W=SIZE*CELL;assert.ok(growth(W-300,W-300,W+40,W+40).every(t=>Number.isFinite(t.s)&&t.n>=0&&t.n<8));
});
test("every picture of the land is there",async()=>{for(const n of ["land-grass","land-moss","land-soil","land-litter","growth"])await access(new URL("./assets/map/"+n+".webp",import.meta.url));});
test("two fingers wavering around an edge do not change the land to and fro",()=>{
 const changes=pick=>{let k,n=0;for(let i=0;i<60;i++){const was=k;k=pick(k,1.04+.05*Math.sin(i));if(was!==undefined&&was!==k)n++;}return n;};
 assert.ok(changes((k,s)=>levelFor(s))>5);assert.equal(changes(keepLevel),0);
 for(let k=0;k<LEVELS.length;k++)for(let s=.16;s<=3.2;s+=.02){const n=keepLevel(k,s);assert.ok(LEVELS[n]>=s*.6||n===0,k+" "+s);}
});
function helper(extra={}){
 const log=[],timers=[],h={posted:[],postMessage(l){h.posted.push(l);},terminate(){log.push("terminate");}};
 const baker=createBaker({start:()=>h,ready:()=>log.push("ready"),take:k=>log.push(k),lost:()=>log.push("lost"),later:f=>timers.push(f),stop:()=>{},...extra});
 return {baker,log,h,tell:data=>h.onmessage({data}),silence:()=>timers.at(-1)()};
}
test("the helper gets one order for the same pieces and hands over what it has painted",()=>{
 const {baker,log,h,tell}=helper();tell({ready:true});
 baker.ask(["1:0:0","1:1:0"]);baker.ask(["1:0:0","1:1:0"]);assert.equal(h.posted.length,1);
 tell({key:"1:0:0",o:{}});baker.ask(["1:1:0"]);assert.equal(h.posted.length,1);baker.ask(["1:1:0","1:2:0"]);assert.equal(h.posted.length,2);
 assert.deepEqual(log,["ready","1:0:0"]);
});
test("a helper that fails, falls silent or paints nothing is let go once, and the page paints itself",()=>{
 const broken=helper();broken.h.onerror({});broken.h.onerror({});assert.deepEqual(broken.log,["terminate","lost"]);broken.baker.ask(["1:0:0"]);assert.equal(broken.h.posted.length,0);
 const mute=helper();mute.baker.ask(["1:0:0"]);mute.silence();assert.deepEqual(mute.log,[]);mute.silence();assert.deepEqual(mute.log,["terminate","lost"]);
 const asleep=helper({asleep:()=>true});asleep.baker.ask(["1:0:0"]);for(let i=0;i<5;i++)asleep.silence();assert.deepEqual(asleep.log,[]);
 const empty=helper({fine:()=>false});empty.baker.ask(["1:0:0"]);empty.tell({key:"1:0:0",o:{}});assert.deepEqual(empty.log,["terminate","lost"]);
 const none=[];createBaker({start(){throw Error("no");},lost:()=>none.push(1)});assert.equal(none.length,1);
 const px=f=>Uint8ClampedArray.from({length:1024},(_,i)=>i%4===3?255:f(i>>2));
 assert.ok(looksLikeLand(px(i=>50+i%30)));assert.ok(!looksLikeLand(px(()=>0)));assert.ok(!looksLikeLand(px(()=>90)));assert.ok(!looksLikeLand(new Uint8ClampedArray(1024)));
});
test("the helper fetches only pictures that exist",async()=>{for(const n of PICTURES)await access(new URL("./assets/map/"+n+".webp",import.meta.url));});
