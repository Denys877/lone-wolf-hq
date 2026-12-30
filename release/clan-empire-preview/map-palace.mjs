// The palace in the middle of the map and its banners.
import {castle} from "./map-ground.mjs";
// palace-keep.webp: the walls reach from WALL[0] to WALL[1], the road ends at the
// foot of the rock, at ROAD, TIP is the highest spire. palace-cloth.webp is a sheet of the same size with
// nothing but the banners in plain shades, to be dyed for the clan that holds the palace, dark red for nobody.
const SHEET=[1261,933],WALL=[60,1210],ROAD=850,TIP=[641,13],LINEN="#6b171c";
const K=(castle.x1-castle.x0)/(WALL[1]-WALL[0]),at=(x,y)=>({x:castle.x0+(x-WALL[0])*K,y:castle.y1+(y-ROAD)*K});
// Where the picture lies on the map, and where the flag stands.
export const picture=Object.freeze({...at(0,0),w:SHEET[0]*K,h:SHEET[1]*K,tip:at(...TIP),px:1/K});
// The banner on the highest spire: x, y is the foot of the pole, h its height. The
// cloth takes the colour of the clan that holds the palace, plain linen for nobody.
export function drawFlag(c,x,y,h,color,crest,stamp){
 const w=h*.98,t=h*.52,top=y-h*.96,wave=u=>Math.sin(u*7.2-stamp/310)*h*.045*Math.min(1,u*2.2)+u*u*h*.05;
 c.save();c.lineCap="round";c.strokeStyle="#1a1210";c.lineWidth=h*.05;c.beginPath();c.moveTo(x,y);c.lineTo(x,top-h*.03);c.stroke();c.strokeStyle="#c9974a";c.lineWidth=h*.022;c.stroke();
 const edge=(dy,back)=>{for(let i=0;i<=20;i++){const u=(back?20-i:i)/20;c.lineTo(x+u*w,top+wave(u)+dy);}};
 c.beginPath();edge(0);c.lineTo(x+w*.84,top+t/2+wave(.84));edge(t,true);c.closePath();c.fillStyle=color;c.fill();c.save();c.clip();
 // Folds run through the cloth: lit where it turns to the light, dark behind.
 const f=c.createLinearGradient(x,0,x+w,0);for(let i=0;i<=24;i++){const u=i/24,k=Math.cos(u*7.2-stamp/310)*Math.min(1,u*2.2+.25);f.addColorStop(u,k>0?`rgba(8,4,14,${(.55*k).toFixed(3)})`:`rgba(255,226,170,${(-.16*k).toFixed(3)})`);}
 c.fillStyle=f;c.fillRect(x,top-h*.2,w,t+h*.4);
 const g=c.createLinearGradient(0,top,0,top+t);g.addColorStop(0,"#ffffff12");g.addColorStop(1,"#0a061066");c.fillStyle=g;c.fillRect(x,top-h*.2,w,t+h*.4);
 c.restore();c.strokeStyle="#d9b061";c.lineWidth=h*.018;c.stroke();if(crest)crest(x+w*.42,top+t*.14+wave(.42),t*.7);
 c.fillStyle="#e2b04a";c.beginPath();c.arc(x,top-h*.05,h*.04,0,7);c.fill();c.restore();
}
// Loaded once, the first time the middle of the map comes near the screen. The banners
// are dyed when the palace changes hands, and small copies are kept for far zooms.
export function createPalace({doc,load}){
 let sheet=null,cloth=null,dyed=null,copies=[];
 const make=(w,h)=>{const o=doc.createElement("canvas");o.width=w;o.height=h;return o;};
 function dress(color){
  const o=copies[0]??make(...SHEET),g=o.getContext("2d");g.clearRect(0,0,...SHEET);g.drawImage(sheet,0,0);
  if(color){const q=make(...SHEET),k=q.getContext("2d");k.fillStyle=color;k.fillRect(0,0,...SHEET);k.globalCompositeOperation="multiply";k.drawImage(cloth,0,0);k.globalCompositeOperation="destination-in";k.drawImage(cloth,0,0);g.drawImage(q,0,0);q.width=q.height=0;}
  copies=[o];dyed=color;
  for(let i=1;i<3;i++){const p=copies[i-1],n=make(Math.ceil(p.width/2),Math.ceil(p.height/2)),c=n.getContext("2d");c.imageSmoothingQuality="high";c.drawImage(p,0,0,n.width,n.height);copies.push(n);}
 }
 return {
  // px: screen pixels for one unit of the map; color: of the clan inside, null for nobody.
  draw(c,px,color){
   sheet??=load("palace-keep");cloth??=load("palace-cloth");if(!sheet.naturalWidth)return false;
   const worn=cloth.naturalWidth?color??LINEN:null;if(!copies.length||dyed!==worn)dress(worn);
   const k=px*2<picture.px?px*4<picture.px?2:1:0;c.drawImage(copies[k],picture.x,picture.y,picture.w,picture.h);return true;
  },
  flag(c,color,crest,stamp){drawFlag(c,picture.tip.x,picture.tip.y,112,color,crest,stamp);}
 };
}
