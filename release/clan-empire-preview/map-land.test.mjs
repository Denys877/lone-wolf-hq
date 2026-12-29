import test from "node:test";
import assert from "node:assert/strict";
import {access} from "node:fs/promises";
import {CELL,natureOf,size} from "./map-ground.mjs";
import {SIZE} from "./map-world.mjs";
import {LEVELS,paved,cover,feel,growth,levelFor,spanOf} from "./map-land.mjs";
const flat={moss:.5,soil:.5,litter:.5};
test("the land is sharp at every zoom and one screen never needs too many pieces",()=>{
 for(const dpr of [1,2])for(let z=.16;z<=1.6;z+=.02){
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
test("every picture of the land is there",async()=>{for(const n of ["land-grass","land-moss","land-soil","land-litter","land-stone","growth"])await access(new URL("./assets/map/"+n+".webp",import.meta.url));});
test("the paving lies inside the yard of the palace and nowhere else",()=>{
 const M=SIZE*CELL/2;for(let i=-4;i<5;i++)for(let j=-4;j<5;j++)assert.equal(paved(M+i*140,M+j*140),1);
 for(const [x,y] of [[M-720,M],[M+720,M],[M,M-720],[M+300,M+720],[M,M+800],[1000,1000]])assert.equal(paved(x,y),0);assert.equal(paved(M,M+660),1);
});
