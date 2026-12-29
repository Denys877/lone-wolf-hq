// The palace in the middle of the map, its banners and the fence of its yard.
import {PALACE} from "./map-world.mjs";
// palace-crown.webp: the building stands on the ground at BASE and is FOOT wide there.
// The cloth of its four banners lies in the free corner of the sheet as plain shades:
// [left, top, width, height] and the place where it hangs.
const SHEET=[1424,1298],FOOT=[41,1243],BASE=1218,TIP=[670,12],CLOTH=[[4,4,48,142,178,668],[56,4,54,154,450,684],[114,4,54,164,764,690],[172,4,52,140,996,700]];
const K=PALACE.wide*128/(FOOT[1]-FOOT[0]),at=(x,y)=>({x:20+(x-(FOOT[0]+FOOT[1])/2)*K,y:230+(y-BASE)*K});
// Where the picture lies around the point of the palace on the map, and where the flag stands.
export const picture=Object.freeze({...at(0,0),w:SHEET[0]*K,h:SHEET[1]*K,tip:at(...TIP),px:1/K});
// The banner on the great dome: x, y is the foot of the pole, h its height. The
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
// The pieces of the fence in fence.webp, 2.5 pixels for one unit of the map:
// left, top, width, height, half of the width and how far it reaches above the ground.
const PIECES={pier:[0,0,460,495,92,150],gate:[462,0,480,450,96,150],side:[944,0,170,490,34,122],rail:[0,499,420,245,84,72],post:[422,499,310,330,62,98]};
export function drawFence(c,sheet,{k,x,y,w}){
 const [sx,sy,sw,sh,half,up]=PIECES[k],s=w?w/136:1;c.drawImage(sheet,sx,sy,sw,sh,x-half*s,y-up,2*half*s,sh/2.5);
}
// Loaded once, the first time the middle of the map comes near the screen. The banners
// are dyed when the palace changes hands, and small copies are kept for far zooms.
export function createPalace({doc,load}){
 let sheet=null,dyed=null,copies=[];
 const make=(w,h)=>{const o=doc.createElement("canvas");o.width=w;o.height=h;return o;};
 function dress(color){
  const o=copies[0]??make(...SHEET),g=o.getContext("2d");g.clearRect(0,0,...SHEET);g.drawImage(sheet,0,0);
  for(const [x,y,w,h,X,Y] of CLOTH){
   if(color){const q=make(w,h),k=q.getContext("2d");k.fillStyle=color;k.fillRect(0,0,w,h);k.globalCompositeOperation="multiply";k.drawImage(sheet,x,y,w,h,0,0,w,h);k.globalCompositeOperation="destination-in";k.drawImage(sheet,x,y,w,h,0,0,w,h);g.drawImage(q,X,Y);}
  }
  g.clearRect(0,0,230,175);copies=[o];dyed=color;
  for(let i=1;i<3;i++){const p=copies[i-1],n=make(Math.ceil(p.width/2),Math.ceil(p.height/2)),c=n.getContext("2d");c.imageSmoothingQuality="high";c.drawImage(p,0,0,n.width,n.height);copies.push(n);}
 }
 return {
  // px: screen pixels for one unit of the map; color: of the clan inside, null for nobody.
  draw(c,p,px,color){
   sheet??=load("palace-crown");if(!sheet.naturalWidth)return false;
   if(!copies.length||dyed!==color)dress(color);
   const k=px*2<picture.px?px*4<picture.px?2:1:0;c.drawImage(copies[k],p.x+picture.x,p.y+picture.y,picture.w,picture.h);return true;
  },
  flag(c,p,color,crest,stamp){drawFlag(c,p.x+picture.tip.x,p.y+picture.tip.y,112,color,crest,stamp);}
 };
}
