import {along} from "./map-ground.mjs";
// How a squad on a trip looks on the map. Where it is and what it does comes from the server;
// here are only its wolves, their steps and the mark that stands for them from afar.
// pack.webp: the leader and a spearman, each from the front and from behind, in six steps.
const PW=110,PH=147,FX=50,FY=134,TALL=.7,GAP=38;
// In front of the place they stand side by side and look around.
const STAND=[[16,72],[-56,56],[58,58]],EASE=90;
// Up to three wolves walk one behind another, so the group bends along its road. On the way home
// each waits until the leader has passed. Everything follows from k, the share of the road behind them.
export function packOf(r,k,back,n){
 const long=r.length||1,d=GAP/long,e=24/long,near=Math.max(0,1-(1-k)*long/EASE),there=k>=1,end=r.p.at(-1),list=[];
 for(let i=0;i<Math.min(3,Math.max(1,n));i++){
  const s=back?Math.min(k+i*d,1-i*d):k-i*d,at=Math.max(0,Math.min(1,s)),a=along(r,Math.max(0,at-e)),b=along(r,Math.min(1,at+e)),dx=back?a.x-b.x:b.x-a.x,dy=back?a.y-b.y:b.y-a.y,l=Math.hypot(dx,dy)||1,side=[0,9,-9][i];
  const o=along(r,at),x=o.x-dy/l*side,y=o.y+dx/l*side*.6;
  list.push({i,x:x+(end[0]+STAND[i][0]-x)*near,y:y+(end[1]+STAND[i][1]-y)*near,dx:there?(i>1?-1:1):dx/l,dy:there?.5:dy/l,still:there||!near&&(back?k+i*d>1-i*d&&i>0:s<0)});
 }
 return list;
}
export function drawWolf(c,img,q,stamp,still){
 if(!img?.naturalWidth)return;
 const row=(q.i?2:0)+(q.dy<-.1?1:0),step=still||q.still?0:Math.floor(stamp/125+q.i*2.3)%6;
 c.save();c.translate(q.x,q.y);c.fillStyle="#0006";c.beginPath();c.ellipse(0,-1,17,6,0,0,7);c.fill();if(q.dx<0)c.scale(-1,1);
 c.drawImage(img,step*PW,row*PH,PW,PH,-FX*TALL,-FY*TALL,PW*TALL,PH*TALL);c.restore();
}
// From afar: one clear mark of the same size at every zoom, its point shows the way.
export function drawMark(c,q,z,color,busy){
 c.save();c.translate(q.x,q.y);c.scale(1/z,1/z);c.fillStyle="#14110ce6";c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.arc(0,0,9,0,7);c.fill();c.stroke();
 c.fillStyle=color;c.beginPath();if(busy)c.arc(0,0,4,0,7);else{c.rotate(Math.atan2(q.dy,q.dx));c.moveTo(17,0);c.lineTo(-4,-7);c.lineTo(-1,0);c.lineTo(-4,7);}c.fill();c.restore();
}
// A tree in front of a wolf is seen through, so the squad is never lost in the woods.
export const veils=(n,wide,q)=>n.y>q.y-4&&n.y-wide*1.05<q.y-14&&Math.abs(n.x-q.x)<wide*.42+14;
