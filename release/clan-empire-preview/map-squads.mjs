import {along} from "./map-ground.mjs";
import {crestColor,paintCrest} from "./clan-view.mjs";
import {createPieces} from "./map-land.mjs";
// How a squad on a trip looks on the map. Where it is and what it does comes from the server;
// here are only its wolves, their steps, their banner and the mark that stands for them from afar.
// march.webp (docs/clan-empire/march.py): leader, standard-bearer and warrior, each from the front and
// from behind, in eight steps; below them the grey cloth of the banner in the wind and a full sack.
const CW=185,FOOT=88,N=8,ROWS=[[0,232,212],[232,232,212],[964,302,282],[1266,302,282],[464,250,230],[714,250,230]],CLOTH=[1568,115,92],SACK=[920,1568,42,75];
const UNIT=.61,BARE="#6f2320";
// How many wolves stand for a squad of this size. The label always tells the exact number.
export const showing=n=>n<=3?Math.max(1,n):n<=10?3:n<=25?4:n<=50?5:n<=100?7:9;
// A figure on the map is about so wide and so tall; two of them never come closer than that.
const FIT=[70,105],DEEP=318;
// The wedge, [behind, aside]: the leader in front, a pair, the standard-bearer in the middle, a pair, one more, a narrow pair.
const HEAD=[0,0],SLOTS=[HEAD,[110,0],[55,-70],[55,70],[165,-70],[165,70],[220,0],[318,-52],[318,52]];
const wedge=n=>n===2?[HEAD,[108,0]]:n===3?[HEAD,[70,-42],[70,42]]:n===5?[...SLOTS.slice(0,4),SLOTS[6]]:n===7?SLOTS.slice(0,7):n===6?SLOTS.slice(0,6):SLOTS.slice(0,n);
const TAU=Math.PI*2,TURNS=64,wedges=new Map();
// The same wedge for a walk in this direction, pushed apart until no figure covers another one on the screen.
function formed(n,turn){
 const key=n*TURNS+turn;let o=wedges.get(key);if(o)return o;
 const a=turn/TURNS*TAU,u=Math.cos(a),v=Math.sin(a),s=wedge(n).map(([b,d])=>{const B=b*(1+.27*u*u),D=d*(1-.22*u*u);return [-u*B-v*D,-v*B+u*D];});
 for(let t=0;t<400;t++)for(let i=1;i<n;i++)for(let j=0;j<i;j++){
  const dx=s[i][0]-s[j][0],dy=s[i][1]-s[j][1],m=((dx/FIT[0])**4+(dy/FIT[1])**4)**.25;if(m>=1)continue;
  const g=(1/Math.max(.2,m)-1)*.5,L=Math.hypot(dx,dy)||1,px=(dx||-u)/L*L*g,py=(dy||-v)/L*L*g,share=j?.5:1;
  s[i][0]+=px*share;s[i][1]+=py*share;if(j){s[j][0]-=px*share;s[j][1]-=py*share;}
 }
 o=s.map(([x,y])=>[-(x*u+y*v),y*u-x*v]);wedges.set(key,o);return o;
}
// In front of a place where they work, side by side.
const STAND=[[0,112],[-76,100],[76,100],[-38,196],[38,196],[-152,104],[152,104],[-114,196],[114,196]],BEND=150,EASE=360;
const soft=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
// The wedge moves as one body round its leader, who keeps to the road. It turns gently through a bend, and in
// front of a place it wheels to face it. Everything follows from k, the share of the road behind them.
export function packOf(r,k,back,n){
 const count=Math.min(9,Math.max(1,n)),long=r.length||1,e=BEND/long,near=soft(1-(1-k)*long/Math.min(EASE,long*.6)),way=back?-1:1,lead=along(r,k);
 const heading=at=>{const a=along(r,Math.max(0,at-e)),b=along(r,Math.min(1,at+e));return Math.atan2((b.y-a.y)*way,(b.x-a.x)*way);},least=v=>((v+Math.PI)%TAU+TAU)%TAU-Math.PI;
 // Which way round it wheels is settled where the wheel begins.
 const road=heading(k),from=near?heading(Math.max(0,1-Math.min(EASE,long*.6)/long)):0,turn=near?from+least(road-from)*(1-near)+least(-Math.PI/2-from)*near:road,u=Math.cos(turn),v=Math.sin(turn);
 const f=((turn/TAU)%1+1)%1*TURNS,t=Math.floor(f),g=f-t,p=formed(count,t%TURNS),q=formed(count,(t+1)%TURNS),still=k>=1;
 return p.map(([b0,a0],i)=>{const [b1,a1]=q[i],back1=b0+(b1-b0)*g,aside=a0+(a1-a0)*g;return {i,x:lead.x-u*back1-v*aside,y:lead.y+STAND[0][1]*near-v*back1+u*aside,dx:u,dy:v,still};});
}
// Work on a mine or in the woods: the first two keep watch, the others carry sacks from the place to the pile.
export function workOf(end,n,stamp,calm){
 return Array.from({length:Math.min(9,Math.max(1,n))},(_,i)=>{
  const [sx,sy]=STAND[i],x=end[0],y=end[1];
  if(calm||i<2&&n>1)return {i,x:x+sx,y:y+sy,dx:sx>0?-1:1,dy:.5,still:true};
  const f=(stamp/8000+i*.37)%1,out=f>=.5,u=out?(f-.5)*2:f*2,go=out?u:1-u,s=sx>0?1:-1,way=out?s:-s;
  return {i,x:x+sx*.5+sx*.5*go,y:y+62+(sy-62)*go,dx:way,dy:out?.5:-.5,still:false,sack:out};
 });
}
export const STANDS=STAND;
// Light mode simplifies shadows and flags, but moving feet still cycle through the atlas.
export const marchPose=(calm,plain,crest)=>({still:!!calm,crest,few:plain>0,calm:calm||plain>1});
export function createSquads({doc,load}){
 let pic=null;load("march",i=>{pic=i;});
 const cut=createPieces(doc,72),cells=ROWS.map(([y,h])=>Array.from({length:N},(_,f)=>[f*CW,y,CW,h])),shades=new Map(),dyed=new Map(),turns=new Map();
 // A wolf that changes its side turns on its heel instead of jumping over.
 const TURN_MS=280;
 function side(q,stamp){
  const flip=q.dx<0;if(!q.id)return flip?-1:1;
  let o=turns.get(q.id);if(!o){if(turns.size>900)turns.clear();turns.set(q.id,o={flip,at:-1e9});}
  if(o.flip!==flip&&(Math.abs(q.dx)>.08||q.still)){o.flip=flip;o.at=stamp;}
  const f=(stamp-o.at)/TURN_MS,s=o.flip?-1:1;return f>=1||f<0?s:s*(f<.5?-1:1)*Math.max(.3,Math.abs(1-2*f));
 }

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
  const row=(q.i>1?4:q.i*2)+(q.dy<-.1?1:0),up=row%2,rest=still||q.still,f=rest?0:Math.floor(stamp/105+q.i*2.62)%N,[,h,foot]=ROWS[row],turn=rest&&!q.id?(q.dx<0?-1:1):side(q,stamp),flip=turn<0,bob=rest?0:-3*Math.abs(Math.sin(TAU*f/N));
  c.save();c.translate(q.x,q.y);
  // In the water the legs are under its surface.
  if(sink){c.beginPath();c.rect(-130,-260,260,260);c.clip();c.translate(0,sink);}
  else if(few){c.fillStyle="#0006";c.beginPath();c.ellipse(0,-1,20,7,0,0,7);c.fill();}
  else{const s=shade(row,f);c.save();c.transform(1,0,-.72,.46,0,0);c.scale(turn,1);c.scale(UNIT*5,UNIT*5);c.globalAlpha*=.62;c.drawImage(s,-FOOT/5-2,-foot/5-2);c.restore();}
  c.scale(turn,1);c.scale(UNIT,UNIT*(rest&&!calm?1+.008*Math.sin(stamp/620+q.i):1));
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
// A tree in front of a wolf is seen through, so the squad is never lost in the woods: 0 not at all, 1 fully.
export function veil(n,wide,q){const e=v=>Math.max(0,Math.min(1,v/34));return Math.min(e(n.y-q.y+4),e(q.y+14-n.y+wide*1.05),e(wide*.42+58-Math.abs(n.x-q.x)));}
export const veils=(n,wide,q)=>veil(n,wide,q)>0;
