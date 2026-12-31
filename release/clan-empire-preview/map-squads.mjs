import {along} from "./map-ground.mjs";
import {crestColor,paintCrest} from "./clan-view.mjs";
import {createPieces} from "./map-land.mjs";
// How a squad on a trip looks on the map. Where it is and what it does comes from the server;
// here are only its wolves, their steps, their banner and the mark that stands for them from afar.
// march.webp (docs/clan-empire/march.py): leader, standard-bearer and warrior, each from the front and
// from behind, in eight steps; below them the grey cloth of the banner in the wind and a full sack.
const CW=185,FOOT=88,N=8,ROWS=[[0,232,212],[232,232,212],[964,302,282],[1266,302,282],[464,250,230],[714,250,230]],CLOTH=[1568,115,92],SACK=[920,1568,42,75];
const UNIT=.61,BARE="#6f2320",TURN=Math.PI*2;
// How many wolves stand for a squad of this size. The label always tells the exact number.
export const showing=n=>n<=3?Math.max(1,n):n<=10?3:n<=25?4:n<=50?5:n<=100?7:9;
// The leader walks in front, behind him the standard-bearer and the ranks of two: [behind, aside].
const GAP=50,SIDE=27,ranks=Array.from({length:9},(_,i)=>i?[Math.ceil(i/2)*GAP,i%2?SIDE:-SIDE]:[0,0]);
// In front of the place they stand side by side and look around.
const STAND=[[4,104],[-84,82],[80,84],[-46,122],[58,126],[-124,112],[122,114],[-96,146],[100,150]],EASE=110;
// The group bends along its road. On the way home each waits until the leader has passed.
// Everything follows from k, the share of the road behind them.
export function packOf(r,k,back,n){
 const long=r.length||1,e=24/long,near=Math.max(0,1-(1-k)*long/EASE),there=k>=1,end=r.p.at(-1),list=[];
 for(let i=0;i<Math.min(9,Math.max(1,n));i++){
  const d=ranks[i][0]/long,s=back?Math.min(k+d,1-d):k-d,at=Math.max(0,Math.min(1,s)),a=along(r,Math.max(0,at-e)),b=along(r,Math.min(1,at+e)),dx=back?a.x-b.x:b.x-a.x,dy=back?a.y-b.y:b.y-a.y,l=Math.hypot(dx,dy)||1,side=ranks[i][1];
  const o=along(r,at),x=o.x-dy/l*side,y=o.y+dx/l*side*.6;
  list.push({i,x:x+(end[0]+STAND[i][0]-x)*near,y:y+(end[1]+STAND[i][1]-y)*near,dx:there?(STAND[i][0]>0?-1:1):dx/l,dy:there?.5:dy/l,still:there||!near&&(back?k+d>1-d&&i>0:s<0)});
 }
 return list;
}
// Work on a mine or in the woods: the first two keep watch, the others carry sacks from the place to the pile.
export function workOf(end,n,stamp,calm){
 return Array.from({length:Math.min(9,Math.max(1,n))},(_,i)=>{
  const [sx,sy]=STAND[i],x=end[0],y=end[1];
  if(calm||i<2&&n>1)return {i,x:x+sx,y:y+sy,dx:sx>0?-1:1,dy:.5,still:true};
  const f=(stamp/8000+i*.37)%1,out=f>=.5,u=out?(f-.5)*2:f*2,go=out?u:1-u,s=sx>0?1:-1,way=out?s:-s;
  return {i,x:x+s*30+(sx-s*30)*go,y:y+62+(sy-62)*go,dx:way,dy:out?.5:-.5,still:false,sack:out};
 });
}
export const STANDS=STAND;
export function createSquads({doc,load}){
 let pic=null;load("march",i=>{pic=i;});
 const cut=createPieces(doc,72),cells=ROWS.map(([y,h])=>Array.from({length:N},(_,f)=>[f*CW,y,CW,h])),shades=new Map(),dyed=new Map();
 const canvas=(w,h)=>{const o=doc.createElement("canvas");o.width=w;o.height=h;return o;};
 // The outline of a wolf, small and soft: its shadow. Every step has its own.
 function shade(row,f){
  const key=row*N+f;let o=shades.get(key);if(o)return o;
  const q=cells[row][f],w=Math.ceil(q[2]/5),h=Math.ceil(q[3]/5),s=canvas(w,h),g=s.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(pic,q[0],q[1],q[2],q[3],0,0,w,h);g.globalCompositeOperation="source-in";g.fillStyle="#050b12";g.fillRect(0,0,w,h);
  o=canvas(w+4,h+4);const b=o.getContext("2d");b.globalAlpha=.3;for(const [x,y] of [[2,2],[1,2],[3,2],[2,1],[2,3]])b.drawImage(s,x,y);
  shades.set(key,o);return o;
 }
 // The cloth of a clan. A wolf that walks to the left is mirrored, so its crest is painted the other way round.
 function cloth(crest,flip){
  const key=(crest??0)+(flip?"<":">");let o=dyed.get(key);if(o)return o;
  const [y,w,h]=CLOTH;o=canvas(w*N,h);const g=o.getContext("2d");g.fillStyle=crest?crestColor(crest):BARE;g.fillRect(0,0,o.width,h);
  if(crest)for(let f=0;f<N;f++){g.save();g.translate(f*w+w*.6,0);if(flip)g.scale(-1,1);paintCrest(g,crest,0,h*.2,h*.56);g.restore();}
  g.globalCompositeOperation="multiply";g.drawImage(pic,0,y,o.width,h,0,0,o.width,h);g.globalCompositeOperation="destination-in";g.drawImage(pic,0,y,o.width,h,0,0,o.width,h);
  if(dyed.size>40)dyed.clear();dyed.set(key,o);return o;
 }
 // q: i – who it is, x, y, dx, dy – where and which way, still, sack. few – a weak phone: a plain spot instead of a shadow.
 function draw(c,q,stamp,{still=false,crest,few=false,calm=false,sink=0}={}){
  if(!pic)return;
  const row=(q.i>1?4:q.i*2)+(q.dy<-.1?1:0),up=row%2,rest=still||q.still,f=rest?0:Math.floor(stamp/105+Math.ceil(q.i/2)*2)%N,[,h,foot]=ROWS[row],flip=q.dx<0,bob=rest?0:-3*Math.abs(Math.sin(TURN*f/N));
  c.save();c.translate(q.x,q.y);
  // In the water the legs are under its surface.
  if(sink){c.beginPath();c.rect(-130,-260,260,260);c.clip();c.translate(0,sink);}
  else if(few){c.fillStyle="#0006";c.beginPath();c.ellipse(0,-1,20,7,0,0,7);c.fill();}
  else{const s=shade(row,f);c.save();c.transform(1,0,-.72,.46,0,0);if(flip)c.scale(-1,1);c.scale(UNIT*5,UNIT*5);c.globalAlpha*=.62;c.drawImage(s,-FOOT/5-2,-foot/5-2);c.restore();}
  if(flip)c.scale(-1,1);c.scale(UNIT,UNIT*(rest&&!calm?1+.008*Math.sin(stamp/620+q.i):1));
  if(row===2||row===3){
   const o=cloth(crest,flip),[,w,H]=CLOTH,t=calm?0:Math.floor(stamp/95+q.x*.02)%N;c.save();
   if(up)c.transform(1,0,.145,1,-FOOT+9,-foot+45+bob);else c.translate(-FOOT+20,-foot+50+bob);
   c.drawImage(o,t*w,0,w,H,0,0,w,H);c.restore();
  }
  if(q.sack&&!up&&q.i>1)c.drawImage(pic,...SACK,-46,-172+bob,46,82);
  c.drawImage(cut(pic,cells[row][f]),-FOOT,-foot);
  if(q.sack&&up&&q.i>1)c.drawImage(pic,...SACK,-34,-168+bob,50,89);
  c.restore();
 }
 return {draw,ready:()=>!!pic};
}
// A little dust behind the heels.
let puff=null;
export function drawDust(c,doc,q,stamp){
 if(!puff){puff=doc.createElement("canvas");puff.width=puff.height=32;const g=puff.getContext("2d"),r=g.createRadialGradient(16,16,1,16,16,16);r.addColorStop(0,"#cbb995");r.addColorStop(1,"#cbb99500");g.fillStyle=r;g.fillRect(0,0,32,32);}
 for(let n=0;n<3;n++){const f=(stamp/950+n/3+q.i*.21)%1,s=9+22*f;c.globalAlpha=.34*(1-f)*Math.min(1,f*6);c.drawImage(puff,q.x-q.dx*(6+22*f)-s/2+(n-1)*5,q.y-q.dy*(4+12*f)-2-9*f-s*.4,s,s*.8);}
 c.globalAlpha=1;
}
// From afar: one clear mark of the same size at every zoom, its point shows the way.
export function drawMark(c,q,z,color,busy){
 c.save();c.translate(q.x,q.y);c.scale(1/z,1/z);c.fillStyle="#14110ce6";c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.arc(0,0,9,0,7);c.fill();c.stroke();
 c.fillStyle=color;c.beginPath();if(busy)c.arc(0,0,4,0,7);else{c.rotate(Math.atan2(q.dy,q.dx));c.moveTo(17,0);c.lineTo(-4,-7);c.lineTo(-1,0);c.lineTo(-4,7);}c.fill();c.restore();
}
// A tree in front of a wolf is seen through, so the squad is never lost in the woods.
export const veils=(n,wide,q)=>n.y>q.y-4&&n.y-wide*1.05<q.y-20&&Math.abs(n.x-q.x)<wide*.42+24;
