import {BRIDGES,LAKES,RIVERS} from "./map-relief.mjs";
import {noise} from "./map-land.mjs";
// The rivers and lakes of the map. They are only a picture: squads walk as they always did.
// Where the water runs is worked out once by docs/clan-empire/relief.mjs and written down in map-relief.mjs.
const numbers=text=>text.split(" ").map(Number),BIN=512,OUT=60,STEP=16;
const twist=(x,y)=>{const v=Math.sin(x*12.9898+y*78.233)*43758.5453;return v-Math.floor(v);};
// A smooth line through the points of a river: x, y and half of its width every sixteen steps.
function smooth([,,text]){
 const n=numbers(text),q=[],o=[];for(let i=0;i<n.length;i+=3)q.push([n[i]*4,n[i+1]*4,n[i+2]]);
 for(let i=0;i<q.length-1;i++){
  const a=q[Math.max(0,i-1)],b=q[i],d=q[i+1],e=q[Math.min(q.length-1,i+2)],k=Math.max(1,Math.round(Math.hypot(d[0]-b[0],d[1]-b[1])/STEP)),at=(j,t)=>.5*(2*b[j]+(d[j]-a[j])*t+(2*a[j]-5*b[j]+4*d[j]-e[j])*t*t+(3*b[j]-a[j]-3*d[j]+e[j])*t*t*t);
  for(let s=0;s<k;s++)o.push([at(0,s/k),at(1,s/k),b[2]+(d[2]-b[2])*s/k]);
 }
 o.push(q.at(-1));return o;
}
const groups=(text,k)=>{const n=numbers(text);return Array.from({length:n.length/k},(_,i)=>n.slice(i*k,i*k+k));};
let all=null;
export function waters(){
 if(all)return all;
 const rivers=RIVERS.map(smooth),lakes=groups(LAKES,3).map(([x,y,r])=>({x:x*4,y:y*4,r})),bins=new Map();
 const keep=(o,x0,y0,x1,y1)=>{for(let j=Math.floor((y0-OUT)/BIN);j<=Math.floor((y1+OUT)/BIN);j++)for(let i=Math.floor((x0-OUT)/BIN);i<=Math.floor((x1+OUT)/BIN);i++){const k=j*1000+i;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o);}};
 for(const p of rivers)for(let i=1;i<p.length;i++){const [a,b]=[p[i-1],p[i]],w=Math.max(a[2],b[2]);keep([a,b,w],Math.min(a[0],b[0])-w,Math.min(a[1],b[1])-w,Math.max(a[0],b[0])+w,Math.max(a[1],b[1])+w);}
 for(const l of lakes)keep(l,l.x-l.r,l.y-l.r*.62,l.x+l.r,l.y+l.r*.62);
 // A bridge and the two paths that lead from it to the old paths of the land.
 const bridges=BRIDGES.map(numbers).map(([x,y,q,w,...e])=>{
  const b={x:x*4,y:y*4,q,w,stone:w>30,half:w+(w>30?36:32)},f=q*Math.PI/4;b.dx=Math.cos(f);b.dy=Math.sin(f);
  b.lane=[1,-1].flatMap((s,k)=>{const a=[b.x+b.dx*s*b.half*.8,b.y+b.dy*s*b.half*.8],[X,Y,cx,cy]=e.slice(k*4,k*4+4).map(v=>v*4);return Array.from({length:17},(_,i)=>{const t=i/16,u=1-t;return [u*u*a[0]+2*u*t*cx+t*t*X,u*u*a[1]+2*u*t*cy+t*t*Y];});});
  b.box=[Math.min(...b.lane.map(p=>p[0])),Math.min(...b.lane.map(p=>p[1])),Math.max(...b.lane.map(p=>p[0])),Math.max(...b.lane.map(p=>p[1]))];return b;});
 return all={rivers,lakes,bins,bridges};
}
function around(x0,y0,x1,y1){
 const {bins}=waters(),found=new Set();for(let j=Math.floor(y0/BIN);j<=Math.floor(y1/BIN);j++)for(let i=Math.floor(x0/BIN);i<=Math.floor(x1/BIN);i++)for(const o of bins.get(j*1000+i)??[])found.add(o);return found;
}
// How deep a point lies: above zero is water, below it the way to the shore. A square of n by n points, d apart,
// from (x0,y0); null where everything is dry. It is worked out in short steps, so the land may stop between them.
export function* sound(x0,y0,d,n){
 const near=around(x0,y0,x0+n*d,y0+n*d);if(!near.size)return null;
 const f=new Float32Array(n*n).fill(-OUT);let any=false,work=0;
 for(const o of near){
  if(work>4000){work=0;yield;}
  const lake=!Array.isArray(o),R=lake?o.r+OUT:o[2]+OUT,[X0,Y0,X1,Y1]=lake?[o.x-R,o.y-R*.7,o.x+R,o.y+R*.7]:[Math.min(o[0][0],o[1][0])-R,Math.min(o[0][1],o[1][1])-R,Math.max(o[0][0],o[1][0])+R,Math.max(o[0][1],o[1][1])+R];
  const i0=Math.max(0,Math.ceil((X0-x0)/d)),i1=Math.min(n-1,Math.floor((X1-x0)/d)),j0=Math.max(0,Math.ceil((Y0-y0)/d)),j1=Math.min(n-1,Math.floor((Y1-y0)/d));
  work+=Math.max(0,j1-j0+1)*Math.max(0,i1-i0+1);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
   const x=x0+i*d,y=y0+j*d;let v;
   if(lake)v=(o.r*(.7+.3*noise((x-o.x)/(o.r*.55)+o.x,(y-o.y)/(o.r*.4)+o.y))-Math.hypot(x-o.x,(y-o.y)/.62))*.75;
   else{const [a,b]=o,ux=b[0]-a[0],uy=b[1]-a[1],t=Math.min(1,Math.max(0,((x-a[0])*ux+(y-a[1])*uy)/(ux*ux+uy*uy||1)));v=a[2]+(b[2]-a[2])*t-Math.hypot(x-a[0]-ux*t,y-a[1]-uy*t);}
   if(v>f[j*n+i]){f[j*n+i]=v;any=true;}
  }
 }
 if(!any)return null;
 // The bank is never a ruled line.
 for(let j=0;j<n;j++){if(j%16===15)yield;for(let i=0;i<n;i++)if(f[j*n+i]>-OUT){const x=x0+i*d,y=y0+j*d;f[j*n+i]+=(noise(x/34+11,y/34)-.5)*15+(noise(x/9,y/9+40)-.5)*6;}}
 return f;
}
export function depths(...a){const run=sound(...a);for(;;){const s=run.next();if(s.done)return s.value;}}
export const depthAt=(x,y)=>depths(x,y,1,1)?.[0]??-OUT;
const away=(b,x,y)=>Math.min(...b.lane.map((a,i)=>{const e=b.lane[i+1];if(!e||i===16)return 1e9;const ux=e[0]-a[0],uy=e[1]-a[1],t=Math.min(1,Math.max(0,((x-a[0])*ux+(y-a[1])*uy)/(ux*ux+uy*uy||1)));return Math.hypot(x-a[0]-ux*t,y-a[1]-uy*t);}));
// The paths from the bridges on the same square of points: 1 in the middle, 0 beside them.
export function lanes(x0,y0,d,n){
 const M=24,S=n*d;let o=null;
 for(const b of waters().bridges){
  if(b.box[2]+M<x0||b.box[0]-M>x0+S||b.box[3]+M<y0||b.box[1]-M>y0+S)continue;
  o??=new Float32Array(n*n);
  for(let k=0;k<b.lane.length-1;k++){
   if(k===16)continue;const p=b.lane[k],e=b.lane[k+1],ux=e[0]-p[0],uy=e[1]-p[1],l=ux*ux+uy*uy||1,i0=Math.max(0,Math.ceil((Math.min(p[0],e[0])-M-x0)/d)),i1=Math.min(n-1,Math.floor((Math.max(p[0],e[0])+M-x0)/d)),j0=Math.max(0,Math.ceil((Math.min(p[1],e[1])-M-y0)/d)),j1=Math.min(n-1,Math.floor((Math.max(p[1],e[1])+M-y0)/d));
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=x0+i*d,y=y0+j*d,t=Math.min(1,Math.max(0,((x-p[0])*ux+(y-p[1])*uy)/l)),q=(x-p[0]-ux*t)**2+(y-p[1]-uy*t)**2;if(q>M*M)continue;const v=Math.min(1,(20-Math.sqrt(q)-(noise(x/13,y/13)-.5)*11)/11);if(v>o[j*n+i])o[j*n+i]=v;}
  }
 }
 return o;
}
// Does a tree or a stone of the land stand in the water, on a bridge or on the path to it?
const known=new WeakMap();
export function drowned(o){
 let v=known.get(o);if(v!==undefined)return v;
 v=depthAt(o.x,o.y)>-8-o.r*.35||o.k!=="rock"&&o.k!=="stones"&&depthAt(o.x,o.y-34)>5||waters().bridges.some(b=>o.x>b.box[0]-90&&o.x<b.box[2]+90&&o.y>b.box[1]-90&&o.y<b.box[3]+130&&(Math.hypot(o.x-b.x,o.y-b.y)<b.half+o.r+14||o.y>b.y-b.half&&o.y<b.y+b.half+90&&Math.abs(o.x-b.x)<b.half*Math.abs(b.dx)+o.r+34||away(b,o.x,o.y)<o.r*.6+16));
 known.set(o,v);return v;
}
const box=(o,m,a)=>o.x+m>a.x0&&o.x-m<a.x1&&o.y+m>a.y0&&o.y-m<a.y1;
export const bridgesIn=a=>waters().bridges.filter(b=>box(b,b.half+40,a));
// What moves on the water: threads of light that run with the river, foam at its banks, rings on the lakes.
// Everything is gathered into a few lines, so a phone draws it in a few strokes. Returns true when some water is seen.
export function drawFlow(c,a,stamp,z){
 const thin=z<.55?2:1,light=[[],[],[]],foam=[[],[]];let seen=false;
 waters().rivers.forEach((p,n)=>{
  for(let i=0;i<p.length-7;i+=3*thin){
   const [x,y,w]=p[i];if(x<a.x0-90||x>a.x1+90||y<a.y0-90||y>a.y1+90)continue;seen=true;
   const many=w>50?8:w>34?6:w>20?4:3;
   for(let j=0;j<many;j++){
    const h=twist(i+j*37.7,n+3.1),t=(stamp*(.00062+.0003*twist(j,i))*(w>34?.8:1)+h)%1,at=i+t*4,k=Math.floor(at),f=at-k,q=p[k],r=p[k+1],s=p[k+2],bank=j===0,side=(bank?(h<.5?-.86:.86):(twist(i,j+n*7)-.5)*1.35)*q[2];
    const dx=r[0]-q[0],dy=r[1]-q[1],l=Math.hypot(dx,dy)||1,ox=-dy/l*side,oy=dx/l*side,X=q[0]+dx*f+ox,Y=q[1]+dy*f+oy,ex=r[0]+(s[0]-r[0])*f+ox,ey=r[1]+(s[1]-r[1])*f+oy,glow=Math.sin(Math.PI*t);
    if(bank){if(h>.3&&h<.7)foam[glow>.6?1:0].push(X,Y,X+(ex-X)*.22,Y+(ey-Y)*.22);}
    else light[Math.min(2,Math.floor(glow*3))].push(X,Y,X+(ex-X)*(.35+.6*h),Y+(ey-Y)*(.35+.6*h));
   }
  }
 });
 const rings=[];
 for(const o of waters().lakes){
  if(!box(o,o.r,a))continue;seen=true;
  for(let k=0;k<o.r/7/thin;k++){const h=twist(k,o.x),u=twist(o.y,k)*6.283,q=Math.sqrt(h)*.62*o.r,x=o.x+Math.cos(u)*q,y=o.y+Math.sin(u)*q*.6,g=Math.sin(stamp/900+h*40);if(g>0){const l=(5+9*twist(k,3))*(.5+g*.5);light[Math.min(2,Math.floor(g*3))].push(x-l+3*Math.sin(stamp/1500+k),y,x+l+3*Math.sin(stamp/1500+k),y);}}
  for(let k=0;k<2;k++){const t=(stamp/5200+twist(o.x,k))%1,m=Math.floor(stamp/5200+twist(o.x,k)),u=twist(m,o.y+k)*6.283,q=.3*o.r;rings.push([o.x+Math.cos(u)*q,o.y+Math.sin(u)*q*.6,4+t*o.r*.24,1-t]);}
 }
 if(!seen)return false;
 c.save();c.lineCap="round";
 const line=(l,color,wide)=>{if(!l.length)return;c.strokeStyle=color;c.lineWidth=wide;c.beginPath();for(let i=0;i<l.length;i+=4){c.moveTo(l[i],l[i+1]);c.lineTo(l[i+2],l[i+3]);}c.stroke();};
 line(light[0],"#a9d8cf1a",2.6);line(light[1],"#b9e4da22",2.4);line(light[1],"#c4eae11f",1.1);line(light[2],"#c6ebe228",2.6);line(light[2],"#d6f2ea3c",1);line(foam[0],"#e6f3ee22",3.4);line(foam[1],"#eef8f438",3.6);
 c.lineWidth=1.3;for(const [x,y,r,v] of rings){c.strokeStyle="rgba(196,232,222,"+(.26*v).toFixed(3)+")";c.beginPath();c.ellipse(x,y,r,r*.5,0,0,7);c.stroke();}
 c.restore();return true;
}
// Rings around the feet of a wolf that wades through a river.
export function drawWade(c,q,stamp){
 if(depthAt(q.x,q.y)<3||waters().bridges.some(b=>Math.hypot(b.x-q.x,b.y-q.y)<b.half))return;
 const t=stamp/700+q.x*.01;c.lineWidth=1.6;for(let k=0;k<2;k++){const f=(t+k*.5)%1;c.strokeStyle="rgba(222,242,236,"+(.5*(1-f)).toFixed(3)+")";c.beginPath();c.ellipse(q.x,q.y-2,9+15*f,4+6*f,0,0,7);c.stroke();}
}
