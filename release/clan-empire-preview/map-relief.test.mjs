import test from "node:test";
import assert from "node:assert/strict";
import {read} from "./live-files.mjs";
import {BOSS_SPOTS,GREEN,SECTORS,SIZE,groundOf} from "./map-world.mjs";
import {CELL,WORLD,castle,middle,natureOf} from "./map-ground.mjs";
import {curtain,peaks,room,tall} from "./map-peaks.mjs";
import {bridgesIn,depthAt,depths,drawFlow,drowned,face,lanes,shoreline,waters} from "./map-water.mjs";
import {onRoad,roadUnder,trail} from "./map-land.mjs";
import {onCourt} from "./map-palace.mjs";
const sites=[],rocks=[];for(let s=0;s<SECTORS;s++){const g=groundOf(s);sites.push(...g.sites.flat().map(middle));rocks.push(...g.rocks.map(r=>({k:r.kind,...middle(r.cell)})));}
const everywhere={x0:0,y0:0,x1:WORLD,y1:WORLD};
test("no water and no mountain on a place of loot, a boss or the palace",()=>{
 for(const p of sites){assert.ok(depthAt(p.x,p.y)<-20,JSON.stringify(p));assert.ok(!peaks.some(o=>Math.abs(o.x-p.x)<o.w*.4+30&&p.y>o.y-tall(o)-20&&p.y<o.y+20),"behind a mountain "+JSON.stringify(p));}
 for(const p of BOSS_SPOTS.map(middle)){for(const [x,y] of [[0,0],[190,0],[-190,0],[0,190],[0,-190]])assert.ok(depthAt(p.x+x,p.y+y)<-20);assert.ok(peaks.every(o=>Math.hypot(o.x-p.x,o.y-p.y)>300));}
 for(let y=castle.y0-120;y<castle.y1+500;y+=60)for(let x=castle.x0-90;x<=castle.x1+90;x+=60)assert.ok(depthAt(x,y)<0,x+","+y);
 assert.ok(peaks.every(o=>o.x+o.w/2<castle.x0-60||o.x-o.w/2>castle.x1+60||o.y<castle.y0-60||o.y-tall(o)>castle.y1+60));
});
test("every rock and lake that squads go around is still seen in its place",()=>{
 for(const r of rocks)if(r.k==="mount")assert.ok(peaks.some(p=>p.solid&&Math.abs(p.x-r.x)<4&&Math.abs(p.y-r.y-16)<4),JSON.stringify(r));else assert.ok(depthAt(r.x,r.y-46)>0,JSON.stringify(r));
 // Ridges that are only a picture stay out of the green land, where lairs stand.
 const belt=(GREEN+1)*CELL;for(const p of peaks)if(!p.solid)assert.ok(Math.min(p.x,p.y,WORLD-p.x,WORLD-p.y)>belt);
});
test("twelve different mountains, and neighbours do not look alike",()=>{
 assert.equal(new Set(peaks.map(p=>p.look)).size,12);assert.ok(peaks.filter(p=>p.solid===2).length>=8);
 let same=0;for(const p of peaks){const n=peaks.filter(o=>o!==p).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];same+=n.look===p.look;}assert.ok(same/peaks.length<.12,String(same/peaks.length));
});
test("a lair is never hidden: rocks and bridges make room for it",()=>{
 const p=peaks.find(o=>o.solid===1&&o.w>220);assert.equal(room(p,[]),1);assert.equal(room(p,[{x:p.x+60,y:p.y-60}]),0);const k=room(p,[{x:p.x+200,y:p.y-90}]);assert.ok(k<1&&k>0);
});
test("rivers are wide and narrow, never broken, and lakes have many sizes",()=>{
 const {rivers,lakes}=waters();assert.ok(rivers.length>=12);const w=rivers.flat().map(p=>p[2]);assert.ok(Math.min(...w)>=12&&Math.min(...w)<18&&Math.max(...w)>55);
 for(const r of rivers)for(let i=1;i<r.length;i++)assert.ok(Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1])<40);
 assert.ok(Math.max(...lakes.map(l=>l.r))>2.5*Math.min(...lakes.map(l=>l.r)));assert.ok(lakes.length>=rocks.filter(r=>r.k==="lake").length);
 // A square of points and a single point tell the same.
 const [x,y]=rivers[0][60],f=depths(x-64,y-64,32,5);assert.ok(Math.abs(f[12]-depthAt(x,y))<1e-3&&f[12]>0);
});
test("a bridge crosses the water from bank to bank and its paths meet the old ones",()=>{
 const list=bridgesIn(everywhere);assert.ok(list.filter(b=>b.stone).length>=8&&list.filter(b=>!b.stone).length>=8);
 for(const b of list){
  assert.ok(depthAt(b.x,b.y)>0);for(const s of [1,-1])assert.ok(depthAt(b.x+b.dx*s*b.half,b.y+b.dy*s*b.half)<0,JSON.stringify([b.x,b.y,s]));
  for(const e of [b.lane[16],b.lane[33]])assert.ok(trail(...e)>.3,JSON.stringify(e));
  const p=b.lane[8];assert.ok(lanes(p[0]-20,p[1]-20,10,5)[12]>.5);
 }
});
test("no tree stands in the water, and most of the woods stay",()=>{
 let all=0,gone=0;for(let s=0;s<SECTORS;s+=5)for(const o of natureOf(s)){if(o.k==="mount"||o.k==="lake")continue;all++;const v=drowned(o)||curtain(o);gone+=v;if(!v)assert.ok(depthAt(o.x,o.y)<=0);}
 assert.ok(gone/all<.12,String(gone/all));
});
test("the water costs a phone only a few strokes and nothing where there is none",()=>{
 let strokes=0;const c=new Proxy({},{get:(o,k)=>k==="stroke"?()=>strokes++:()=>{},set:()=>true}),[x,y]=waters().rivers[0][80];
 assert.equal(drawFlow(c,{x0:x-240,x1:x+240,y0:y-450,y1:y+450},5000,1),true);assert.ok(strokes<40,String(strokes));
 assert.equal(drawFlow(c,{x0:-900,x1:-500,y0:0,y1:400},5000,1),false);
});
test("the pictures hold every mountain and bridge",async()=>{
 const text=await read("map-peaks.mjs"),[cells,near]=["cells","near"].map(k=>JSON.parse(new RegExp("/\\*"+k+"\\*/(.*?)/\\*end").exec(text)[1])),spans=[.../\/\*spans\*\/\{(.*?)\}/.exec(text)[1].matchAll(/([sw]\dr?):(\[[^\]]+\])/g)];
 assert.equal(cells.length,12);for(const [x,y,w,h] of cells)assert.ok(x+w<=1844&&y+h<=1466);near.forEach(([x,y,w,h],i)=>{assert.ok(x+w<=2764&&y+h<=2195);assert.ok(Math.abs(w/h/(cells[i][2]/cells[i][3])-1)<.01,"the same rock from near");});assert.equal(near.length,12);assert.equal(spans.length,16);for(const s of spans){const [x,y,w,h,a,b]=JSON.parse(s[2]);assert.ok(x+w<=1518&&y+h<=2060&&a>0&&a<w&&b>0&&b<h);}
 assert.equal(SIZE*CELL,WORLD);
});
test("lakes are wide, many-shaped and some have an island",()=>{
 const {lakes,isles}=waters();assert.ok(lakes.filter(l=>l.r>150).length>=25);assert.ok(isles.length>=20);
 for(const o of isles){assert.ok(depthAt(o.x,o.y)<-10,JSON.stringify(o));assert.ok([[0,1.9],[0,-1.9],[2.2,0],[-2.2,0]].some(([x,y])=>depthAt(o.x+x*o.r,o.y+y*o.r)>5),JSON.stringify(o));}
});
test("the water of a piece is worked out pixel by pixel: clear at the bank, dense in the middle",()=>{
 const [x,y,w]=waters().rivers[0].reduce((a,b)=>b[2]>a[2]?b:a),W=384,size=576,n=130,d=W/128,x0=x-W/2,y0=y-W/2,f=depths(x0-d/2,y0-d/2,d,n),make=()=>({data:new Uint8ClampedArray(size*8*4)}),[a,b,c]=[make(),make(),make()],run=face(f,n,{x0,y0,W,size,top:284,rows:8},a,b,c);let s;do s=run.next();while(!s.done);
 assert.equal(s.value,true);assert.ok(w>40);const at=X=>a.data[(4*size+X)*4+3];assert.ok(at(288)>215,String(at(288)));
 // Between two pixels the picture never jumps by a whole cell of the grid: the edge itself is one or two pixels wide.
 let shallow=0;for(let i=0;i<size;i++){const v=at(i);if(b.data[(4*size+i)*4+3]&&v>90&&v<170)shallow++;}assert.ok(shallow>4,"shallows "+shallow);
 assert.ok(shoreline(x0-300,y0-300,x0+700,y0+700,depthAt).length>5);
});
test("the water of a piece keeps the colours it was given: dark in the middle, clear at the bank",()=>{
 const [x,y]=waters().rivers[0].reduce((a,b)=>b[2]>a[2]?b:a),W=384,size=576,n=130,d=W/128,x0=x-W/2,y0=y-W/2,f=depths(x0-d/2,y0-d/2,d,n),make=()=>({data:new Uint8ClampedArray(size*8*4)}),[a,b,c]=[make(),make(),make()],run=face(f,n,{x0,y0,W,size,top:284,rows:8},a,b,c);while(!run.next().done);
 const at=(4*size+288)*4,near=(v,w)=>Math.abs(v-w)<=9;assert.ok(near(a.data[at],0x12)&&near(a.data[at+1],0x3f)&&near(a.data[at+2],0x48),[...a.data.slice(at,at+4)].join());
});
test("a canvas that is filled again and again is small and lies in plain memory, or an iPhone mixes the pictures up",async()=>{
 const text=await read("map-land.mjs");assert.match(text,/FLOW=PIECE\/6/);assert.ok(576*(576/6)<256*256);
 for(const m of text.matchAll(/(\w+)=film\(\)|const film=[^\n]+/g))if(m[0].startsWith("const film"))assert.match(m[0],/willReadFrequently:true/);
 // Nothing else in the land is filled with pixels but the small mask, the films and pictures made once.
 assert.deepEqual([...text.matchAll(/(\S{1,24})\.putImageData/g)].map(m=>m[1].split(/[;{(]/).at(-1)).filter(v=>!["mg","g","\"2d\")",")"].includes(v)),[]);
});

test("nothing comes up on a road, on a bridge or on the way to the palace",()=>{
 // The whole picture of a place is clear of the road; three near the palace have less room.
 let tight=0;for(const p of sites){tight+=onRoad(p.x,p.y-28,90,58);assert.ok(!onRoad(p.x,p.y-28,54,34),"a place on a road "+JSON.stringify(p));assert.ok(!onCourt(p.x,p.y,50),JSON.stringify(p));}
 assert.ok(tight<=3,String(tight));
 let n=0;for(let s=0;s<SECTORS;s+=3)for(const o of natureOf(s)){if(o.k==="mount"||o.k==="lake")continue;n++;assert.ok(!onRoad(o.x,o.y,o.r*.9),o.k+" on a road");}assert.ok(n>5000);
 const b=waters().bridges[0];assert.ok(onRoad(b.x,b.y,5)&&onRoad(...b.lane[8],5)&&onRoad(...b.lane[25],5));
 // The ground of a lair: some lie on a road, most beside it.
 const under=sites.map(roadUnder);assert.ok(under.every(v=>v>=0&&v<=1)&&under.filter(v=>v===0).length>sites.length/2);
});
