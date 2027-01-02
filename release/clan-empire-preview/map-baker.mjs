import {SIZE} from "./map-world.mjs";
import {CELL,natureOf,sectorsIn} from "./map-ground.mjs";
import {createLand} from "./map-land.mjs";
import {createForest,isWood} from "./map-forest.mjs";
import {bridgesIn,drowned} from "./map-water.mjs";
import {createPeaks,curtain,peaks,tall} from "./map-peaks.mjs";
// The land of the map is painted beside the game, in a thread of its own, so a quick finger meets
// finished land and the picture never waits. This file is both ends: the helper itself, when a browser
// starts it as a worker, and the hand that talks to it. A phone without such a helper, or one whose helper
// fails or falls silent, paints the land the way it did before.
export const still=n=>n.k!=="mount"&&n.k!=="lake"&&!drowned(n)&&!curtain(n);
// What stands behind the water and shows in it: [top, bottom, how to draw it].
export const createMirror=({forest,hills})=>(a,deep)=>{
 const list=[],M=130,cell=v=>Math.min(SIZE-1,Math.max(0,Math.floor(v/CELL))),turned=(y,f)=>(c,s)=>{c.save();c.translate(0,2*y);c.scale(1,-1);f(c,s);c.restore();};
 for(const s of sectorsIn({x0:cell(a.x0-M),y0:cell(a.y0-M),x1:cell(a.x1+M),y1:cell(a.y1)}))for(const n of natureOf(s))if(isWood(n.k)&&n.x>a.x0-M&&n.x<a.x1+M&&n.y>a.y0-M&&n.y<a.y1&&still(n)&&(deep(n.x,n.y+28)>0||deep(n.x,n.y+62)>0))list.push([n.y,n.y+M,turned(n.y+3,(c,s)=>forest().draw(c,n,s))]);
 if(hills().ready())for(const p of peaks)if(p.x>a.x0-200&&p.x<a.x1+200&&p.y>a.y0-380&&p.y<a.y1&&(deep(p.x,p.y+40)>0||deep(p.x-60,p.y+50)>0||deep(p.x+60,p.y+50)>0))list.push([p.y,p.y+tall(p),turned(p.y+6,(c,s)=>hills().draw(c,p,s))]);
 for(const b of bridgesIn({x0:a.x0-60,x1:a.x1+60,y0:a.y0-190,y1:a.y1+190}))list.push([b.y-190,b.y+190,c=>hills().glass(c,b)]);
 return list;
};
export const SILENCE=5000;
// The hand of the page. ready: the helper has its pictures; take: a finished piece; lost: there is no helper any more.
export function createBaker({start,ready,take,lost,fine=()=>true,asleep=()=>false,later=setTimeout,stop=clearTimeout}){
 let helper=null,asked="",timer=0,dead=false,tried=0,missed=0;
 const gone=()=>{if(dead)return;dead=true;stop(timer);try{helper?.terminate();}catch{}lost();};
 // Silent twice in a row, with somebody looking: a phone that was asleep gets its second chance.
 const watch=()=>{stop(timer);timer=asked?later(()=>{if(!asleep()&&++missed>1)gone();else watch();},SILENCE):0;};
 try{
  helper=start();helper.onerror=e=>{e.preventDefault?.();gone();};helper.onmessageerror=gone;
  helper.onmessage=({data})=>{
   if(dead){data.o?.close?.();return;}
   if(data.ready){ready();return;}
   if(!data.key||!data.o){gone();return;}
   // The first pieces are looked at: an empty or black picture means that this browser cannot do it.
   if(tried<2&&(tried++,!fine(data.o))){data.o.close?.();gone();return;}
   missed=0;asked=asked.split(" ").filter(k=>k!==data.key).join(" ");watch();take(data.key,data.o);
  };
 }catch{gone();}
 return {
  ask(list){const key=list.join(" ");if(dead||key===asked)return;asked=key;watch();helper.postMessage(list);},
  close(){dead=true;stop(timer);helper?.terminate?.();}
 };
}
// Does a finished piece look like land: opaque, neither black nor of one colour.
export function looksLikeLand(d){
 let low=255,top=0,sum=0;for(let i=0;i<d.length;i+=4){if(d[i+3]<250)return false;const v=(d[i]+2*d[i+1]+d[i+2])/4;low=Math.min(low,v);top=Math.max(top,v);sum+=v;}
 const mean=sum/(d.length/4);return mean>12&&mean<215&&top-low>3;
}
export const PICTURES=["land-grass","land-moss","land-soil","land-litter","land-pebbles","growth","forest","shore","peaks","bridges"];
// The helper.
async function work(scope){
 const canvas=()=>new OffscreenCanvas(1,1),doc={createElement:canvas},pics={};
 await Promise.all(PICTURES.map(async n=>{const r=await fetch(new URL("./assets/map/"+n+".webp",import.meta.url));if(!r.ok)throw Error(n);const i=await createImageBitmap(await r.blob());i.naturalWidth=i.width;i.naturalHeight=i.height;pics[n]=i;}));
 const load=(name,done)=>{if(!pics[name])return {naturalWidth:0};if(done)queueMicrotask(()=>done(pics[name]));return pics[name];},wake=()=>{};
 let forest=null,hills=null;hills=createPeaks({doc,load,wake});const land=createLand({doc,load,wake,mirror:createMirror({forest:()=>forest,hills:()=>hills})});forest=createForest({doc,pic:land.forest});
 const gate=new MessageChannel();let open=null;gate.port1.onmessage=()=>open?.();
 const pause=()=>new Promise(f=>{open=f;gate.port2.postMessage(0);});
 let wanted=[],busy=false;
 async function run(){
  if(busy)return;busy=true;
  for(let key;(key=wanted[0]);){
   const job=land.grow(...key.split(":").map(Number));let step,since=performance.now();
   while(!(step=job.next()).done)if(performance.now()-since>12){await pause();since=performance.now();if(!wanted.includes(key))break;}
   if(!step.done)continue;
   wanted=wanted.filter(k=>k!==key);const o=step.value.transferToImageBitmap();scope.postMessage({key,o},[o]);await pause();
  }
  busy=false;
 }
 const fail=e=>setTimeout(()=>{throw e;});
 scope.onmessage=({data})=>{wanted=data;run().catch(fail);};
 await pause();scope.postMessage({ready:true});
}
if(typeof WorkerGlobalScope!=="undefined"&&globalThis instanceof WorkerGlobalScope)work(globalThis).catch(e=>setTimeout(()=>{throw e;}));
