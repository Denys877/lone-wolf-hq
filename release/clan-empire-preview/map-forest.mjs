import {castShadow} from "./map-land.mjs";
// The woods of the map. Twelve trees and bushes lie in one picture; the phone puts them together into
// groups once and then draws a group as one picture. Where a tree stands is decided in map-ground.mjs.
const CELLS={a1:[0,0,144,272],a2:[146,0,119,272],a3:[267,0,160,272],b1:[429,0,195,272],b2:[626,0,156,272],b3:[784,0,178,272],c1:[0,274,201,210],c2:[203,274,297,210],c3:[502,274,321,210],d1:[825,376,115,108],d2:[942,390,128,94],e1:[1072,274,148,210]};
// What grows in a group, from the back to the front: cell, place from the middle of its foot, height.
const GROUPS=Object.freeze({
 firs:[
  ["a2 -8 -26 118","a1 -46 -16 96","a3 38 -18 104","b2 14 -8 92","a1 -22 -3 112","a3 58 -2 62","d1 -58 0 22"],
  ["b1 30 -26 112","a2 -30 -22 126","a3 -56 -9 82","a2 6 -10 108","a1 48 -5 94","a3 -20 0 70","d2 22 2 20"],
  ["a1 0 -24 128","a2 42 -20 104","a2 -44 -18 112","a3 -16 -6 88","a1 30 -3 78","a2 60 -2 60","d1 4 2 22"],
  ["b3 -34 -24 116","a1 22 -24 116","a2 54 -12 88","a3 -6 -8 100","a1 -54 -4 80","a3 30 0 66","d2 -30 2 20"]],
 trees:[
  ["c3 -26 -22 102","b1 36 -20 108","c1 -46 -5 80","c2 24 -2 84","d1 -14 2 26"],
  ["b2 -6 -28 116","c2 -34 -14 86","c1 38 -8 96","d2 2 2 28","d1 -58 1 24"],
  ["c3 16 -22 108","a1 -46 -18 104","c1 -22 -4 88","c3 48 -2 70","d2 22 3 24"],
  ["c1 -34 -20 100","b3 14 -24 118","c2 40 -6 82","a3 -56 -3 74","d1 6 2 28"]],
 fir:[["a1 0 0 116"],["a2 0 0 128"],["a3 6 -5 108","a2 -22 0 62"],["b2 0 -2 112","d1 24 1 20"],["b3 0 0 118"],["e1 0 0 78","d2 -20 1 18"]],
 bush:[["d1 -14 -4 34","d2 14 0 30"],["d2 -18 -5 32","d1 10 -2 38","d1 32 1 22"]]
});
// Each group in another light of the evening, so no two of them look alike.
const TINTS=["#0c2a2c","#3a3208","#10240e","#2e2410","#0a1c26","#2a340c"],FOOT=8,FINE=2.2;
const twist=(x,y)=>{const v=Math.sin(x*12.9898+y*78.233)*43758.5453;return v-Math.floor(v);};
// The look of one tree of the land: the same on every phone and at every visit.
export function lookOf(o){const list=GROUPS[o.k];if(!list)return null;const a=twist(o.x,o.y);return {n:Math.floor(a*list.length),s:.92+.28*twist(o.y,o.x)};}
export const isWood=k=>k in GROUPS;
// How far a crown leans in the wind: two slow waves run over the whole wood.
export const lean=(x,y,stamp)=>.011*Math.sin(stamp/1300+x*.006+y*.004)+.006*Math.sin(stamp/610+x*.017);
export function createForest({doc,pic}){
 const made=new Map();
 const sheet=(w,h)=>{const o=doc.createElement("canvas");o.width=o.naturalWidth=Math.ceil(w);o.height=o.naturalHeight=Math.ceil(h);return o;};
 function group(k,n){
  const key=k+n;if(made.has(key))return made.get(key);
  if(!pic.naturalWidth)return null;
  // The picture is as large as its trees: empty edges cost a phone as much as leaves do.
  const trees=GROUPS[k][n].map(line=>{const [cell,x,y,h]=line.split(" "),[a,b,w,t]=CELLS[cell],q=h*w/t;return [a,b,w,t,x-q/2,+y+3-h,q,+h];});
  const half=Math.max(...trees.map(t=>Math.max(-t[4],t[4]+t[6]))),wide=2*half+2,tall=Math.max(...trees.map(t=>-t[5]))+FOOT;
  const o=sheet(wide*FINE,tall*FINE),g=o.getContext("2d");g.scale(FINE,FINE);g.translate(wide/2,tall-FOOT);g.imageSmoothingQuality="high";
  for(const t of trees)g.drawImage(pic,...t);
  g.globalCompositeOperation="source-atop";g.globalAlpha=.1;g.fillStyle=TINTS[(n+k.length)%TINTS.length];g.fillRect(-wide,-tall,2*wide,2*tall);
  // From afar a smaller picture is enough: it is quicker and does not sparkle.
  const small=sheet(o.width/2,o.height/2),f=small.getContext("2d");f.imageSmoothingQuality="high";f.drawImage(o,0,0,small.width,small.height);
  const v={o,small,wide,tall,shade:trim(castShadow(doc,o,wide))};made.set(key,v);return v;
 }
 // A shadow lies to the right of its trees: the empty left and lower parts are not worth drawing.
 function trim(s){const L=.22,B=.72,o=sheet(s.o.width*(1-L),s.o.height*B);o.getContext("2d").drawImage(s.o,-s.o.width*L,0);return {o,x:s.w*(L-.5),y:-s.h*.62,w:s.w*(1-L),h:s.h*B};}
 // force 0 to 1: how much of the wind is felt.
 function draw(c,o,sharp,stamp=0,force=0){
  const l=lookOf(o),v=group(o.k,l.n);if(!v)return;
  const w=v.wide*l.s,h=v.tall*l.s,from=sharp<1.2?v.small:v.o,y=-h+FOOT*l.s,x=w/2;
  if(!force){c.drawImage(from,o.x-x,o.y+y,w,h);return;}
  c.save();c.transform(1,0,-lean(o.x,o.y,stamp)*force,1,o.x,o.y);c.drawImage(from,-x,y,w,h);c.restore();
 }
 function shadow(c,o){const l=lookOf(o),s=group(o.k,l.n)?.shade;if(s)c.drawImage(s.o,o.x+s.x*l.s,o.y+s.y*l.s,s.w*l.s,s.h*l.s);}
 return {draw,shadow,made:()=>made.size};
}
// Now and then a few ravens cross the sky: {x,y,s,f} in shares of the screen, f is the beat of the wings.
const EVERY=34000,FLY=15000;
export function birdsAt(stamp){
 const n=Math.floor(stamp/EVERY),t=stamp%EVERY/FLY;if(t>1||!n)return [];
 const r=k=>twist(n,k),way=r(1)<.5?1:-1,y0=.12+.5*r(2),up=(r(3)-.5)*.4,count=3+Math.floor(r(4)*4);
 return Array.from({length:count},(_,i)=>{const row=Math.ceil(i/2),side=i%2?1:-1,k=t*1.5-.25-row*.045-.012*r(10+i),beat=stamp/95+i*1.7;
  // They beat their wings for a while and then glide.
  return {x:way>0?k:1-k,y:y0+up*k+side*row*.022+.006*Math.sin(stamp/900+i),way,s:.85+.3*r(20+i),f:Math.sin(stamp/1700+i*.9)>.25?.25:Math.sin(beat)};});
}
export function drawBirds(c,list,w,h){
 for(const b of list){
  const x=b.x*w,y=b.y*h,s=5.6*b.s,up=b.f*s*.75;
  for(const [dx,dy,color] of [[26,40,"#04080c40"],[0,0,"#10131af0"]]){
   c.save();c.translate(x+dx,y+dy);c.scale(b.way,1);c.fillStyle=color;c.beginPath();
   // Body, beak and the fan of the tail, then two wings with a bent wrist.
   c.moveTo(s*.95,-.1*s);c.quadraticCurveTo(s*.55,-s*.3,0,-s*.17);c.lineTo(-s*.75,-s*.2);c.lineTo(-s*.82,s*.14);c.lineTo(-s*.1,s*.17);c.quadraticCurveTo(s*.5,s*.2,s*.95,-.1*s);
   for(const e of [-1,1]){const far=e<0?1:.82;c.moveTo(s*.38,0);c.quadraticCurveTo(s*.5,e*s*.6-up*.7,s*.12,e*s*.95*far-up);c.quadraticCurveTo(-s*.2,e*s*1.35*far-up*.9,-s*.62,e*s*1.6*far-up*.35);c.quadraticCurveTo(-s*.28,e*s*.8-up*.4,-s*.3,0);}
   c.fill();c.restore();
  }
 }
}
