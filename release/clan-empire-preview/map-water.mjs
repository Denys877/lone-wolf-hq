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
 const rivers=RIVERS.map(smooth),pools=groups(LAKES,3).map(([x,y,r])=>({x:x*4,y:y*4,r:Math.abs(r),isle:r<0})),lakes=pools.filter(l=>!l.isle),isles=pools.filter(l=>l.isle),bins=new Map();
 const keep=(o,x0,y0,x1,y1)=>{for(let j=Math.floor((y0-OUT)/BIN);j<=Math.floor((y1+OUT)/BIN);j++)for(let i=Math.floor((x0-OUT)/BIN);i<=Math.floor((x1+OUT)/BIN);i++){const k=j*1000+i;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o);}};
 for(const p of rivers)for(let i=1;i<p.length;i++){const [a,b]=[p[i-1],p[i]],w=Math.max(a[2],b[2]);keep([a,b,w],Math.min(a[0],b[0])-w,Math.min(a[1],b[1])-w,Math.max(a[0],b[0])+w,Math.max(a[1],b[1])+w);}
 for(const l of pools)keep(l,l.x-l.r,l.y-l.r*.62,l.x+l.r,l.y+l.r*.62);
 // A bridge and the two paths that lead from it to the old paths of the land.
 const bridges=BRIDGES.map(numbers).map(([x,y,q,w,...e])=>{
  const b={x:x*4,y:y*4,q,w,stone:w>30,half:w+(w>30?36:32)},f=q*Math.PI/4;b.dx=Math.cos(f);b.dy=Math.sin(f);
  b.lane=[1,-1].flatMap((s,k)=>{const a=[b.x+b.dx*s*b.half*.8,b.y+b.dy*s*b.half*.8],[X,Y,cx,cy]=e.slice(k*4,k*4+4).map(v=>v*4);return Array.from({length:17},(_,i)=>{const t=i/16,u=1-t;return [u*u*a[0]+2*u*t*cx+t*t*X,u*u*a[1]+2*u*t*cy+t*t*Y];});});
  b.box=[Math.min(...b.lane.map(p=>p[0])),Math.min(...b.lane.map(p=>p[1])),Math.max(...b.lane.map(p=>p[0])),Math.max(...b.lane.map(p=>p[1]))];return b;});
 return all={rivers,lakes,isles,bins,bridges};
}
function around(x0,y0,x1,y1){
 const {bins}=waters(),found=new Set();for(let j=Math.floor(y0/BIN);j<=Math.floor(y1/BIN);j++)for(let i=Math.floor(x0/BIN);i<=Math.floor(x1/BIN);i++)for(const o of bins.get(j*1000+i)??[])found.add(o);return found;
}
// How deep a point lies: above zero is water, below it the way to the shore. A square of n by n points, d apart,
// from (x0,y0); null where everything is dry. It is worked out in short steps, so the land may stop between them.
export function* sound(x0,y0,d,n){
 const found=around(x0,y0,x0+n*d,y0+n*d);if(!found.size)return null;
 const kind=o=>Array.isArray(o)?0:o.isle?2:1,near=[...found].sort((a,b)=>kind(a)-kind(b)||(kind(a)?a.x-b.x||a.y-b.y:0));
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
   const q=j*n+i;if(lake&&o.isle){if(v>-30)f[q]=Math.min(f[q],-v);continue;}
   if(lake&&v>-OUT&&f[q]>-OUT){const e=30-Math.abs(v-f[q]);if(e>0)v=Math.max(v,f[q])+e*e/120;}
   if(v>f[q]){f[q]=v;any=true;}
  }
 }
 if(!any)return null;
 // The bank is never a ruled line; its finest teeth are cut by face().
 for(let j=0;j<n;j++){if(j%16===15)yield;for(let i=0;i<n;i++)if(f[j*n+i]>-OUT){const x=x0+i*d,y=y0+j*d;f[j*n+i]+=(noise(x/34+11,y/34)-.5)*15;}}
 return f;
}
export function depths(...a){const run=sound(...a);for(;;){const s=run.next();if(s.done)return s.value;}}
export const depthAt=(x,y)=>depths(x,y,1,1)?.[0]??-OUT;
const away=(b,x,y)=>Math.min(...b.lane.map((a,i)=>{const e=b.lane[i+1];if(!e||i===16)return 1e9;const ux=e[0]-a[0],uy=e[1]-a[1],t=Math.min(1,Math.max(0,((x-a[0])*ux+(y-a[1])*uy)/(ux*ux+uy*uy||1)));return Math.hypot(x-a[0]-ux*t,y-a[1]-uy*t);}));
// Is a bridge, or a path that leads to it, closer than r?
export const beside=(x,y,r)=>waters().bridges.some(b=>x>b.box[0]-r-60&&x<b.box[2]+r+60&&y>b.box[1]-r-60&&y<b.box[3]+r+60&&(Math.hypot(x-b.x,y-b.y)<b.half+r||away(b,x,y)<r+18));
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
const step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const ridge=v=>1-Math.abs(2*v-1);
// How sandy a bank is: 1 a beach, 0 stones and roots.
export const sandy=(x,y)=>step(.52,.6,noise(x/190+300,y/190));
// The water itself, worked out for every single pixel, so its edge is as sharp as the grass beside it. For a strip of
// rows of a land piece it fills three pictures: the water with its banks, where the far shore shows, and light on waves.
export function* face(f,n,{x0,y0,W,size,top,rows},water,glass,light){
 const cell=size/(n-2),u=W/size,d=W/(n-2),A=water.data,B=glass.data,C=light.data,fine=u<1.6,far=u>3;A.fill(0);B.fill(0);C.fill(0);let seen=false,work=0;
 for(let j=Math.floor((top+.5)/cell+.5);j<=Math.floor((top+rows-.5)/cell+.5);j++)for(let i=0;i<n-1;i++){
  const q=j*n+i;if(j>=n-1)continue;const a=f[q],b=f[q+1],e=f[q+n],g=f[q+n+1],most=Math.max(a,b,e,g);if(most<-31)continue;
  if(++work%240===0)yield;seen=true;
  const slope=Math.max(-1,Math.min(1,(e+g-a-b)/(2*d))),ya=Math.max(top,Math.ceil((j-.5)*cell-.5)),yb=Math.min(top+rows,Math.ceil((j+.5)*cell-.5)),xa=Math.max(0,Math.ceil((i-.5)*cell-.5)),xb=Math.min(size,Math.ceil((i+.5)*cell-.5));
  const beach=sandy(x0+(i-.5)*d,y0+(j-.5)*d),beach2=sandy(x0+(i+.5)*d,y0+(j-.5)*d);
  for(let py=ya;py<yb;py++){const v=(py+.5)/cell+.5-j,l=a+(e-a)*v,r=b+(g-b)*v,y=y0+(py+.5)*u;for(let px=xa;px<xb;px++){
   const t=(px+.5)/cell+.5-i,x=x0+(px+.5)*u,w=((py-top)*size+px)*4;let z=l+(r-l)*t;if(z<-31)continue;
   z+=(noise(x/9,y/9+40)-.5)*6;if(fine)z+=(noise(x/3.4+70,y/3.4)-.5)*2.6;
   const sand=beach+(beach2-beach)*t,grain=far?.5:noise(x/1.3,y/1.3)*.5+noise(x/3.1,y/2.7)*.5;
   if(z<=0){
    // The bank: a beach or dark, wet stone; under the far shore it is steep and in shade.
    const wet=step(-8,-.4,z),k=sand*step(-28,-9,z+(noise(x/12,y/10+33)-.5)*14+(grain-.5)*7)*.84,shade=wet*(slope>.12?.3+.45*slope:.34),h=(1-shade)*(.8+.34*grain),o=1-(1-k)*(1-shade);if(o<=0)continue;
    A[w]=k*146*h/o;A[w+1]=k*127*h/o;A[w+2]=k*92*h/o;A[w+3]=o*255;continue;
   }
   const m=noise(x/62+7,y/40),deep=step(1,25,z+(m-.5)*9),mid=Math.min(1,deep*2),low=Math.max(0,deep*2-1),shore=1-deep;
   const lip=slope>.1?1-.5*slope*(1-step(3,20,z)):1,wave=noise(x/11+noise(x/40,y/40)*3,y/4.6+noise(x/23,y/31)*2),body=lip*(.94+.12*wave);
   // Clear at the bank (#428E91), turquoise further out (#216878), dark in the middle (#123F48).
   let R=66+(33-66)*mid+(18-33)*low,G=142+(104-142)*mid+(63-104)*low,Z=145+(120-145)*mid+(72-120)*low;
   if(sand){const s=sand*shore*shore*.55;R+=(172-R)*s;G+=(166-G)*s;Z+=(122-Z)*s;}
   // A thin, torn line of foam where the water touches the land.
   const torn=noise(x/11+noise(x/30,y/30)*4,y/11+60),foam=Math.max((1-step(.9,3.2,Math.abs(z-1.5)))*step(.46,.68,torn)*.5,(1-step(.5,1.9,Math.abs(z-7.5-torn*5)))*step(.6,.76,torn)*.16);
   const o=Math.max(.5+.47*step(0,.42,deep),foam)*step(0,1.3,z);
   A[w]=R*body*(1-foam)+226*foam;A[w+1]=G*body*(1-foam)+240*foam;A[w+2]=Z*body*(1-foam)+234*foam;A[w+3]=o*255;
   B[w+3]=(1-foam)*112*step(1,9,z);
   const high=far?0:step(.8,.96,ridge(wave)),net=fine||!far?step(.78,.97,ridge(noise(x/12+40,y/9)))*step(.45,.8,ridge(noise(x/17,y/13+20)))*(1-step(.2,.62,deep)):0,up=high*.06*step(5,16,z)*step(.4,.6,noise(x/37,y/22+8))+net*.13;
   if(up>.02){C[w]=150;C[w+1]=214;C[w+2]=212;C[w+3]=up*255;}else if(wave<.36){C[w]=2;C[w+1]=30;C[w+2]=42;C[w+3]=(.36-wave)*190*step(5,16,z);}
  }}
 }
 return seen;
}
// Reeds, boulders and lilies of the shore, what stands on the islands: [left, top, width, height] in one picture.
const PLANTS=/*shore*/{k1:[0,0,213,190],k2:[215,0,212,160],k3:[429,0,192,190],k4:[623,0,220,120],b1:[0,192,171,130],b2:[173,192,259,120],b3:[434,192,192,110],b4:[628,192,230,125],l1:[0,324,193,96],l2:[195,324,229,84],tree:[146,0,119,272]}/*end*/;
export function shoreline(x0,y0,x1,y1,deep){
 const G=40,list=[],put=(k,x,y,h,flip)=>{const [a,b,p,q]=PLANTS[k];list.push({k,a,b,p,q,x,y,h,w:h*p/q,flip});},spans=waters().bridges;
 for(let j=Math.floor(y0/G);j<=Math.floor(y1/G);j++)for(let i=Math.floor(x0/G);i<=Math.floor(x1/G);i++){
  const r=n=>twist(i*3.1+n*17.3,j*2.7+n*5.9),x=(i+r(1))*G,y=(j+r(2))*G,f=deep(x,y);if(f<-24||f>40)continue;
  if(spans.some(b=>Math.hypot(b.x-x,b.y-y)<b.half+52))continue;
  const rock=noise(x/92+210,y/92),beach=sandy(x,y);
  if(f>12){if(rock<.5&&r(0)<.3&&waters().lakes.some(l=>Math.hypot(l.x-x,(l.y-y)/.62)<l.r))put(r(3)<.5?"l1":"l2",x,y+8,17+9*r(4),r(5)<.5);continue;}
  if(rock>.56?r(0)<.44&&f<8:r(0)<.05)put("b"+(1+Math.floor(r(3)*4)),x,y,15+27*r(4)**2.2,r(5)<.5);
  else if(rock<.5&&f>-15&&r(0)<.62-.4*beach)put("k"+(1+Math.floor(r(3)*4)),x,y,24+26*r(4),r(5)<.5);
 }
 for(const o of waters().isles)if(o.x>x0-60&&o.x<x1+60&&o.y>y0-60&&o.y<y1+90){const s=o.r/60;put("tree",o.x-7*s,o.y+5*s,84*s,false);put("b1",o.x+17*s,o.y+11*s,27*s,o.r%2>1);put("k4",o.x-22*s,o.y+16*s,22*s,false);}
 return list.sort((a,b)=>a.y-b.y);
}
// Stones that stand in a river, with the way the water runs past them. Worked out once for a square of the map, one at a time.
const curls=new Map();
function eddies(a){
 const S=640,list=[];let made=false;
 for(let j=Math.floor(a.y0/S);j<=Math.floor(a.y1/S);j++)for(let i=Math.floor(a.x0/S);i<=Math.floor(a.x1/S);i++){
  const k=i+":"+j;let l=curls.get(k);
  if(!l){if(made)continue;made=true;l=[];const x0=i*S,y0=j*S,d=16,n=S/d+2,f=depths(x0,y0,d,n);
   if(f)for(const t of shoreline(x0,y0,x0+S-1,y0+S-1,(x,y)=>f[Math.min(n-1,Math.max(0,Math.round((y-y0)/d)))*n+Math.min(n-1,Math.max(0,Math.round((x-x0)/d)))])){
    if(t.k[0]!=="b"||t.x<x0||t.x>=x0+S||t.y<y0||t.y>=y0+S||depthAt(t.x,t.y)<1)continue;let best=null,near=80;for(const p of waters().rivers)for(let q=0;q<p.length-1;q+=2){const e=Math.hypot(p[q][0]-t.x,p[q][1]-t.y);if(e<near+p[q][2]&&(!best||e<best[0]))best=[e,p,q];}
    if(best){const [,p,q]=best,e=p[Math.min(p.length-1,q+2)],s=p[Math.max(0,q-2)];l.push([t.x,t.y,Math.atan2(e[1]-s[1],e[0]-s[0]),Math.min(26,t.w*.36),twist(t.x,t.y)]);}
   }
   curls.set(k,l);}
  for(const e of l)list.push(e);
 }
 return list;
}
// Three patches of small waves. They swim down the rivers and tremble on the lakes.
let waves=null;const pools=new WeakMap();
// Where on a lake the waves lie: only over open water, neither on the bank nor on an island.
function open(o){
 if(!pools.has(o)){const at=(k,m,q)=>{const g=k*2.4+twist(o.x,1)*6,s=o.r*q*Math.sqrt((k+.2)/m),x=o.x+Math.cos(g)*s,y=o.y+Math.sin(g)*s*.6;return [x,y,depthAt(x,y)];};
  const n=Math.min(9,Math.ceil(o.r*o.r/2600)),m=Math.ceil(o.r/9);pools.set(o,{lie:Array.from({length:n},(_,k)=>at(k,n,.7)).filter(p=>p[2]>18),dots:Array.from({length:m},(_,k)=>at(k,m,.85)).filter(p=>p[2]>10)});}
 return pools.get(o);
}
function patches(doc){
 if(waves)return waves;const w=256,h=128;waves=[0,1,2].map(k=>{const o=doc.createElement("canvas");o.width=w;o.height=h;const g=o.getContext("2d"),im=g.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=(x-w/2)/(w/2),b=(y-h/2)/(h/2),e=(1-step(.2,1,Math.hypot(a,b*.8))),q=ridge(noise(x/26+noise(x/44+k*31,y/26)*3+k*50,y/6+noise(x/31+k*7,y/35)*2.5+k*9)),r=ridge(noise(x/12+k*70,y/4.6+noise(x/25,y/15)*2)),s=noise(x/30+k*23,y/8+noise(x/40,y/30)*2+k*3),v=(step(.88,1,q)*.7+step(.93,1,r)*.3)*step(.52,.72,noise(x/34+k*13,y/22+5)),soft=step(.56,.86,s)*.34,i=(y*w+x)*4,dark=s<.4,o=Math.max(v*.52,soft),white=o?Math.min(1,v*.52/o):0;im.data[i]=dark?6:96+110*white;im.data[i+1]=dark?36:176+66*white;im.data[i+2]=dark?46:184+54*white;im.data[i+3]=e*255*(dark?(.4-s)*1.1:o);}
  g.putImageData(im,0,0);return o;});
 // A soft glint of the sun.
 const o=doc.createElement("canvas");o.width=48;o.height=24;const g=o.getContext("2d");g.scale(1,.5);const q=g.createRadialGradient(24,24,1,24,24,24);q.addColorStop(0,"#fffdf0");q.addColorStop(.16,"#fff6d8d0");q.addColorStop(.4,"#e8f4e034");q.addColorStop(1,"#e8f4e000");g.fillStyle=q;g.fillRect(0,0,48,48);waves.push(o);
 return waves;
}
// What moves on the water: waves that run with the river, foam at its banks, glints of the sun, rings on the lakes.
// Lines are gathered into a few strokes and waves are ready pictures, so a phone draws them easily; from afar there are fewer.
// While a finger moves the map there are fewer waves: nobody can tell, and the land keeps up.
export function drawFlow(c,a,stamp,z,busy=false){
 const thin=z<.3?3:z<.55||busy?2:1,one=thin>2||busy,light=[],glint=[],foam=[[],[]],doc=c.canvas?.ownerDocument,pic=doc?.createElement?patches(doc):null;let seen=false;c.save();
 waters().rivers.forEach((p,n)=>{
  for(let i=2;i<p.length-7;){
   const [x,y,w]=p[i],leap=Math.max(3,Math.round(w*(thin>1?2:1.5)/STEP)),m=leap*STEP+60;if(x<a.x0-m||x>a.x1+m||y<a.y0-m||y>a.y1+m){i+=leap;continue;}seen=true;
   if(pic)for(let k=0;k<(one?1:2);k++){
    const T=(stamp*(w>34?.03:.04)/(2*leap*STEP)+twist(i,n)+k*.5),t=T%1,at=Math.max(0,Math.min(p.length-2.01,i+(t-.5)*2*leap)),q=Math.floor(at),v=at-q,A=p[q],B=p[q+1],L=leap*STEP*2.5,H=(A[2]+(B[2]-A[2])*v)*1.76,e=p[Math.min(p.length-1,q+3)],s=p[Math.max(0,q-2)];
    c.save();c.translate(A[0]+(B[0]-A[0])*v,A[1]+(B[1]-A[1])*v);c.rotate(Math.atan2(e[1]-s[1],e[0]-s[0]));c.globalAlpha=Math.sin(Math.PI*t)*(thin>2?.7:.85);c.drawImage(pic[(Math.floor(T)+i+k)%3],-L/2,-H/2,L,H);c.restore();
   }
   // Foam runs along the banks and turns behind the stones.
   for(let k=0;k<1;k++){
    const h=twist(i+k*37.7,n+3.1),t=(stamp*.00036+h)%1,at=i+t*leap*1.4,q=Math.min(p.length-3,Math.floor(at)),f=at-q,A=p[q],B=p[q+1]??A,l=Math.hypot(B[0]-A[0],B[1]-A[1])||1,side=(h*9%1<.5?-1:1)*(.84-.1*twist(k,i))*A[2],X=A[0]+(B[0]-A[0])*f-(B[1]-A[1])/l*side,Y=A[1]+(B[1]-A[1])*f+(B[0]-A[0])/l*side,e=5+9*twist(i,k);
    foam[Math.sin(Math.PI*t)>.6?1:0].push(X,Y,X+(B[0]-A[0])/l*e,Y+(B[1]-A[1])/l*e);
   }
   for(let k=0;k<(w>34?4:2)/thin;k++)sun(x+(twist(i,k+5)-.5)*w*1.2,y+(twist(k+9,i)-.5)*w*1.2,twist(i+k,n));
   i+=leap;
  }
 });
 // A glint flares up for a moment and is gone.
 function sun(x,y,h){const g=Math.sin(stamp/(620+500*h)+h*60);if(g>.7){const l=Math.max(3.2/z,(8+9*h)*(g-.3));glint.push(x,y,l,g);}else if(g>.35)light.push(x-3-4*h,y,x+3+4*h,y);}
 const rings=[];
 for(const o of waters().lakes){
  if(!box(o,o.r,a))continue;seen=true;
  // Many small patches instead of a few big ones: waves keep their size on every lake.
  const {lie,dots}=open(o);
  if(pic)for(let k=0;k<lie.length;k+=one?2:1){const [x,y,f]=lie[k],s=stamp/2600+k*1.9,L=Math.min(170,f*3)*(thin>2?1.15:1);c.globalAlpha=(.45+.3*Math.sin(s*1.3))*(thin>2?.8:1);c.drawImage(pic[k%3],x+9*Math.sin(s)-L/2,y+3*Math.cos(s*.8)-L*.25,L,L*.5);}
  for(let k=0;k<dots.length;k+=thin)sun(dots[k][0],dots[k][1],twist(k,o.y));
  for(let k=0;k<2/thin;k++){const t=(stamp/5200+twist(o.x,k))%1,m=Math.floor(stamp/5200+twist(o.x,k)),u=dots[Math.floor(twist(m,o.y+k)*dots.length)];if(u?.[2]>26)rings.push([u[0],u[1],4+t*Math.min(34,o.r*.24),1-t]);}
 }
 if(!seen){c.restore();return false;}
 c.globalAlpha=1;c.lineCap="round";const least=.8/z;
 const line=(l,color,wide)=>{if(!l.length)return;c.strokeStyle=color;c.lineWidth=Math.max(least,wide);c.beginPath();for(let i=0;i<l.length;i+=4){c.moveTo(l[i],l[i+1]);c.lineTo(l[i+2],l[i+3]);}c.stroke();};
 line(light,"#a9dcd81c",1.2);line(foam[0],"#dcefec18",1.7);line(foam[1],"#e6f5f22c",1.8);
 if(pic)for(let i=0;i<glint.length;i+=4){c.globalAlpha=(glint[i+3]-.7)*3;c.drawImage(pic[3],glint[i]-glint[i+2],glint[i+1]-glint[i+2]/2,2*glint[i+2],glint[i+2]);}
 c.globalAlpha=1;
 if(!busy&&z>.4)for(const [x,y,g,r,h] of eddies(a)){
  // Behind a stone the water turns: two soft curls that drift away and fade.
  for(let k=0;k<2;k++){const t=(stamp/3400+h+k*.5)%1,s=(k?-1:1)*(1-.3*t),u=stamp/900*(k?-1:1)+h*9,R=r*(.34+.5*t),X=x+Math.cos(g)*r*(.7+1.9*t)-Math.sin(g)*r*.34*s,Y=y+(Math.sin(g)*r*(.7+1.9*t)+Math.cos(g)*r*.34*s)*.8;c.strokeStyle="rgba(178,222,220,"+(.34*Math.sin(Math.PI*t)).toFixed(3)+")";c.lineWidth=1.3;c.beginPath();for(let i=0;i<9;i++){const q=i/8,e=u+q*4.6,m=R*(.25+.75*q);c[i?"lineTo":"moveTo"](X+Math.cos(e)*m,Y+Math.sin(e)*m*.55);}c.stroke();}
 }
 c.lineWidth=1.3;for(const [x,y,r,v] of rings){c.strokeStyle="rgba(206,240,230,"+(.3*v).toFixed(3)+")";c.beginPath();c.ellipse(x,y,r,r*.5,0,0,7);c.stroke();}
 c.restore();return true;
}
// How deep a wolf stands in the water here: 0 on the ground and on a bridge.
export function wadeAt(q){const d=depthAt(q.x,q.y);return d<3||waters().bridges.some(b=>Math.hypot(b.x-q.x,b.y-q.y)<b.half)?0:Math.min(30,4+d*.5);}
// Rings and drops around the feet of a wolf that wades through a river.
export function drawWade(c,q,stamp){
 const t=stamp/700+q.x*.01;c.lineWidth=1.6;for(let k=0;k<2;k++){const f=(t+k*.5)%1;c.strokeStyle="rgba(222,242,236,"+(.5*(1-f)).toFixed(3)+")";c.beginPath();c.ellipse(q.x,q.y-2,12+20*f,5+8*f,0,0,7);c.stroke();}
 if(!q.still){c.fillStyle="#e6f6f2";for(let n=0;n<8;n++){const f=(stamp/520+n*.29+q.x*.01)%1,s=n%2?1:-1;c.globalAlpha=.85*(1-f);c.fillRect(q.x+s*(5+(n%4)*3+f*15),q.y-4-Math.sin(f*Math.PI)*(9+n%3*5),2.2,2.2);}c.globalAlpha=1;}
}
