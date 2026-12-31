import {PEAKS} from "./map-relief.mjs";
import {castShadow} from "./map-land.mjs";
import {bridgesIn} from "./map-water.mjs";
// Mountains, waterfalls and bridges of the map. Twelve rocks lie in one picture, eight bridges in another.
// Where they stand is worked out once by docs/clan-empire/relief.mjs; no place, lair or road changes for them.
const CELLS=/*cells*/[[0,0,430,254],[432,0,430,224],[864,0,424,266],[0,268,420,203],[422,268,430,150],[884,473,400,174],[0,657,300,151],[302,657,300,189],[854,268,430,186],[604,657,220,118],[0,473,440,182],[442,473,440,174]]/*end*/;
// Left, top, width and height of a picture, then the middle of the bridge in it.
const SPANS=/*spans*/{s0:[0,0,477,213,198.4,154.4],s1:[479,0,492,435,212.7,263.5],s2:[973,0,299,503,86.8,298.8],s3:[1274,0,492,435,212.7,263.5],w0:[0,505,356,190,118.4,143.8],w1:[358,505,364,301,123.4,188.5],w2:[724,505,220,366,53.3,233.1],w3:[946,505,316,325,122.8,212.0]}/*end*/;
const FULL={s:372,w:223.2},FOOT=.035,HAZE=128,TRIM=[.22,.4,.44,.28];
// The whole width of a mountain is w; solid: 1 for a rock the squads go around, 2 for one with a waterfall.
export const peaks=(()=>{const n=PEAKS.split(" ").map(Number);return Object.freeze(Array.from({length:n.length/5},(_,i)=>Object.freeze({x:n[i*5]*4,y:n[i*5+1]*4,w:n[i*5+2],look:n[i*5+3],solid:n[i*5+4]})));})();
// Nothing grows right in front of a waterfall.
export const curtain=o=>falls.some(p=>Math.abs(o.x-p.x)<62+o.r&&o.y>p.y-60&&o.y<p.y+150);
export const tall=p=>p.w*CELLS[p.look][3]/CELLS[p.look][2];
const falls=peaks.filter(p=>p.solid===2);
// A lair next to a rock leaves less room for it: 1 as it is, 0 no rock at all, between them a small one.
export function room(p,dens){
 let k=1;
 for(const d of dens){const dx=Math.abs(d.x-p.x),dy=p.y-d.y;if(dx<128&&dy>-114&&dy<146)return 0;if(dx<p.w*.46+130&&dy>-150&&dy<tall(p)+70)k=Math.min(k,150/p.w);}
 return k;
}
export function createPeaks({doc,load,wake}){
 const rocks=load("peaks",()=>{half();wake();}),spans=load("bridges"),shades=new Map();let small=null,mist=null,sheet=null;
 const make=(w,h)=>{const o=doc.createElement("canvas");o.width=o.naturalWidth=Math.ceil(w);o.height=o.naturalHeight=Math.ceil(h);return o;};
 function half(){small=make(rocks.naturalWidth/2,rocks.naturalHeight/2);const g=small.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(rocks,0,0,small.width,small.height);}
 function shade(look){
  if(!shades.has(look)){const [x,y,w,h]=CELLS[look],o=make(w/2,h/2);o.getContext("2d").drawImage(small,x/2,y/2,w/2,h/2,0,0,w/2,h/2);// Most of that picture is empty: only the strip with the shadow is kept.
   const s=castShadow(doc,o,1).o,t=make(s.width*TRIM[2],s.height*TRIM[3]);t.getContext("2d").drawImage(s,-s.width*TRIM[0],-s.height*TRIM[1]);shades.set(look,t);}
  return shades.get(look);
 }
 // A thin veil of mist lies at the foot of the mountains.
 function haze(){
  if(mist)return mist;mist=make(HAZE,HAZE/2);const g=mist.getContext("2d");g.scale(1,.5);const r=g.createRadialGradient(64,64,4,64,64,64);r.addColorStop(0,"#b4c4d236");r.addColorStop(.55,"#a9bac81c");r.addColorStop(1,"#a9bac800");g.fillStyle=r;g.fillRect(0,0,HAZE,HAZE);return mist;
 }
 function draw(c,p,sharp,k=1){
  if(!small)return;const [x,y,w,h]=CELLS[p.look],W=p.w*k,H=W*h/w,f=sharp*W<w*.62?2:1;
  c.drawImage(f===2?small:rocks,x/f,y/f,w/f,h/f,p.x-W/2,p.y-H+W*FOOT,W,H);
 }
 function shadow(c,p,k=1){if(!small)return;const s=shade(p.look),W=p.w*k;c.drawImage(s,p.x-W+2*W*TRIM[0],p.y-W*.6+W*TRIM[1],2*W*TRIM[2],W*TRIM[3]);}
 const veil=(c,p,k=1)=>{const W=p.w*k*1.25;c.drawImage(haze(),p.x-W/2,p.y-W*.3,W,W*.42);};
 // Water that falls over the rock: threads slide down in two sheets, at two speeds. Their sides are ragged and thin.
 function threads(){
  if(sheet)return sheet;sheet=make(64,256);const g=sheet.getContext("2d");let s=77;const r=()=>(s=s*48271%2147483647)/2147483647;
  for(let i=0;i<330;i++){const u=(r()+r()+r())/3,x=u*64,y=r()*256,l=16+r()*70,v=r(),edge=1-Math.abs(u-.5)*1.7,W=.7+r()*1.9;g.globalAlpha=Math.max(.08,edge)*(.35+.5*r());g.fillStyle=v>.6?"#f4fbfa":v>.25?"#bfdcd9":"#4f8288";for(const Y of [y,y-256]){g.beginPath();g.ellipse(x,Y+l/2,W/2,l/2,0,0,7);g.fill();}}
  return sheet;
 }
 const puffs=[];
 function fall(c,p,stamp,plain){
  const k=p.w/330,foot=p.y+9*k,W=13*k,t=threads();
  // Two steps: a narrow one out of the cleft, a wider one from the ledge down to the pool.
  for(const [x,top,end,a,b,o] of [[-1,-88,-42,.62,.95,.4],[2,-46,9,1,1.5,0]]){
   const X=p.x+x*k,T=p.y+top*k,E=p.y+end*k,H=E-T;c.save();c.beginPath();c.moveTo(X-W*a,T+2*k);c.quadraticCurveTo(X-W*a*.3,T-3*k,X+W*a*.2,T);c.quadraticCurveTo(X+W*a*.7,T-1*k,X+W*a,T+4*k);c.quadraticCurveTo(X+W*b*.94,T+H*.5,X+W*b,E);c.quadraticCurveTo(X,E+5*k,X-W*b,E-1*k);c.quadraticCurveTo(X-W*b*.9,T+H*.4,X-W*a,T+2*k);c.clip();
   c.globalAlpha=.55;c.fillStyle="#2c5257";c.fillRect(X-W*b*.8,T-4,W*b*1.6,H+10);
   for(const [v,z] of [[.06,1],[.1,1.3]]){const L=120*k*z,y=(stamp*v+o*L)*k%L;c.globalAlpha=1;for(let Y=T-L+y;Y<E+8;Y+=L)c.drawImage(t,X-W*b*1.12,Y,W*b*2.24,L);}
   c.restore();
  }
  c.globalAlpha=.8;c.drawImage(haze(),p.x-22*k,p.y-52*k,48*k,18*k);
  // Spray and mist where the water meets the pool.
  if(!puffs.length)for(let i=0;i<9;i++)puffs.push([i*.618%1,(i*.37%1-.5)*2]);
  for(const [a,b] of puffs){const f=(stamp/2600+a)%1,R=(16+26*f)*k;c.globalAlpha=Math.sin(Math.PI*f)*.9;c.drawImage(haze(),p.x+b*(16+22*f)*k-R*1.3,foot-(4+30*f)*k-R*.8,R*2.6,R*1.6);}
  if(!plain){c.fillStyle="#eaf6f3";for(let i=0;i<14;i++){const f=(stamp/(620+i*23)+i*.31)%1,x=p.x+((i*.47%1)-.5)*(20+50*f)*k,y=foot-Math.sin(Math.PI*f)*(9+i%5*4)*k;c.globalAlpha=.75*(1-f);c.fillRect(x,y,1.5,1.9);}}
  c.globalAlpha=.4;c.strokeStyle="#eef8f4";c.lineWidth=2.2*k;c.beginPath();c.ellipse(p.x+2*k,foot+2*k,W*(1.7+.1*Math.sin(stamp/300)),5*k,0,.3,2.8);c.stroke();c.globalAlpha=1;
 }
 // Bridges lie on the ground: whoever walks over one is drawn after it.
 function bridges(c,area,glow,dens){
  if(!spans.naturalWidth)return;
  for(const b of bridgesIn(area)){
   // Somebody has settled on this very bank: the bridge gives way.
   if(dens.some(d=>Math.abs(d.x-b.x)<b.half+120&&Math.abs(d.y-40-b.y)<b.half+120))continue;
   const kind=b.stone?"s":"w",[x,y,w,h,mx,my]=SPANS[kind+b.q],k=2*b.half/FULL[kind];c.drawImage(spans,x,y,w,h,b.x-mx*k,b.y-my*k,w*k,h*k);
   if(glow?.width)for(const s of [1,-1]){const R=b.stone?46:30;c.globalAlpha=.6;c.drawImage(glow,b.x+b.dx*s*b.half*.94-R+(b.stone?0:s*b.dy*14),b.y+b.dy*s*b.half*.94-R-(b.stone?26:48),2*R,2*R);c.globalAlpha=1;}
  }
 }
 return {draw,shadow,veil,fall,bridges,ready:()=>!!small};
}
