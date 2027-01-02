import {CELL,natureOf,sectorsIn,size} from "./map-ground.mjs";
import {GREEN,RED,SIZE} from "./map-world.mjs";
import {PEAKS} from "./map-relief.mjs";
import {beside,face,lanes,shoreline,sound} from "./map-water.mjs";
// The face of the land: grass, moss, bare soil and forest litter that grow into each
// other. It is painted in square pieces, each one once, and a phone keeps only the
// pieces it needs. Nothing here decides anything in the game.
export const PIECE=576,TILE=384,LEVELS=Object.freeze([3,1.5,.75,.375,.1875]),SPARE=14,BUDGET=4,FADE=280,STRIP=PIECE/4,FLOW=PIECE/6;
const GRID=128,LAYERS=["land-grass","land-moss","land-soil","land-litter","land-pebbles"],ATLAS=96,BUSH=[[825,376,115,108],[942,390,128,94]];
// The coarsest level that still looks sharp when one unit of land takes s pixels.
export function levelFor(s){let k=0;while(k<LEVELS.length-1&&LEVELS[k+1]>=s*.72)k++;return k;}
// The level stays while two fingers waver around its edge, so the land does not change to and fro.
export function keepLevel(k,s){return k!==undefined&&(!k||LEVELS[k]>=s*.64)&&(k===LEVELS.length-1||LEVELS[k+1]<s*.82)?k:levelFor(s);}
export const spanOf=k=>PIECE/LEVELS[k];
// Smooth noise from one table: the same on every phone, repeating far beyond the map.
const T=256,table=new Float32Array(T*T);{let s=20261228;for(let i=0;i<table.length;i++)table[i]=(s=s*48271%2147483647)/2147483647;}
export function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),l=i&255,r=i+1&255,t=(j&255)*T,d=(j+1&255)*T;
 return (table[t+l]*(1-a)+table[t+r]*a)*(1-b)+(table[d+l]*(1-a)+table[d+r]*a)*b;
}
const soft=(x,y)=>noise(x,y)*.62+noise(x*2.1+31,y*2.1+7)*.26+noise(x*4.3+11,y*4.3+53)*.12;
const step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const woods={firs:1,trees:1,fir:.85,log:.6,bush:.45},stony={mount:1,rock:.9,stones:.8,lake:.7};
// How strongly wood and stone are felt on a grid of points from (x0,y0), d apart.
// From afar the map hides small trees, so the ground does not remember them either.
export function feel(x0,y0,d,n=GRID+2,least=0){
 const wood=new Float32Array(n*n),stone=new Float32Array(n*n),M=170,cell=v=>Math.min(SIZE-1,Math.max(0,Math.floor(v/CELL)));
 for(const s of sectorsIn({x0:cell(x0-M),y0:cell(y0-M),x1:cell(x0+n*d+M),y1:cell(y0+n*d+M)}))for(const o of natureOf(s)){
  const map=woods[o.k]?wood:stony[o.k]?stone:null;if(!map||o.r<=least)continue;
  const power=woods[o.k]??stony[o.k],R=size[o.k]*(woods[o.k]?.92:.7),cy=o.y-size[o.k]*.1;
  if(o.x+R<x0||o.x-R>x0+n*d||cy+R<y0||cy-R>y0+n*d)continue;
  const i0=Math.max(0,Math.ceil((o.x-R-x0)/d)),i1=Math.min(n-1,Math.floor((o.x+R-x0)/d)),j0=Math.max(0,Math.ceil((cy-R*.72-y0)/d)),j1=Math.min(n-1,Math.floor((cy+R*.72-y0)/d));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=Math.hypot(x0+i*d-o.x,(y0+j*d-cy)/.72)/R;if(q<1){const v=power*(1-q*q),k=j*n+i;map[k]+=v*(1-map[k]);}}
 }
 return {wood,stone};
}
// The same waves as the woods of map-ground.mjs: above zero trees grow, below it lies open land.
const grove=(x,y)=>Math.sin(x/210)+Math.cos(y/250+x/480);
// A path ends in the grass before a mountain: 0 at its foot, 1 away from it.
const hills=new Map();{const n=PEAKS.split(" ").map(Number);for(let i=0;i<n.length;i+=5){const x=n[i]*4,y=n[i+1]*4,w=n[i+2],o=[x,y-w*.16,w*.5+24,w*.3+24];for(let j=Math.floor((o[1]-o[3]*1.5)/512);j<=Math.floor((o[1]+o[3]*1.5)/512);j++)for(let h=Math.floor((x-o[2]*1.5)/512);h<=Math.floor((x+o[2]*1.5)/512);h++){const k=j*64+h;if(!hills.has(k))hills.set(k,[]);hills.get(k).push(o);}}}
const foothill=(x,y)=>{let k=1;for(const [a,b,w,h] of hills.get(Math.floor(y/512)*64+Math.floor(x/512))??[])k=Math.min(k,step(1,1.45,Math.hypot((x-a)/w,(y-b)/h)));return k;};
// Old paths wind along the edge of the woods, come and go: 1 in the middle of a path, 0 beside it.
export function trail(x,y){
 const here=step(.4,.5,noise(x/900+200,y/900+30));if(!here)return 0;
 const v=grove(x,y)+.5+(noise(x/130+8,y/130+77)-.5)*.5,s=Math.sin(y/250+x/480),steep=Math.hypot(Math.cos(x/210)/210-s/480,s/250);
 const off=Math.abs(v)/(steep+.0004);if(off>22.5)return 0;
 const way=here*(1-step(5,17,off+(noise(x/13,y/13)-.5)*11));
 return way&&way*foothill(x,y);
}
// Does something w wide and h deep on both sides of its foot stand on a road: an old path, a bridge or the way to one?
export function onRoad(x,y,w,h=w*.55){
 // Where no path of this part of the land comes near, one look is enough.
 if(noise(x/900+200,y/900+30)<.3)return beside(x,y,w);
 const m=Math.ceil(w/17),n=Math.ceil(h/17);
 for(let j=-n;j<=n;j++)for(let i=-m;i<=m;i++)if((i/m)**2+(j/n)**2<=1.05&&trail(x+i*w/m,y+j*h/n)>.3)return true;
 return beside(x,y,w);
}
// What covers one point: shares of moss, soil and litter over the grass. The height of
// each picture (0..1) lets leaves and pebbles stick out at the border.
export function cover(x,y,wood,stone,h,lane=0){
 const edge=Math.min(x,y,SIZE*CELL-x,SIZE*CELL-y)/CELL,dry=step(GREEN-3,GREEN+4,edge)*.04+step(RED-3,RED+4,edge)*.04,path=Math.max(lane,trail(x,y)*(1-wood*.75));
 const wide=soft(x/430,y/430),patch=soft(x/210+90,y/210+40),fine=noise(x/17,y/17)-.5;
 return {path,
  moss:step(.5,.64,patch+wood*.2+stone*.24-dry+(h.moss-.5)*.4+fine*.24+(noise(x/6,y/6)-.5)*.14)*(1-path),
  soil:Math.max(path*(.72+.28*h.soil),step(.62,.76,1.04-wide-wood*.1+stone*.3+dry+(h.soil-.5)*.34+fine*.24)),
  litter:step(.42,.62,wood*.9+(patch-.5)*.3+(h.litter-.5)*.42+fine*.16)*(1-path*.7)
 };
}
// Tufts and pebbles: the same ones on every phone, drawn into the land itself. They
// stand in groups with quiet ground between them, as grass does.
export function growth(x0,y0,x1,y1,few=1){
 const G=22,list=[];
 for(let j=Math.floor(y0/G);j<=Math.floor(y1/G);j++)for(let i=Math.floor(x0/G);i<=Math.floor(x1/G);i++){
  const r=n=>table[(j*7+n*61&255)*T+(i*13+n*97+j*31&255)],x=(i+r(1))*G,y=(j+r(2))*G,wide=soft(x/430,y/430),bare=wide<.44;
  const green=step(.5,.7,noise(x/75+130,y/75+15)),stony=step(.62,.8,noise(x/90+40,y/90+170)),stone=r(3)<(bare?.5:.1);
  if(r(0)>(stone?stony*(bare?.6:.35):green*(bare?.35:.85)+.03)*few)continue;
  // Many small ones around a few big ones.
  list.push({x,y,stone,n:Math.floor(r(4)*8),s:stone?7+15*r(5)**2.5:15+19*r(5)**1.6,flip:!stone&&r(6)>.5});
 }
 return list.sort((a,b)=>a.y-b.y);
}
// Stones and tufts along the water: thick at the bank, none in the open land.
export function shore(x0,y0,x1,y1,deep){
 const G=15,list=[];
 for(let j=Math.floor(y0/G);j<=Math.floor(y1/G);j++)for(let i=Math.floor(x0/G);i<=Math.floor(x1/G);i++){
  const r=n=>table[(j*11+n*53+29&255)*T+(i*17+n*89+j*23&255)],x=(i+r(1))*G,y=(j+r(2))*G,f=deep(x,y);if(f<-34||f>9)continue;
  // Groups of stones reach into the shallow water, reeds and grass keep to the wet bank.
  const rock=noise(x/46+210,y/46)>.5,stone=rock&&f>-15;
  if(stone?r(0)>.42:f>-3||r(0)>(rock?.2:.62)*(1-Math.abs(f+13)/24))continue;
  list.push({x,y,stone,n:Math.floor(r(4)*8),s:stone?8+22*r(5)**2.2:17+21*r(5)**1.4,flip:!stone&&r(6)>.5});
 }
 return list.sort((a,b)=>a.y-b.y);
}
export function createLand({doc,load,wake,mirror}){
 const make=(a,b=a)=>{const o=doc.createElement("canvas");o.width=a;o.height=b;return o;},pic={},high={},sheets=new Map(),kept=new Map();
 let left=LAYERS.length+3,turn=0,job=null,work=null,mask=null,three=null,films=null,safe=true;
 for(const name of [...LAYERS,"growth","forest","shore"])pic[name]=load(name,()=>{left--;if(!left)wake();});
 // Each picture is made smaller step by step, so far land does not sparkle.
 function sheet(name,k){
  const key=name+k;if(sheets.has(key))return sheets.get(key);
  const want=TILE*LEVELS[k],from=k?sheet(name,k-1).o:pic[name],o=make(want),g=o.getContext("2d");
  g.imageSmoothingQuality="high";g.drawImage(from,0,0,want,want);
  const s={o,fill:g.createPattern(o,"repeat")};sheets.set(key,s);return s;
 }
 function heights(name){
  if(high[name])return high[name];
  const o=make(GRID),g=o.getContext("2d",{willReadFrequently:true});g.imageSmoothingQuality="high";g.drawImage(sheet(name,3).o,0,0,GRID,GRID);
  const d=g.getImageData(0,0,GRID,GRID).data,h=new Float32Array(GRID*GRID);let low=255,top=0;
  for(let i=0;i<h.length;i++){h[i]=d[i*4]*.3+d[i*4+1]*.6+d[i*4+2]*.1;low=Math.min(low,h[i]);top=Math.max(top,h[i]);}
  for(let i=0;i<h.length;i++)h[i]=(h[i]-low)/(top-low||1);
  return high[name]=h;
 }
 // Safari draws a canvas later than it is told to: a large one that is filled anew in the meantime shows its next picture
 // (on an iPhone the rivers lay dry: the mirror of the shore stood where the water should be). So each picture of the
 // water has its own small canvas in plain memory, and a phone that still mixes them up gets a fresh one every time.
 const film=()=>{const o=make(PIECE,FLOW);o.getContext("2d",{willReadFrequently:true});return o;};
 function honest(){
  const a=film(),b=make(PIECE,FLOW*2),g=a.getContext("2d",{willReadFrequently:true}),c=b.getContext("2d"),im=g.createImageData(PIECE,FLOW),fill=v=>{for(let i=0;i<im.data.length;i+=4){im.data[i]=v;im.data[i+3]=255;}};
  fill(200);g.putImageData(im,0,0);c.drawImage(a,0,0);fill(20);g.putImageData(im,0,0);c.drawImage(a,0,FLOW);const v=c.getImageData(5,5,1,1).data[0];a.width=b.width=0;return Math.abs(v-200)<9;
 }
 const show=(i,im)=>{const o=safe?films[i]:film();o.getContext("2d").putImageData(im,0,0);return o;};
 // A piece grows in small steps, so the finger never waits for the land.
 function* grow(k,X,Y){
  const D=LEVELS[k],W=spanOf(k),x0=X*W,y0=Y*W,o=make(PIECE),g=o.getContext("2d",{alpha:false}),n=GRID+2,d=W/GRID,{wood,stone:hard}=feel(x0-d/2,y0-d/2,d,n,k>2?40:0);
  yield;const flood=yield* sound(x0-d/2,y0-d/2,d,n);yield;const lane=lanes(x0-d/2,y0-d/2,d,n);yield;
  // The same depths for a point between two others.
  const deep=(x,y)=>{if(!flood)return -60;const u=Math.min(n-1.01,Math.max(0,(x-x0)/d+.5)),v=Math.min(n-1.01,Math.max(0,(y-y0)/d+.5)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,q=j*n+i;return (flood[q]*(1-a)+flood[q+1]*a)*(1-b)+(flood[q+n]*(1-a)+flood[q+n+1]*a)*b;};
  for(const name of LAYERS)if(!high[name]){heights(name);yield;}for(const name of LAYERS)if(!sheets.has(name+k)){sheet(name,k);yield;}
  work??=make(PIECE,STRIP);mask??=make(n);const wg=work.getContext("2d"),mg=mask.getContext("2d",{willReadFrequently:true});
  // The pattern starts at the corner of the world, whatever the piece.
  const lay=(to,name,turned)=>{
   const s=TILE*D,mod=v=>((v*D)%s+s)%s;to.save();
   if(turned){to.translate(PIECE,0);to.scale(-1,1);const a=mod(-(x0+W)+TILE*.37),b=mod(y0+TILE*.61);to.translate(-a,-b);to.fillStyle=sheet(name,k).fill;to.fillRect(a,b,PIECE,PIECE);}
   else{const a=mod(x0),b=mod(y0);to.translate(-a,-b);to.fillStyle=sheet(name,k).fill;to.fillRect(a,b,PIECE,PIECE);}
   to.restore();
  };
  const H=Object.fromEntries(LAYERS.map(l=>[l,heights(l)])),shares={turned:new Uint8ClampedArray(n*n),moss:new Uint8ClampedArray(n*n),soil:new Uint8ClampedArray(n*n),litter:new Uint8ClampedArray(n*n),pebbles:new Uint8ClampedArray(n*n)},tone=mg.createImageData(n,n),per=GRID/TILE;
  yield;
  for(let j=0;j<n;j++){if(j%8===7)yield;for(let i=0;i<n;i++){
   const x=x0+(i-.5)*d,y=y0+(j-.5)*d,q=j*n+i,u=(Math.floor(y*per)&GRID-1)*GRID+(Math.floor(x*per)&GRID-1);
   const c=cover(x,y,wood[q],hard[q],{moss:H["land-moss"][u],soil:H["land-soil"][u],litter:H["land-litter"][u]},lane?lane[q]:0);
   shares.moss[q]=c.moss*235;shares.soil[q]=c.soil*245;shares.litter[q]=c.litter*250;
   shares.turned[q]=255*step(.42,.58,noise(x/150+60,y/150+20)+(H["land-grass"][u]-.5)*.2);
   if(flood&&flood[q]>-40){
    const f=flood[q];shares.pebbles[q]=255*step(-25,-7,f+(H["land-pebbles"][u]-.5)*22+(noise(x/21,y/21+90)-.5)*16);
   }
   // Wide, quiet light and shade hide what is left of the repeating.
   const m=soft(x/640+17,y/640+71)-.5,s=noise(x/95+5,y/95+9)-.5,light=m*1.5+s*.6,p=q*4;
   // Under the trees it is dark, the open land has spots of dry grass.
   const v=light-wood[q]*.42*(light>0?1:.8),way=c.path,dry=Math.max(way,step(.5,.72,noise(x/260+44,y/260+3)*.7+noise(x/48,y/48+9)*.3)*(1-wood[q]));
   if(v>0||way>.2){tone.data[p]=134+34*dry;tone.data[p+1]=140-4*dry;tone.data[p+2]=74+20*way;tone.data[p+3]=Math.max(0,v)*110+34*dry+18*way;}else{tone.data[p]=6;tone.data[p+1]=17;tone.data[p+2]=20;tone.data[p+3]=-v*220;}
  }}
  // One pixel of the mask more on every side keeps the borders of the pieces unseen.
  const rim=PIECE/GRID,spread=(to,from)=>{to.imageSmoothingEnabled=true;to.drawImage(from,-rim,-rim,PIECE+2*rim,PIECE+2*rim);};
  lay(g,"land-grass",false);
  for(const [name,share,turned] of [["land-grass","turned",true],["land-moss","moss"],["land-soil","soil"],["land-litter","litter"],["land-pebbles","pebbles"]]){
   const a=shares[share];let any=false;const im=mg.createImageData(n,n);for(let i=0;i<a.length;i++)if(a[i]){im.data[i*4+3]=a[i];any=true;}
   if(!any)continue;
   mg.putImageData(im,0,0);
   for(let top=0;top<PIECE;top+=STRIP){wg.setTransform(1,0,0,1,0,-top);wg.globalCompositeOperation="copy";lay(wg,name,turned);wg.globalCompositeOperation="destination-in";spread(wg,mask);g.drawImage(work,0,top);yield;}
  }
  mg.putImageData(tone,0,0);spread(g,mask);yield;
  const M=40,big=flood&&k<4?shoreline(x0-M*2,y0-M,x0+W+M*2,y0+W+M*2.5,deep):[],stand=(c,t,k=1)=>{const p=t.k==="tree"?pic.forest:pic.shore;c.save();c.translate(t.x,t.y);if(t.flip)c.scale(-1,1);c.drawImage(p,t.a,t.b,t.p,t.q,-t.w/2,-t.h*.93*k,t.w,t.h*k);c.restore();};
  if(flood){
   // Water is painted in strips, pixel by pixel: first itself, then the far shore upside down in it, then light on the waves.
   if(!films){films=[film(),film(),film()];try{safe=honest();}catch{safe=false;}yield;}
   const [water,glass,light]=three??=films.map(o=>o.getContext("2d").createImageData(PIECE,FLOW)),list=mirror&&k<4?mirror({x0,y0,x1:x0+W,y1:y0+W},deep):[];yield;
   if(k<4)for(const t of big)if(t.k[0]!=="l"&&deep(t.x,t.y+t.h*.4)>0)list.push([t.y,t.y+t.h,c=>{c.save();c.translate(0,2*t.y+2);c.scale(1,-1);stand(c,t);c.restore();}]);
   for(let top=0;top<PIECE;top+=FLOW){
    if(!(yield* face(flood,n,{x0,y0,W,size:PIECE,top,rows:FLOW},water,glass,light)))continue;
    g.drawImage(show(0,water),0,top);yield;
    const a=y0+top/D,seen=list.filter(([low,high])=>high>a&&low<a+FLOW/D);
    if(seen.length){
     wg.globalCompositeOperation="source-over";wg.setTransform(1,0,0,1,0,0);wg.clearRect(0,0,PIECE,STRIP);wg.setTransform(D,0,0,D,-x0*D,-y0*D-top);for(const [,,f] of seen)f(wg,D);
     wg.setTransform(1,0,0,1,0,0);wg.globalCompositeOperation="destination-in";wg.drawImage(show(1,glass),0,0);wg.clearRect(0,FLOW,PIECE,STRIP-FLOW);
     // Small waves bend what is seen in the water.
     const R=k<2?3:6;for(let r=0;r<FLOW;r+=R)g.drawImage(work,0,r,PIECE,R,Math.sin((top+r)/D*.42)*1.6*D+(noise(r*.7,top)-.5)*2*D,top+r,PIECE,R);yield;
    }
    if(k<4)g.drawImage(show(2,light),0,top);yield;
   }
  }
  if(k<4){
   g.setTransform(D,0,0,D,-x0*D,-y0*D);g.imageSmoothingQuality="high";
   const banks=flood&&k<3?shore(x0-M,y0-M,x0+W+M,y0+W+M,deep):[];
   for(const t of [...growth(x0-M,y0-M,x0+W+M,y0+W+M,k===3?.5:1).filter(t=>deep(t.x,t.y)<(t.stone?4:-7)),...banks,...big].sort((a,b)=>a.y-b.y)){
    if(t.k){
     const wet=deep(t.x,t.y);
     if(t.k[0]==="b"){g.fillStyle="#050b0c";g.globalAlpha=.34;g.beginPath();g.ellipse(t.x+t.w*.16,t.y-t.h*.06,t.w*.56,t.h*.24,0,0,7);g.fill();if(wet>2){g.globalAlpha=.5;g.strokeStyle="#e4f4ee";g.lineWidth=1.3;g.beginPath();g.ellipse(t.x,t.y-t.h*.08,t.w*.5,t.h*.2,0,.2,3.3);g.stroke();}g.globalAlpha=1;}
     stand(g,t);continue;
    }
    const way=trail(t.x,t.y);if(way>.35&&!t.stone)continue;
    // Low bushes on the edge of the woods lead from the trees to the open land.
    const v=grove(t.x,t.y);if(!t.stone&&t.n<4&&t.s>18&&v>-.4&&v<.4&&noise(t.x/60+70,t.y/60)>.52){const [a,b,p,q]=BUSH[t.n&1],e=t.s*1.15;g.globalAlpha=.3;g.fillStyle="#050a08";g.beginPath();g.ellipse(t.x+e*.22,t.y-e*.1,e*.62,e*.2,0,0,7);g.fill();g.globalAlpha=1;g.drawImage(pic.forest,a,b,p,q,t.x-e*p/q/2,t.y-e*.94,e*p/q,e);continue;}
    g.save();g.translate(t.x,t.y);if(t.flip)g.scale(-1,1);g.drawImage(pic.growth,t.n*ATLAS,t.stone?ATLAS:0,ATLAS,ATLAS,-t.s/2,-t.s*.86,t.s,t.s);g.restore();
   }
   g.setTransform(1,0,0,1,0,0);
  }
  return o;
 }
 const id=(k,X,Y)=>k+":"+X+":"+Y;
 // The same plan serves the camp preview and the visible map. Keep it
 // between animation frames when only the wolves or water have moved.
 let plan=null,baker=null;
 const free=o=>{if(o.close)o.close();else o.width=0;};
 function layout({x,y,z,w,h,dpr}){
  if(plan&&plan.x===x&&plan.y===y&&plan.z===z&&plan.w===w&&plan.h===h&&plan.dpr===dpr)return plan;
  // The ground is soft by nature: two dots for a unit are enough for it, trees and walls get all of them.
  const s=z*dpr,k=keepLevel(plan?.k,z*Math.min(2,dpr)),W=spanOf(k),L=x-w/2/z,U=y-h/2/z,X0=Math.floor(L/W),Y0=Math.floor(U/W),X1=Math.floor((L+w/z)/W),Y1=Math.floor((U+h/z)/W);
  const px=v=>Math.round((v-L)*s),py=v=>Math.round((v-U)*s),want=[],M=baker?.9:.4,most=Math.ceil(SIZE*CELL/W)-1;
  // The pieces just outside the view are made last, before the finger gets there.
  for(let Y=Math.max(0,Math.floor(U/W-M));Y<=Math.min(most,Math.floor((U+h/z)/W+M));Y++)for(let X=Math.max(0,Math.floor(L/W-M));X<=Math.min(most,Math.floor((L+w/z)/W+M));X++)want.push([X,Y,Math.hypot((X+.5)*W-x,(Y+.5)*W-y),X>=X0&&X<=X1&&Y>=Y0&&Y<=Y1]);
  want.sort((a,b)=>b[3]-a[3]||a[2]-b[2]);
  // A rough picture of the whole neighbourhood comes first: it fills in for whatever is late.
  const far=Math.min(LEVELS.length-1,k+2),base=new Map(),visible=[],margin=[];
  for(const [X,Y,,seen] of want){
   (seen?visible:margin).push([k,X,Y]);
   if(seen&&far>k){
    const f=2**(far-k),tile=[far,Math.floor(X/f),Math.floor(Y/f)];
    base.set(id(...tile),tile);
   }
  }
  const list=[...base.values(),...visible,...margin];
  return plan={x,y,z,w,h,dpr,k,W,px,py,want,list};
 }
 const trim=list=>{if(kept.size>list.length+SPARE)for(const [key,e] of [...kept].sort((a,b)=>a[1].t-b[1].t).slice(0,kept.size-list.length-SPARE))if(e.t<turn){free(e.o);kept.delete(key);}};
 // A piece painted beside the game has come.
 function take(key,o){const was=kept.get(key);if(was)free(was.o);kept.set(key,{o,t:turn,born:was?-FADE:performance.now(),sure:true});if(plan)plan.complete=false;wake();}
 function hire(b){baker=b;job=null;plan=null;wake();}
 function prepare(view,now=()=>performance.now(),budget=BUDGET){
  if(left)return false;
  const start=now(),current=layout(view),{list}=current;
  if(current.complete)return false;
  turn++;
  for(const n of list){const e=kept.get(id(...n));if(e)e.t=turn;}
  // Somebody paints beside the game: only the order is given here, the pieces come by themselves.
  if(baker){const need=list.map(n=>id(...n)).filter(key=>{const e=kept.get(key);return !e||e.old;});baker.ask(need);trim(list);current.complete=!need.length;return !!need.length;}
  if(job&&!list.some(n=>id(...n)===job.key))job=null;
  do{
   if(!job){const next=list.find(n=>{const e=kept.get(id(...n));return !e||e.old;});if(!next)break;job={key:id(...next),run:grow(...next)};}
   const step=job.run.next();if(step.done){const was=kept.get(job.key);if(was)free(was.o);kept.set(job.key,{o:step.value,t:turn,born:was?-FADE:now()});job=null;}
  }while(now()-start<budget);
  trim(list);
  current.complete=!job&&list.every(n=>{const e=kept.get(id(...n));return e&&!e.old;});
  return !current.complete;
 }
 function draw(c,view,now=()=>performance.now(),budget=BUDGET){
  if(left)return false;
  const miss=prepare(view,now,budget),{k,W,px,py,want}=plan,time=now();let fading=false;
  c.save();c.imageSmoothingQuality="low";
  c.setTransform(1,0,0,1,0,0);
  for(const [X,Y,,seen] of want){
   const e=kept.get(id(k,X,Y));
   if(!seen)continue;
   const a=px(X*W),b=py(Y*W),aw=px((X+1)*W)-a,bh=py((Y+1)*W)-b;
   const age=e?(time-e.born)/FADE:0;
   if(age>=1){c.drawImage(e.o,a,b,aw,bh);continue;}
   // Until it is ready, pieces of another level stand in for it: finer ones if all four are there, else a rougher one,
   // else plain grass, never an empty square. The new piece then comes up softly over them.
   let found=false;const four=k?[0,1,2,3].map(i=>kept.get(id(k-1,2*X+i%2,2*Y+(i>>1)))):[];
   if(!four.length||four.includes(undefined))for(let up=1;k+up<LEVELS.length&&!found;up++){const f=2**up,P=kept.get(id(k+up,Math.floor(X/f),Math.floor(Y/f)));if(P){P.t=turn;const q=PIECE/f;c.drawImage(P.o,(X-Math.floor(X/f)*f)*q,(Y-Math.floor(Y/f)*f)*q,q,q,a,b,aw,bh);found=true;}}
   if(!found){
    if(four.includes(undefined)||!k){const r=aw/PIECE;c.save();c.setTransform(r,0,0,r,a-X*PIECE*r,b-Y*PIECE*r);c.fillStyle=sheet("land-grass",k).fill;c.fillRect?.(X*PIECE,Y*PIECE,PIECE,PIECE);c.restore();}
    for(let i=0;i<four.length;i++){const P=four[i];if(P){P.t=turn;const l=px((X+i%2/2)*W),t=py((Y+(i>>1)/2)*W);c.drawImage(P.o,l,t,px((X+(i%2+1)/2)*W)-l,py((Y+((i>>1)+1)/2)*W)-t);}}
   }
   if(e){fading=true;c.globalAlpha=Math.max(0,age);c.drawImage(e.o,a,b,aw,bh);c.globalAlpha=1;}
  }
  c.restore();
  return miss&&!baker||fading;
 }
 // A trodden yard for a lair or a place: soil that fades into the grass.
 let yard=null,plot=null;
 function patch(c,x,y,r,square=false){
  if(left)return;
  const make1=(h,far)=>{
   const o=make(256,h),g=o.getContext("2d"),im=g.createImageData(256,h);
   for(let j=0;j<h;j++)for(let i=0;i<256;i++){const q=far((i-128)/128,(j-h/2)/(h/2));im.data[(j*256+i)*4+3]=235*(1-step(.5,.92,q+(noise(i/14,j/11)-.5)*.42+(noise(i/5+9,j/4)-.5)*.16));}
   g.putImageData(im,0,0);g.globalCompositeOperation="source-in";g.fillStyle=sheet("land-soil",2).fill;g.fillRect(0,0,256,h);return o;
  };
  // A lair stands on its square of land.
  if(square){plot??=make1(256,(a,b)=>Math.max(Math.abs(a),Math.abs(b)));c.drawImage(plot,x-r,y-r,2*r,2*r);return;}
  yard??=make1(160,Math.hypot);
  c.drawImage(yard,x-r,y-r*.625,2*r,r*1.25);
 }
 // The mountains came later than the land: it is painted once more, with them in its water.
 const renew=()=>{for(const e of kept.values())e.old=!e.sure;job=null;plan=null;wake();};
 return {draw,prepare,patch,renew,grow,take,hire,forest:pic.forest,ready:()=>!left,kept:()=>kept.size};
}
// Cut pieces of the sheets, ready to draw. A browser keeps only so many big pictures unpacked, and a sheet
// it has dropped is unpacked again in every frame; the pieces in sight are few and stay. The oldest one goes first.
export function createPieces(doc,most=64){
 const kept=new Map();
 return (i,q)=>{let o=kept.get(q);if(o){if(kept.size>=most){kept.delete(q);kept.set(q,o);}return o;}
  if(kept.size>=most){const [old,gone]=kept.entries().next().value;kept.delete(old);gone.width=gone.height=0;}
  o=doc.createElement("canvas");o.width=q[2];o.height=q[3];o.getContext("2d").drawImage(i,q[0],q[1],q[2],q[3],0,0,q[2],q[3]);kept.set(q,o);return o;};
}
// The shadow of a picture: its own outline, laid on the ground away from the moon.
export function castShadow(doc,i,width){
 const W=96,q=i.naturalHeight/i.naturalWidth,small=doc.createElement("canvas");small.width=W*2;small.height=W;
 const g=small.getContext("2d");g.imageSmoothingQuality="high";g.setTransform(.5,0,-.36,.24,W*.5,W*.6);
 g.drawImage(i,0,-W*q,W,W*q);g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation="source-in";g.fillStyle="#050b12";g.fillRect(0,0,W*2,W);
 const o=doc.createElement("canvas");o.width=W;o.height=W/2;const f=o.getContext("2d");f.imageSmoothingQuality="high";
 // Several faint copies side by side are a blur every phone can do.
 f.globalAlpha=.2;for(const [a,b] of [[0,0],[1.5,0],[-1.5,0],[0,1],[0,-1],[2.5,1],[-2.5,-1],[1,-1.5],[-1,1.5]])f.drawImage(small,a,b,W,W/2);
 return {o,w:width*2,h:width};
}
