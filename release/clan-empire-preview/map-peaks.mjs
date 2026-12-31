import {PEAKS} from "./map-relief.mjs";
import {castShadow} from "./map-land.mjs";
import {bridgesIn} from "./map-water.mjs";
// Mountains, waterfalls and bridges of the map. Twelve rocks lie in one picture, eight bridges and what the water shows of them in another.
// Where they stand is worked out once by docs/clan-empire/relief.mjs; no place, lair or road changes for them.
const CELLS=/*cells*/[[0,0,600,448],[602,0,600,402],[1204,0,600,482],[0,484,560,332],[0,895,500,216],[1004,895,480,251],[0,1169,380,204],[382,1169,380,295],[502,895,500,272],[764,1169,260,139],[562,484,640,409],[1204,484,640,401]]/*end*/;
const NEAR=/*near*/[[0,0,900,672],[902,0,900,603],[1804,0,900,724],[0,726,840,498],[0,1342,750,325],[1504,1342,720,377],[0,1751,570,305],[572,1751,570,442],[752,1342,750,407],[1144,1751,390,208],[842,726,960,614],[1804,726,960,601]]/*end*/;
// Left, top, width and height of a picture, then the middle of the bridge in it.
const SPANS=/*spans*/{s0:[0,0,662,327,275.2,224.5],s1:[664,0,682,614,295.0,376.7],s2:[0,616,433,709,126.4,424.8],s3:[435,616,682,614,295.0,376.7],w2:[1119,616,309,515,77.4,323.4],w0:[0,1327,504,270,174.6,199.5],w1:[506,1327,520,428,186.6,261.4],w3:[1028,1327,454,461,186.6,294.1],s0r:[0,1790,256,152,128.0,28.0],s1r:[258,1790,274,246,137.2,89.6],s2r:[534,1790,118,268,58.8,112.4],s3r:[654,1790,274,246,137.2,89.6],w0r:[930,1790,162,125,81.2,12.8],w1r:[1094,1790,174,199,86.8,58.0],w2r:[1270,1790,72,226,36.0,69.6],w3r:[1344,1790,174,214,86.8,58.0]}/*end*/;
const FULL={s:516,w:309.6},FOOT=.035,HAZE=128,TRIM=[.22,.4,.44,.28];
// The whole width of a mountain is w; solid: 1 for a rock the squads go around, 2 for one with a waterfall.
export const peaks=(()=>{const n=PEAKS.split(" ").map(Number);return Object.freeze(Array.from({length:n.length/5},(_,i)=>Object.freeze({x:n[i*5]*4,y:n[i*5+1]*4,w:n[i*5+2],look:n[i*5+3],solid:n[i*5+4]})));})();
// Nothing grows right in front of a waterfall.
export const curtain=o=>falls.some(p=>Math.abs(o.x-p.x)<74+o.r&&o.y>p.y-60&&o.y<p.y+175);
export const tall=p=>p.w*CELLS[p.look][3]/CELLS[p.look][2];
const falls=peaks.filter(p=>p.solid===2);
// A lair next to a rock leaves less room for it: 1 as it is, 0 no rock at all, between them a small one.
export function room(p,dens){
 let k=1;
 for(const d of dens){const dx=Math.abs(d.x-p.x),dy=p.y-d.y;if(dx<128&&dy>-114&&dy<146)return 0;if(dx<p.w*.46+130&&dy>-150&&dy<tall(p)+70)k=Math.min(k,150/p.w);}
 return k;
}
export function createPeaks({doc,load,wake,late}){
 const rocks=load("peaks",()=>{half();wake();come();}),spans=load("bridges",()=>come()),shades=new Map();let small=null,mist=null,sheet=null,parts=0,near=null;
 const come=()=>{if(++parts===2)late?.();};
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
  // Who comes close sees the rocks from a larger picture; it is fetched only then.
  if(sharp*W>w*1.25){near??=load("peaks-near");if(near.naturalWidth){const [X,Y,A,B]=NEAR[p.look];c.drawImage(near,X,Y,A,B,p.x-W/2,p.y-H+W*FOOT,W,H);return;}}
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
 // A tuft of white foam.
 let white=null;
 function boil(){
  if(white)return white;white=make(64,32);const g=white.getContext("2d");let s=31;const r=()=>(s=s*48271%2147483647)/2147483647;
  for(let i=0;i<90;i++){const a=r()*6.283,q=Math.sqrt(r()),R=1.5+4*r();g.globalAlpha=.16+.3*r();g.fillStyle=r()>.3?"#f6fcfb":"#cfe6e4";g.beginPath();g.ellipse(32+Math.cos(a)*q*25,16+Math.sin(a)*q*10,R,R*.8,0,0,7);g.fill();}
  return white;
 }
 const puffs=[];
 function fall(c,p,stamp,plain,busy=false){
  const k=p.w/330,foot=p.y+9*k,W=13*k,t=threads();
  // Three steps: out of the cleft, over two ledges, down to the pool; each one is wider than the one above.
  for(const [x,top,end,a,b,o] of [[-1,-136,-86,.72,1,.4],[1,-92,-42,1.05,1.4,.7],[2,-48,9,1.45,2.05,0]]){
   const X=p.x+x*k,T=p.y+top*k,E=p.y+end*k,H=E-T;c.save();c.beginPath();c.moveTo(X-W*a,T+2*k);c.quadraticCurveTo(X-W*a*.3,T-3*k,X+W*a*.2,T);c.quadraticCurveTo(X+W*a*.7,T-1*k,X+W*a,T+4*k);c.quadraticCurveTo(X+W*b*.94,T+H*.5,X+W*b,E);c.quadraticCurveTo(X,E+5*k,X-W*b,E-1*k);c.quadraticCurveTo(X-W*b*.9,T+H*.4,X-W*a,T+2*k);c.clip();
   c.globalAlpha=.5;c.fillStyle="#2c5f66";c.fillRect(X-W*b*.8,T-4,W*b*1.6,H+10);
   for(const [v,z] of [[.06,1],[.1,1.3]]){const L=120*k*z,y=(stamp*v+o*L)*k%L;c.globalAlpha=1;for(let Y=T-L+y;Y<E+8;Y+=L)c.drawImage(t,X-W*b*1.12,Y,W*b*2.24,L);}
   c.restore();
   // White water boils on every ledge.
   c.globalAlpha=.9;const F=W*b;for(let i=0;i<4;i++){const q=Math.sin(stamp/(230+i*37)+i*2);c.drawImage(boil(),X+(i-1.5)*F*.52-F*.55,E-(5+q*1.5)*k,F*1.1,(9+q*2)*k);}
  }
  // Foam spreads over the pool and melts away.
  for(let i=0;i<3;i++){const f=(stamp/3100+i/3)%1,F=W*(2.2+2.6*f);c.globalAlpha=.55*Math.sin(Math.PI*Math.min(1,f+.18))*(1-f*.5);c.drawImage(boil(),p.x+(2+(i-1)*9*f)*k-F,foot+(6*f-3)*k,2*F,(11+13*f)*k);}
  // Spray and mist where the water meets the pool.
  if(!puffs.length)for(let i=0;i<12;i++)puffs.push([i*.618%1,(i*.37%1-.5)*2]);
  for(const [a,b] of busy?puffs.slice(0,6):puffs){const f=(stamp/2600+a)%1,R=(22+34*f)*k;c.globalAlpha=Math.sin(Math.PI*f);c.drawImage(haze(),p.x+b*(22+30*f)*k-R*1.3,foot-(4+44*f)*k-R*.8,R*2.6,R*1.6);}
  if(!plain){c.fillStyle="#eaf6f3";for(let i=0;i<22;i++){const f=(stamp/(620+i*23)+i*.31)%1,x=p.x+((i*.47%1)-.5)*(34+66*f)*k,y=foot-Math.sin(Math.PI*f)*(12+i%5*5)*k;c.globalAlpha=.75*(1-f);c.fillRect(x,y,1.5,1.9);}}
  c.globalAlpha=.4;c.strokeStyle="#eef8f4";c.lineWidth=1.8*k;for(let i=0;i<4;i++){const f=(stamp/2600+i/4)%1;c.globalAlpha=.42*(1-f);c.beginPath();c.ellipse(p.x+2*k,foot+(1+5*f)*k,W*(2+3*f),(6+16*f)*k,0,.1,3.04);c.stroke();}c.globalAlpha=1;
 }
 // The same bridge seen from below, for the water under it.
 function glass(c,b){if(!spans.naturalWidth)return;const kind=b.stone?"s":"w",[x,y,w,h,mx,my]=SPANS[kind+b.q+"r"],k=2*b.half/FULL[kind]*.86/.4;c.globalAlpha=.5;c.drawImage(spans,x,y,w,h,b.x-mx*k,b.y-my*k,w*k,h*k);c.globalAlpha=1;}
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
 return {draw,shadow,veil,fall,glass,bridges,ready:()=>!!small};
}
