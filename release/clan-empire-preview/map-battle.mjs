import {STRIKE} from "./map-world.mjs";
import {lookOf,spotOf,tallHome,wideHome} from "./map-homes.mjs";
// What a raid looks like on the map: the squads fight in front of the lair for
// as long as the raid is on the spot, then a dome of light closes over it.
// Only pictures: who wins, the wounds and the shield are decided by the server.
const raids=(p,list,now)=>list.map(q=>q.strike).filter(k=>k&&k.home===p.home&&k.there<=now);
export const underAttack=(p,list,now)=>raids(p,list,now).some(k=>now<k.leave);
// Until when the lair is safe, and since when the dome stands. A raid that has
// arrived protects at once, unless the owner has gone to war after it.
export function shieldOf(p,list,now){
 let until=p.shield??0,since=0;
 for(const k of raids(p,list,now))if(!(p.strike?.start>=k.there)){until=Math.max(until,k.there+STRIKE.shield);since=Math.max(since,k.leave);}
 return {until,since};
}
// clash.webp: attackers from behind, defenders from the front, each with the sword low and raised.
const W=164,H=176,UNIT=.72,BEAT=1700;
// A tree in front of the fight is seen through for that minute.
export const hides=(n,p)=>p.fight&&Math.abs(p.x-n.x)<180&&n.y>p.y+40&&n.y<p.y+300;
// 0 at rest, -1 swung back, 1 in full strike.
export function blow(f){return f<.28?-Math.sin(f/.28*Math.PI/2):f<.36?-1+2*(f-.28)/.08:f<.5?1:f<.7?1-(f-.5)/.2:0;}
function fighter(c,i,k,x,y,s,flip,lean){
 c.save();c.translate(x,y);if(flip)c.scale(-1,1);c.rotate(lean);
 c.fillStyle="#0006";c.beginPath();c.ellipse(0,-1,21,7,0,0,7);c.fill();
 c.drawImage(i,k*W,0,W,H,-W/2*s,-(H-4)*s,W*s,H*s);c.restore();
}
// The swords meet: a flash, sparks and dust under the feet.
function flash(c,x,y,e,o,stamp){
  const sx=x+3,sy=y-54;c.save();c.globalAlpha=(1-e)*.22;c.fillStyle="#b7a184";
  for(let n=0;n<4;n++){c.beginPath();c.ellipse(x+(n-1.5)*11*(1+e*.5),y+2-e*7,5+e*8,3+e*4,0,0,7);c.fill();}
  c.globalCompositeOperation="lighter";c.globalAlpha=1-e;
  const r=7+e*13,g=c.createRadialGradient(sx,sy,0,sx,sy,r);g.addColorStop(0,"#fff3c8");g.addColorStop(.3,"#ffb04a99");g.addColorStop(1,"#ff7a2000");c.fillStyle=g;c.fillRect(sx-r,sy-r,2*r,2*r);
  c.strokeStyle="#ffe2a0";c.lineWidth=1.4;c.lineCap="round";c.beginPath();
  for(let n=0;n<9;n++){const w=n*2.4+o*20+Math.floor(stamp/BEAT*2+o*2),l=5+(n*7%5)*3.4,k=l*e+3,u=Math.cos(w),v=Math.sin(w);c.moveTo(sx+u*k,sy+v*k+e*e*9);c.lineTo(sx+u*(k+4*(1-e)),sy+v*(k+4*(1-e))+e*e*9);}
  c.stroke();c.restore();
}
// A squad in a fight at a place or with the boss: the wolves strike up the hill, one after another.
export function drawAssault(c,i,q,stamp,calm){
 if(!i?.naturalWidth)return;
 const o=q.i*.37%1,f=calm?.1:(stamp/(BEAT*.8)+o)%1,a=calm?0:blow(f),flip=q.dx<0,s=flip?-1:1;
 fighter(c,i,(q.i%2?2:0)+(a>.1?1:0),q.x+s*a*11,q.y-a*6,UNIT,flip,a*.1);
 const e=(f-.36)/.3;if(!calm&&e>=0&&e<=1)flash(c,q.x+s*26,q.y-8,e,o,stamp);
}
// blaze.webp: ten moments of a flame and a puff of smoke. A robbed lair burns for an hour;
// where the flames stand on every look of a lair: x, y of its scene and the scale.
const BLAZE=[null,[[-.36,-.5,.55],[.56,-.2,.42],[.5,-.62,.45]],[[-.1,-.82,.62],[.62,-.4,.42],[-.8,-.4,.4],[.3,.02,.36]],[[0,-.95,.66],[-.6,-.25,.42],[.93,-1.3,.46],[-.91,-.3,.42],[.55,-.2,.38]],[[0,-1.05,.66],[-.86,-1.15,.44],[.3,-.8,.5],[.56,-.2,.4],[-.55,-.2,.38],[.86,-.35,.4]],[[0,-1.25,.6],[-.88,-1.3,.46],[.44,-1.7,.42],[.6,-.7,.4],[-.4,-.35,.38],[.88,-.5,.4]],[[0,-1.3,.6],[-.88,-1.45,.46],[.4,-1.85,.42],[.62,-.75,.4],[-.4,-.4,.38],[.88,-.55,.4]]],FW=128,FH=160,FRAMES=10;
// left: 1 while it burns, down to 0 while the rain puts it out.
export function drawBlaze(c,i,p,stamp,calm,left=1){
 if(!i?.naturalWidth)return;
 const at=calm?0:stamp,spots=BLAZE[lookOf(p.level)].map(([x,y,s])=>[...spotOf(p.level,[x,y]),s]),y0=p.y;c.save();
 spots.forEach(([x,y,s],n)=>{
  if(n%2&&n>2)return;
  for(let k=0;k<4;k++){const u=(at/5200+k/4+n*.137)%1,r=(46+92*u)*(.7+s);c.globalAlpha=Math.min(1,u*5)*(1-u*u)*.95;c.drawImage(i,FRAMES*FW,0,FH,FH,p.x+x-r/2+u*34+Math.sin(u*5+n)*7,y0+y-60*s-r/2-u*150,r,r);}
 });
 c.globalCompositeOperation="lighter";
 for(const [n,[x,y,s]] of spots.entries()){const r=95*s*(1+.08*Math.sin(at/130+n*2)),g=c.createRadialGradient(p.x+x,y0+y-20*s,0,p.x+x,y0+y-20*s,r);c.globalAlpha=left;g.addColorStop(0,"#ff8a2c70");g.addColorStop(1,"#ff5a1000");c.fillStyle=g;c.fillRect(p.x+x-r,y0+y-20*s-r,2*r,2*r);}
 c.globalCompositeOperation="source-over";
 for(const [n,[x,y,s]] of spots.entries()){
  // Two moments melt into each other, so the flame never jumps.
  const f=at/85+n*3.7,a=Math.floor(f)%FRAMES,m=f%1,k=s*left,flip=n%2?-1:1;
  for(const [q,o] of [[a,1],[(a+1)%FRAMES,m]]){c.save();c.globalAlpha=o*Math.min(1,left*2);c.translate(p.x+x,y0+y+4);c.scale(flip,1);c.drawImage(i,q*FW,0,FW,FH,-FW/2*k,-FH*k,FW*k,FH*k);c.restore();}
 }
 if(!calm){c.globalCompositeOperation="lighter";c.fillStyle="#ffc070";for(let n=0;n<14;n++){const q=spots[n%spots.length],u=(at/2300+n*.373)%1;c.globalAlpha=(1-u)*left;c.beginPath();c.arc(p.x+q[0]+Math.sin(u*7+n*2)*16+u*22,y0+q[1]-30*q[2]-u*120,1.5,0,7);c.fill();}}
 c.restore();
}
// The bought rain, k from 0 to 1: it falls on this lair only.
export function drawRain(c,p,stamp,k){
 const r=roundOf(p)*.85,a=Math.min(1,k*6)*Math.min(1,(1-k)*4);c.save();c.strokeStyle="#b9d2ff";c.lineWidth=1.6;c.globalAlpha=a*.6;c.beginPath();
 for(let n=0;n<90;n++){const x=((n*.618)%1*2-1)*r,u=(stamp/420+n*.271)%1,y=-250+u*(270+Math.sqrt(1-(x/r)**2)*r*FLAT);c.moveTo(p.x+x+4,p.y+y);c.lineTo(p.x+x,p.y+y+17);}
 c.stroke();c.restore();
}
// dome.webp: the glass and, beside it, the lit pattern for the wave of light.
const DW=304,DH=240,DR=140,FOOT=172,FLAT=Math.sin(20*Math.PI/180);
// The dome holds the whole land of the lair and rises over its highest tower.
const roundOf=p=>Math.max(158,wideHome(p.level)*.62),riseOf=p=>Math.max(1,(tallHome(p.level)+(p.level>5?125:75))/(roundOf(p)*FOOT/DR));
const grown=(since,now)=>{const k=Math.min(1,Math.max(0,(now-since)/900));return 1-(1-k)**3;};
// The far half of the ring lies behind the lair.
export function drawRing(c,p,since,now,stamp){
 const k=grown(since,now),r=roundOf(p)*k;if(!k)return;c.save();c.lineCap="butt";
 for(const [w,s] of [[9,"#5a6bff40"],[2.5,"#b9ccffcc"]]){c.strokeStyle=s;c.lineWidth=w;c.beginPath();c.ellipse(p.x,p.y+6,r,r*FLAT,0,Math.PI,2*Math.PI);c.stroke();}
 c.restore();if(stamp!==null)runes(c,p,k,stamp,false);
}
export function drawDome(c,i,p,since,now,stamp,wave,signs=wave){
 if(!i?.naturalWidth)return;
 const k=grown(since,now),s=roundOf(p)/DR*(.6+.4*k),x=p.x-DW/2*s,y=-FOOT*s;if(!k)return;
 c.save();c.translate(0,p.y+6);c.scale(1,riseOf(p));c.globalAlpha=k*(wave?.9+.1*Math.sin(stamp/900+p.x):.95);c.drawImage(i,0,0,DW,DH,x,y,DW*s,DH*s);
 if(wave){c.globalCompositeOperation="lighter";const at=DH-((stamp/14+p.x)%420),step=12;
  for(let v=0;v<DH;v+=step){const a=Math.exp(-(((v-at)/34)**2))*k*.8;if(a>.03){c.globalAlpha=a;c.drawImage(i,DW,v,DW,step,x,y+v*s,DW*s,step*s);}}}
 c.restore();if(signs)runes(c,p,k,stamp,true);
}
// Runes go slowly around the dome: the far ones behind the lair, the near ones before it.
const RUNES=[[[0,-1,0,1],[0,-1,.6,-.5],[0,-.3,.6,.2]],[[0,-1,0,1],[-.6,-.6,0,0],[.6,-.6,0,0]],[[-.5,-1,-.5,1],[.5,-1,.5,1],[-.5,-.4,.5,.4]],[[0,-1,0,1],[0,-1,.6,-.4],[.6,-.4,0,.1],[0,.1,.6,1]],[[-.5,.8,0,-.9],[0,-.9,.5,.8],[-.5,-.3,.5,-.3]],[[0,-1,0,1],[-.6,.4,.6,-.4],[-.6,-.4,.6,.4]]],AROUND=12;
export const runeAt=(n,stamp)=>(n/AROUND+stamp/64000)%1*2*Math.PI;
function runes(c,p,k,stamp,front){
 const r=roundOf(p)*.99*k,up=tallHome(p.level)*.3+24;c.save();c.globalCompositeOperation="lighter";c.lineCap="round";
 for(let n=0;n<AROUND;n++){
  const a=runeAt(n,stamp),v=Math.sin(a);if(v>=0!==front)continue;
  const x=p.x+Math.cos(a)*r*.96,y=p.y+6-up+v*r*FLAT,w=8*Math.max(.18,Math.abs(v)),h=9;
  c.beginPath();for(const [x0,y0,x1,y1] of RUNES[n%6]){c.moveTo(x+x0*w,y+y0*h);c.lineTo(x+x1*w,y+y1*h);}
  const bright=(front?.55:.22)*(.8+.2*Math.sin(stamp/700+n*2));
  for(const [s,o,color] of [[7,.28,"#4d8dff"],[2,1,"#cfe6ff"]]){c.globalAlpha=bright*o*k;c.lineWidth=s;c.strokeStyle=color;c.stroke();}
 }
 c.restore();
}
// While the squads fight before the gate the lair glows red, sparks fly from the walls and smoke rises.
export function drawAlarm(c,i,p,stamp,calm){
 const t=calm?.6:.5+.5*Math.sin(stamp/260),R=wideHome(p.level)*.95,g=c.createRadialGradient(p.x,p.y,10,p.x,p.y,R);c.save();
 g.addColorStop(0,"#ff2a16");g.addColorStop(.55,"#ff2a1660");g.addColorStop(1,"#ff2a1600");c.globalCompositeOperation="lighter";c.globalAlpha=.22+.3*t;c.fillStyle=g;c.translate(0,p.y*.42);c.scale(1,.58);c.fillRect(p.x-R,p.y-R,2*R,2*R);c.restore();
}
export function drawSiege(c,i,p,stamp,calm){
 const at=calm?0:stamp,spots=BLAZE[lookOf(p.level)].slice(0,3).map(([x,y])=>spotOf(p.level,[x,y]));c.save();
 if(i?.naturalWidth)spots.forEach(([x,y],n)=>{for(let k=0;k<3;k++){const u=(at/4600+k/3+n*.21)%1,r=30+70*u;c.globalAlpha=Math.min(1,u*5)*(1-u)*.6;c.drawImage(i,FRAMES*FW,0,FH,FH,p.x+x-r/2+u*26,p.y+y-r/2-u*100,r,r);}});
 c.globalCompositeOperation="lighter";c.fillStyle="#ffb35c";if(!calm)for(let n=0;n<18;n++){const q=spots[n%spots.length],u=(at/1300+n*.373)%1;c.globalAlpha=1-u;c.fillRect(p.x+q[0]+Math.cos(n*2.4)*44*u,p.y+q[1]-Math.sin(n*1.7)*20*u-26*u+60*u*u,1.8,1.8);}
 c.restore();
}
// The server has refused an attack because of the shield: a blue wave runs over the glass from the
// place of the blow, the runes flare and sparks fly back. k from 0 to 1.
export function drawReflect(c,i,p,k,stamp,few){
 if(k<=0||k>=1)return;
 const r=roundOf(p),top=riseOf(p)*r*FOOT/DR*.86,a=Math.min(1,k*12)*(1-k)**.7,hx=p.x+r*.18,hy=p.y-top*.16;c.save();
 // Only over the glass of the dome.
 c.beginPath();c.ellipse(p.x,p.y+6,r,top,0,Math.PI,2*Math.PI);c.ellipse(p.x,p.y+6,r,r*FLAT,0,0,Math.PI);c.save();c.clip();c.globalCompositeOperation="lighter";
 const g=c.createRadialGradient(hx,hy,0,hx,hy,r*1.1);g.addColorStop(0,"#bfe0ff");g.addColorStop(.4,"#4d8dff66");g.addColorStop(1,"#2a5cff00");c.globalAlpha=a*.55;c.fillStyle=g;c.fillRect(p.x-r,p.y-top,2*r,top+r);
 for(let n=0;n<(few?2:4);n++){const u=k*1.5-n*.13;if(u<=0||u>=1.2)continue;const R=r*2.2*u;for(const [w,o,color] of [[16,.25,"#4d8dff"],[4,.9,"#d8ebff"]]){c.globalAlpha=a*o*(1-n*.2);c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.ellipse(hx,hy,R,R*.9,0,0,7);c.stroke();}}
 c.restore();c.globalCompositeOperation="lighter";
 const f=c.createRadialGradient(hx,hy,0,hx,hy,46*(1+k));f.addColorStop(0,"#fff");f.addColorStop(.3,"#9cc8ff");f.addColorStop(1,"#4d8dff00");c.globalAlpha=Math.max(0,1-k*3.2);c.fillStyle=f;c.fillRect(hx-90,hy-90,180,180);
 c.strokeStyle="#d8ebff";c.lineWidth=1.6;c.lineCap="round";c.globalAlpha=a;c.beginPath();for(let n=0;n<(few?6:16);n++){const w=n*2.399,v=60+(n*37%50),d=v*Math.min(1,k*2.2),x=hx+Math.cos(w)*d,y=hy+Math.sin(w)*d*.7+k*k*60;c.moveTo(x,y);c.lineTo(x+Math.cos(w)*8*(1-k),y+Math.sin(w)*6*(1-k));}c.stroke();
 c.restore();for(let n=0;n<3;n++)if(a>.25*n)runes(c,p,1,stamp,true);
}
