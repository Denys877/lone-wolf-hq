import {ACROSS,BOSS_SPOTS,YARD,PALACE,SECTOR,SIZE,at,blockOf,bossCell,groundOf} from "./map-world.mjs";
// The land of the world map. Only the sectors on the screen are ever grown, and
// only the last few are remembered, so a phone never holds the whole district.
export const CELL=128,WORLD=SIZE*CELL,WIDE=SECTOR*CELL;
export const size={den0:208,den1:236,den2:260,den3:280,mine:148,wood:148,vault:148,ruins:140,beast:144,boss:380,firs:120,trees:128,fir:76,bush:80,rock:112,stones:88,mount:196,lake:176,log:96,down0:76,down1:76,up0:76,up1:76};
export const middle=cell=>{const p=at(cell);return {x:(p.x+.5)*CELL,y:(p.y+.5)*CELL};};
// The middle of the four cells of a lair, a little lower: the picture grows upwards.
export const heart=cell=>{const {x,y}=at(blockOf(cell).cells[0]);return {x:(x+1)*CELL,y:(y+1)*CELL+40};};
// Three by three cells of the boss, and the palace with its middle on the middle of the map.
export const bossAt=round=>{const cell=bossCell(round),p=middle(cell);return {cell,x:p.x,y:p.y+110,kind:"boss"};};
export const palace={cell:PALACE.cell,x:WORLD/2,y:WORLD/2+70,kind:"fort",fort:1};
// What nobody walks through: {x,y,w,h}, the middle and half of the sides.
const WALLS=[{x:WORLD/2,y:WORLD/2,w:YARD.size*CELL/2,h:YARD.size*CELL/2},...BOSS_SPOTS.map(c=>({...middle(c),w:CELL*1.5,h:CELL*1.5}))];
export const wallsOf=homes=>[...WALLS,...homes.map(h=>{const p=heart(h);return {x:p.x,y:p.y-40,w:CELL,h:CELL};})];
// The yard of the palace on the ground, and the step in front of its gate.
export const yard={x0:YARD.x*CELL,y0:YARD.y*CELL,x1:(YARD.x+YARD.size)*CELL,y1:(YARD.y+YARD.size)*CELL};
// A squad comes to the gate from outside and walks on through it to the stairs.
export const gateway={x:WORLD/2,y:yard.y1+30};
export function through(r){
 const p=[...r.p,[palace.x-46,palace.y+330]],n=p.length,step=Math.hypot(p[n-1][0]-p[n-2][0],p[n-1][1]-p[n-2][1]);
 return {p,d:[...r.d,r.length+step],length:r.length+step};
}
// Every piece of the fence from the back to the front: {k,x,y,z,w}, z for the order.
export const FENCE=(()=>{
 const {x0,y0,x1,y1}=yard,list=[],N=YARD.size,row=(x,y,w,n)=>{for(let i=0;i<n;i++)list.push({k:"rail",x:x+w*(i+.5),y,z:y,w});};
 row(x0,y0,CELL,N);for(let i=1;i<N;i++)list.push({k:"post",x:x0+i*CELL,y:y0,z:y0+1});
 for(const x of [x0,x1])for(let i=0;i<=N;i++){list.push({k:"post",x,y:y0+i*CELL,z:y0+i*CELL+1});if(i<N)list.push({k:"side",x,y:y0+(i+.5)*CELL,z:y0+i*CELL+3});}
 const half=96,w=(N*CELL/2-half)/4,left=WORLD/2-half,right=WORLD/2+half;row(x0,y1,w,4);row(right,y1,w,4);
 for(let i=1;i<4;i++)for(const x of [x0+w*i,right+w*i])list.push({k:"post",x,y:y1,z:y1+1});
 list.push({k:"gate",x:WORLD/2,y:y1,z:y1+2});for(const x of [left,right])list.push({k:"pier",x,y:y1,z:y1+3});
 return Object.freeze(list.map(Object.freeze));
})();
const KEEP=16,grown=new Map();
// {k,x,y,r} of one sector: mountains and lakes first, then woods around the sites.
export function natureOf(sector){
 const known=grown.get(sector);
 if(known){grown.delete(sector);grown.set(sector,known);return known;}
 const {rocks,sites}=groundOf(sector),left=sector%ACROSS*WIDE,top=Math.floor(sector/ACROSS)*WIDE,list=rocks.map(r=>({k:r.kind,...middle(r.cell),r:r.kind==="lake"?78:88}));
 const clearings=sites.flat().map(middle).concat(BOSS_SPOTS.map(c=>({...middle(c),far:240})),{...gateway,y:gateway.y+60,far:130}).filter(p=>p.x>left-300&&p.x<left+WIDE+300&&p.y>top-300&&p.y<top+WIDE+300);
 // Neighbours in space only: a coarse grid keeps the growth short.
 const G=256,N=Math.ceil(WIDE/G)+2,grid=new Map(),spot=(x,y)=>Math.floor((y-top)/G+1)*N+Math.floor((x-left)/G+1);
 const keep=n=>{list.push(n);note(n);},note=n=>{const k=spot(n.x,n.y);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(n);};
 list.forEach(note);
 let seed=7+sector*131;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;for(let i=0;i<5;i++)rnd();
 for(let i=0;i<4800&&list.length<460;i++){
  const x=left+24+rnd()*(WIDE-48),y=top+40+rnd()*(WIDE-44),wood=Math.sin(x/210)+Math.cos(y/250+x/480),q=rnd();
  if(wood<0&&q>.14)continue;
  const k=wood>.25?(q<.42?"firs":q<.72?"trees":q<.92?"fir":"log"):(q<.05?"bush":q<.08?"stones":q<.1?"rock":"fir"),r=size[k]*.36;
  if(x>yard.x0-r-24&&x<yard.x1+r+24&&y>yard.y0-r&&y<yard.y1+size[k]*.9)continue;
  if(clearings.some(p=>Math.hypot(p.x-x,(p.y-y)*1.2)<(p.far??62)+r))continue;
  let free=true;const at0=spot(x,y);
  for(let j=-1;j<2&&free;j++)for(let h=-1;h<2&&free;h++)for(const n of grid.get(at0+j*N+h)??[])if(Math.hypot(n.x-x,(n.y-y)*1.4)<(n.r+r)*.8){free=false;break;}
  if(free)keep({k,x,y,r});
 }
 grown.set(sector,list);if(grown.size>KEEP)grown.delete(grown.keys().next().value);
 return list;
}
// Every sector a rectangle of cells touches.
export function sectorsIn({x0,y0,x1,y1}){
 const list=[];for(let y=Math.floor(y0/SECTOR);y<=Math.floor(y1/SECTOR);y++)for(let x=Math.floor(x0/SECTOR);x<=Math.floor(x1/SECTOR);x++)list.push(y*ACROSS+x);
 return list;
}
// The part of a road inside a wall is replaced by the shorter way along its sides.
function around(p,{x,y,w,h}){
 const W=w+10,H=h+10,inside=v=>Math.abs(v[0]-x)<W&&Math.abs(v[1]-y)<H,first=p.findIndex(inside);if(first<0)return p;const i=Math.max(1,first);
 // Next to a neighbour the gate itself lies at the edge of its wall: only the ends stay there.
 const j=Math.min(p.length-2,p.length-1-[...p].reverse().findIndex(inside));if(j<i)return p;
 const a=p[i-1],b=p[j+1],corner=[[x+W,y-H],[x+W,y+H],[x-W,y+H],[x-W,y-H]];
 const side=v=>{const d=[v[1]-y+H,x+W-v[0],y+H-v[1],v[0]-x+W],k=d.indexOf(Math.min(...d));return k;},s=side(a),t=side(b),long=l=>[a,...l,b].reduce((n,v,k,q)=>k?n+Math.hypot(v[0]-q[k-1][0],v[1]-q[k-1][1]):0,0);
 const one=[],two=[];for(let k=s;k!==t;k=(k+1)%4)one.push(corner[k]);for(let k=s;k!==t;k=(k+3)%4)two.push(corner[(k+3)%4]);
 return [...p.slice(0,i),...(long(one)<=long(two)?one:two),...p.slice(j+1)];
}
// The shortest way around mountains and lakes. Short walks look at every tree,
// long ones use a coarser grid, so even a walk across the district is quick.
export function route(a,b,walls=[]){
 const span=Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))/CELL,STEP=span<=14?64:span<=45?128:256,pad=4*CELL;
 const left=Math.max(0,Math.floor((Math.min(a.x,b.x)-pad)/STEP)),top=Math.max(0,Math.floor((Math.min(a.y,b.y)-pad)/STEP));
 const W=Math.min(Math.ceil(WORLD/STEP),Math.ceil((Math.max(a.x,b.x)+pad)/STEP))-left,H=Math.min(Math.ceil(WORLD/STEP),Math.ceil((Math.max(a.y,b.y)+pad)/STEP))-top;
 const rough=new Uint8Array(W*H).fill(1),fine=STEP===64;
 const box={x0:Math.floor(left*STEP/CELL),y0:Math.floor(top*STEP/CELL),x1:Math.min(SIZE-1,Math.floor((left+W)*STEP/CELL)),y1:Math.min(SIZE-1,Math.floor((top+H)*STEP/CELL))};
 for(const s of sectorsIn(box))for(const n of fine?natureOf(s):groundOf(s).rocks.map(r=>({k:r.kind,...middle(r.cell),r:80}))){
  const solid=n.k==="mount"||n.k==="lake",slow=solid?90:5,far=(solid?size[n.k]*.62:n.r+8)+(fine?0:STEP*.25),y=n.y-size[n.k]*(solid?.3:.14);
  for(let j=Math.max(0,Math.floor((y-far)/STEP)-top);j<=Math.min(H-1,Math.floor((y+far)/STEP)-top);j++)for(let i=Math.max(0,Math.floor((n.x-far)/STEP)-left);i<=Math.min(W-1,Math.floor((n.x+far)/STEP)-left);i++){
   if(rough[j*W+i]<slow&&Math.hypot(n.x-(i+left+.5)*STEP,(y-(j+top+.5)*STEP)*(solid?1.15:1.5))<far)rough[j*W+i]=slow;
  }
 }
 for(const q of walls){const m=fine?26:STEP*.42;for(let j=Math.max(0,Math.floor((q.y-q.h-m)/STEP)-top);j<=Math.min(H-1,Math.floor((q.y+q.h+m)/STEP)-top);j++)for(let i=Math.max(0,Math.floor((q.x-q.w-m)/STEP)-left);i<=Math.min(W-1,Math.floor((q.x+q.w+m)/STEP)-left);i++)if(Math.abs((i+left+.5)*STEP-q.x)<q.w+m&&Math.abs((j+top+.5)*STEP-q.y)<q.h+m){
   // Lairs may stand side by side: the seam between them is a narrow lane, the middle is not.
   const deep=Math.min(q.w-Math.abs((i+left+.5)*STEP-q.x),q.h-Math.abs((j+top+.5)*STEP-q.y));rough[j*W+i]=Math.max(rough[j*W+i],fine&&deep<40?60:250);}}
 const cap=(n,max)=>Math.min(max-1,Math.max(0,n)),id=p=>cap(Math.floor((p.y+16)/STEP)-top,H)*W+cap(Math.floor(p.x/STEP)-left,W),s=id(a),t=id(b);
 const cost=new Float64Array(W*H).fill(Infinity),from=new Int32Array(W*H).fill(-1),h=n=>Math.hypot(n%W-t%W,Math.floor(n/W)-Math.floor(t/W));
 // A small heap of [estimate, node].
 const heap=[[h(s),s]];cost[s]=0;
 const put=v=>{let i=heap.push(v)-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=v[0])break;heap[i]=heap[p];i=p;}heap[i]=v;};
 const take=()=>{const best=heap[0],v=heap.pop();if(heap.length){let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=v[0])break;heap[i]=heap[c];i=c;}heap[i]=v;}return best;};
 while(heap.length){
  const [f,n]=take();if(n===t)break;
  if(f>cost[n]+h(n)+1e-9)continue;
  const x=n%W,y=Math.floor(n/W);
  for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){
   const X=x+dx,Y=y+dy;if(!dx&&!dy||X<0||Y<0||X>=W||Y>=H)continue;
   const q=Y*W+X,c=cost[n]+Math.hypot(dx,dy)*(q===t?1:rough[q]);
   if(c<cost[q]){cost[q]=c;from[q]=n;put([c+h(q),q]);}
  }
 }
 let p=[];for(let n=t;n!==-1;n=from[n])p.push([(n%W+left+.5)*STEP,(Math.floor(n/W)+top+.5)*STEP]);
 p.reverse();if(p.length<2)p=[[0,0],[0,0]];
 p[0]=[a.x,a.y+24];p[p.length-1]=[b.x,b.y+32];
 for(let k=0;k<3;k++)p=p.map((q,i)=>i&&i<p.length-1?[(p[i-1][0]+2*q[0]+p[i+1][0])/4,(p[i-1][1]+2*q[1]+p[i+1][1])/4]:q);
 // A long road is found on wide steps, so it may still cut a wall: it goes around it.
 if(walls.length){
  p=p.flatMap((q,i)=>{const n=p[i+1],k=n?Math.ceil(Math.hypot(n[0]-q[0],n[1]-q[1])/24):1;return Array.from({length:k},(_,j)=>n?[q[0]+(n[0]-q[0])*j/k,q[1]+(n[1]-q[1])*j/k]:q);});
  for(const w of walls)p=around(p,w);
 }
 const d=[0];for(let i=1;i<p.length;i++)d.push(d[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
 return {p,d,length:d.at(-1)};
}
export function along(r,k){
 const s=k*r.length;let i=1;while(i<r.d.length-1&&r.d[i]<s)i++;
 const a=r.p[i-1],b=r.p[i],f=Math.min(1,Math.max(0,(s-r.d[i-1])/(r.d[i]-r.d[i-1]||1)));
 return {x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,dx:b[0]-a[0],dy:b[1]-a[1]};
}
export const placeOf=(x,y)=>Math.min(SIZE-1,Math.max(0,Math.floor(y/CELL)))*SIZE+Math.min(SIZE-1,Math.max(0,Math.floor(x/CELL)));
