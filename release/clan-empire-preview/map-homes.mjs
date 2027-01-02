import {castShadow,createPieces} from "./map-land.mjs";
import {crestColor,paintCrest} from "./clan-view.mjs";
import {LOOKS} from "./map-world.mjs";
// The lairs of the map: six looks from tents to an imperial fortress, chosen by the level of the lair.
// Made by docs/clan-empire/homes.mjs. homes.webp shows all of them from afar and holds the live cloth,
// homes-1..6.webp are fetched when a lair of that look is near. Nothing here decides anything: the
// level, the clan, the shield, the raid and the fire come from the server.
export const CELLS=[{"6":[0,0,264,334,-132,-257],"5":[266,0,270,323,-134,-246],"4":[538,0,264,286,-131,-213],"3":[0,336,284,260,-142,-191],"1":[286,336,236,190,-117,-128],"2":[524,336,251,181,-124,-116],cloth:[0,598,488,83,0,0],flag:[0,683,784,55,0,0]},{base:[0,0,525,424,-261,-284],glow:[527,0,256,205,-254,-277]},{base:[0,0,560,404,-278,-258],glow:[562,0,279,188,-276,-231]},{base:[0,0,631,580,-315,-424],glow:[633,0,315,286,-314,-417]},{base:[0,0,590,638,-293,-474],glow:[592,0,293,214,-290,-267]},{base:[0,0,600,721,-298,-548],glow:[602,0,282,271,-272,-371]},{base:[0,0,588,746,-294,-573],glow:[590,0,280,284,-278,-395]}];
export const MARKS=[null,{fire:[[-0.02,0.063]],smoke:[[-0.02,-0.189]],flag:[[0.08,-1.1]],banner:[[-0.95,-0.534],[-0.75,-0.285]],gate:[[0.0,0.403]]},{smoke:[[0.2,-0.938],[-0.02,-0.093]],fire:[[-0.02,0.063],[-0.8,-0.113],[-0.34,0.253],[0.8,-0.113],[0.34,0.253]],flag:[[0.8,-0.706]],banner:[[-0.61,0.216],[-0.43,0.449],[0.43,0.216],[0.61,0.449]],gate:[[0.0,0.565]]},{smoke:[[0.34,-1.176],[0.66,-0.514],[0.0,0.016]],fire:[[-0.93,-1.033],[0.93,-1.033],[-0.91,0.0],[0.91,0.0],[-0.44,0.228],[0.44,0.228],[0.0,0.118]],flag:[[-0.93,-1.661],[0.93,-1.661]],banner:[[-0.71,0.222],[-0.53,0.471],[0.53,0.222],[0.71,0.471]],gate:[[0.0,0.559]]},{smoke:[[-0.3,-1.297],[-0.62,-0.436]],flag:[[0.52,-1.86],[-0.86,-1.398],[0.86,-1.398]],fire:[[-0.86,-0.338],[0.86,-0.338],[-0.27,0.172],[0.27,0.172]],gate:[[0.0,0.55]],banner:[[-0.685,0.194],[-0.515,0.434],[0.515,0.194],[0.685,0.434]]},{flag:[[-0.44,-2.156],[0.44,-2.156]],gate:[[0.0,0.568]],fire:[[-0.2,0.213],[-0.24,0.473],[0.2,0.213],[0.24,0.473]],banner:[[-0.72,0.172],[-0.54,0.437],[0.54,0.172],[0.72,0.437]],smoke:[[0.2,-1.465]]},{flag:[[-0.4,-2.244],[0.4,-2.244],[0.0,-2.439]],gate:[[0.0,0.575]],fire:[[-0.21,0.206],[-0.27,0.457],[0.21,0.206],[0.27,0.457]],banner:[[-0.745,0.133],[-0.545,0.449],[0.545,0.133],[0.745,0.449],[-0.615,-0.208],[-0.485,-0.026],[0.485,-0.208],[0.615,-0.026]]}];
// Game units in one unit of the scene; every look keeps to its own two by two cells.
const UNIT=[0,100,113,106,117,118,120],NEAR=250,FAR=112,FRAMES=8;
export const lookOf=level=>1+LOOKS.filter(n=>level>=n).length;
// The second level of a look stands a little higher than the first one.
const grown=level=>level>2&&level<10&&level%2?1:level>1&&level<10?.95:1;
export const unitOf=level=>UNIT[lookOf(level)]*grown(level);
export const wideHome=level=>CELLS[lookOf(level)].base[2]/NEAR*unitOf(level);
export const tallHome=level=>-CELLS[lookOf(level)].base[5]/NEAR*unitOf(level);
// The scene lies with its middle on the middle of the land.
const LIFT=-40,BARE="#6f2320";
// A place of the scene in the units of the map, from the point of the lair.
export const spotOf=(level,[x,y])=>[x*unitOf(level),y*unitOf(level)+LIFT];
export function createHomes({doc,load}){
 const pic=[],shades=new Map(),dyed=new Map(),black=new Map();load("homes",i=>{pic[0]=i;});
 const near=n=>{if(pic[n]===undefined){pic[n]=null;load("homes-"+n,i=>{pic[n]=i;});}return pic[n];};
 const cut=createPieces(doc,18),put=(c,i,q,k,two=1)=>c.drawImage(cut(i,q),q[4]*k,q[5]*k,q[2]*k*two,q[3]*k*two);
 const canvas=(w,h)=>{const o=doc.createElement("canvas");o.width=w;o.height=h;return o;};
 const spots=new Map(),soft=color=>{let o=spots.get(color);if(!o){o=canvas(48,48);const g=o.getContext("2d"),r=g.createRadialGradient(24,24,1,24,24,24);r.addColorStop(0,color);r.addColorStop(1,color+"00");g.fillStyle=r;g.fillRect(0,0,48,48);spots.set(color,o);}return o;};
 // The cloth of a clan: its colour and its crest under the folds of the grey pattern. Once for every clan.
 function cloth(crest){
  const key=crest??0;let o=dyed.get(key);if(o)return o;
  o={};for(const name of ["flag","cloth"]){
   const [x,y,w,h]=CELLS[0][name],i=canvas(w,h),g=i.getContext("2d"),step=w/FRAMES;g.fillStyle=crest?crestColor(crest):BARE;g.fillRect(0,0,w,h);
   if(crest)for(let f=0;f<FRAMES;f++)paintCrest(g,crest,f*step+step*(name==="flag"?.42:.47),h*(name==="flag"?.17:.16),name==="flag"?h*.6:h*.52);
   g.globalCompositeOperation="multiply";g.drawImage(pic[0],x,y,w,h,0,0,w,h);g.globalCompositeOperation="destination-in";g.drawImage(pic[0],x,y,w,h,0,0,w,h);o[name]=i;
  }
  if(dyed.size>40)dyed.clear();dyed.set(key,o);return o;
 }
 function shadow(c,p){
  if(!pic[0])return;const n=lookOf(p.level),q=CELLS[0][n],k=unitOf(p.level)/FAR;let s=shades.get(n);
  if(!s){const o=canvas(q[2],q[3]);o.naturalWidth=q[2];o.naturalHeight=q[3];o.getContext("2d").drawImage(pic[0],q[0],q[1],q[2],q[3],0,0,q[2],q[3]);s=castShadow(doc,o,q[2]);shades.set(n,s);}
  const w=s.w*k,h=s.h*k,y=p.y+LIFT+(q[5]+q[3]-(n===1?30:6))*k;c.drawImage(s.o,p.x-w*.5,y-h*.62,w,h);c.drawImage(s.o,p.x-w*.46,y-h*.6,w,h);
 }
 // o: sharp – real dots per unit, stamp – the clock of the picture, live – things may move, few – a weak
 // phone: no guards on the move, burn – 0 to 1, how much of the fire is left, pack – the wolves of the map.
 function draw(c,p,{sharp,stamp,live,few,burn=0}){
  if(!pic[0])return;
  const n=lookOf(p.level),u=unitOf(p.level),big=sharp>1.02?near(n):null,lit=big??(live&&sharp>.55?near(n):null),m=MARKS[n],t=live?stamp/1000:1.4,seed=p.home%89;
  c.save();c.translate(p.x,p.y+LIFT);
  if(big){put(c,big,CELLS[n].base,u/NEAR);}else put(c,pic[0],CELLS[0][n],u/FAR);
  if(burn){
   // Soot on the walls while the server says that the lair burns.
   const q=big?CELLS[n].base:CELLS[0][n],id=(big?"n":"f")+n,k=u/(big?NEAR:FAR);let o=black.get(id);
   if(!o){o=canvas(q[2],q[3]);const g=o.getContext("2d");g.drawImage(big??pic[0],q[0],q[1],q[2],q[3],0,0,q[2],q[3]);g.globalCompositeOperation="source-atop";const f=g.createLinearGradient(0,0,0,q[3]);f.addColorStop(0,"#0c0705d0");f.addColorStop(.6,"#140b0799");f.addColorStop(1,"#1a0e0820");g.fillStyle=f;g.fillRect(0,0,q[2],q[3]);if(black.size>11)black.clear();black.set(id,o);}
   c.globalAlpha=burn;c.drawImage(o,q[4]*k,q[5]*k,q[2]*k,q[3]*k);c.globalAlpha=1;
  }else if(lit){
   // Torches, hearths and windows: a layer of light that breathes.
   c.globalCompositeOperation="lighter";c.globalAlpha=live?.72+.13*Math.sin(t*2.3+seed)+.08*Math.sin(t*7.1+seed*3)+.07*Math.sin(t*13.7+seed*5):.9;if(!big)c.globalAlpha*=.6;put(c,lit,CELLS[n].glow,u/NEAR,2);
   // Every window and hearth has a flicker of its own on top of the common one.
   if(live&&!few)for(const [i,[x,y]] of (m.fire??[]).entries()){const r=20+5*Math.sin(t*5.3+i*2.1+seed);c.globalAlpha=.16+.12*Math.sin(t*8.9+i*3.7+seed)*Math.sin(t*3.1+i);c.drawImage(soft("#ffb35c"),x*u-r,y*u-r,2*r,2*r);}
   if(live&&!few)for(const [i,[x,y]] of (m.fire??[]).entries()){const f=(t/1.7+i*.41+seed*.1)%1;c.globalAlpha=(1-f)*.8;c.fillStyle="#ffb35c";c.fillRect(x*u+Math.sin(f*7+i)*3,y*u-6-f*20,1.5,1.5);}
   c.globalCompositeOperation="source-over";c.globalAlpha=1;
   if(live&&!few)for(const [i,[x,y]] of (m.smoke??[]).entries())for(let j=0;j<6;j++){const f=(t/6.5+j/6+i*.3)%1,r=6+f*20;c.globalAlpha=(1-f)*Math.min(1,f*6)*.42;c.drawImage(soft("#d6d2cc"),x*u+f*30+Math.sin(f*5+i+t*.4)*4-r,y*u-f*62-r,2*r,2*r);}
   c.globalAlpha=1;
  }
  if(sharp>.3){
   const o=cloth(p.clan?.crest),turn=i=>live?Math.floor(stamp/105+i*2.7+seed)%FRAMES:(i*3+seed)%FRAMES,F=o.flag.width/FRAMES,B=o.cloth.width/FRAMES;
   for(const [i,[x,y]] of (m.flag??[]).entries()){const w=n>1?42:38,h=w*o.flag.height/F;c.drawImage(o.flag,turn(i)*F,0,F,o.flag.height,x*u,y*u,w,h);}
   for(let i=0;i<(m.banner??[]).length;i+=2){const [a,b]=[m.banner[i],m.banner[i+1]],w=(b[0]-a[0])*u*1.12;c.drawImage(o.cloth,turn(i)*B,0,B,o.cloth.height,a[0]*u-w*.05,a[1]*u-1,w,(b[1]-a[1])*u*1.25);}
  }
  c.restore();
 }
 // Wolves at every gate, one before a small camp; from the fifth look on a patrol walks along the walls.
 function guards(c,p,pack,{stamp,live,few}){
  const n=lookOf(p.level);
  const one=(x,y,dx,dy,i,still)=>{c.save();c.translate(p.x+x,p.y+y);c.scale(.54,.54);pack.draw(c,{x:0,y:0,dx,dy,i,still},stamp,{still,few,calm:!live});c.restore();};
  const x=n<2?46:n<4?38:46;one(-x,36,1,.5,2,true);if(n>1)one(x,36,-1,.5,3,true);
  if(n>4&&live&&!few)for(let i=0;i<n-4;i++){const T=15000,f=(stamp/T+i*.5+p.home*.137)%1,go=f<.5?f*2:2-f*2,way=f<.5?1:-1;one((go-.5)*216,52+i*3,way,.5,i*2,false);}
 }
 return {draw,shadow,guards,ready:()=>!!pic[0],near:()=>pic.filter((i,n)=>n&&i).length};
}
