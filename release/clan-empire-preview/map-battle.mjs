import {STRIKE} from "./map-world.mjs";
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
const W=164,H=176,UNIT=.52,BEAT=1700;
// A tree in front of the fight is seen through for that minute.
export const hides=(n,p)=>p.fight&&Math.abs(p.x-n.x)<180&&n.y>p.y+40&&n.y<p.y+300;
const PAIRS=[{x:-88,y:66,a:2,d:6,o:.1},{x:2,y:96,a:0,d:4,o:.55},{x:92,y:68,a:2,d:4,o:.8}];
// 0 at rest, -1 swung back, 1 in full strike.
export function blow(f){return f<.28?-Math.sin(f/.28*Math.PI/2):f<.36?-1+2*(f-.28)/.08:f<.5?1:f<.7?1-(f-.5)/.2:0;}
function fighter(c,i,k,x,y,s,flip,lean){
 c.save();c.translate(x,y);if(flip)c.scale(-1,1);c.rotate(lean);
 c.fillStyle="#0006";c.beginPath();c.ellipse(0,-1,21,7,0,0,7);c.fill();
 c.drawImage(i,k*W,0,W,H,-W/2*s,-(H-4)*s,W*s,H*s);c.restore();
}
export function drawClash(c,i,p,stamp,calm){
 if(!i?.naturalWidth)return;
 for(const q of PAIRS){
  const f=calm?.4:(stamp/BEAT+q.o)%1,one=blow(f*2%1),mine=f<.5,a=mine?one:0,d=mine?0:one,hit=Math.max(0,one),x=p.x+q.x,y=p.y+q.y,bob=calm?0:Math.sin(stamp/170+q.o*9);
  const ax=x-15+a*11-(mine?0:hit*5),ay=y+7-a*4+(mine?0:hit*3),dx=x+19-d*11+(mine?hit*5:0),dy=y-8+d*4-(mine?hit*3:0);
  fighter(c,i,q.d+(d<-.15?1:0),dx,dy+bob*.6,UNIT,true,d*.1);
  fighter(c,i,q.a+(a>.1?1:0),ax,ay-bob*.6,UNIT,false,a*.1);
  if(calm)continue;
  const e=(f*2%1-.36)/.3;if(e<0||e>1)continue;
  // The swords meet: a flash, sparks and dust under the feet.
  const sx=x+3,sy=y-40;c.save();c.globalAlpha=(1-e)*.22;c.fillStyle="#b7a184";
  for(let n=0;n<4;n++){c.beginPath();c.ellipse(x+(n-1.5)*11*(1+e*.5),y+2-e*7,5+e*8,3+e*4,0,0,7);c.fill();}
  c.globalCompositeOperation="lighter";c.globalAlpha=1-e;
  const r=7+e*13,g=c.createRadialGradient(sx,sy,0,sx,sy,r);g.addColorStop(0,"#fff3c8");g.addColorStop(.3,"#ffb04a99");g.addColorStop(1,"#ff7a2000");c.fillStyle=g;c.fillRect(sx-r,sy-r,2*r,2*r);
  c.strokeStyle="#ffe2a0";c.lineWidth=1.4;c.lineCap="round";c.beginPath();
  for(let n=0;n<9;n++){const w=n*2.4+q.o*20+Math.floor(stamp/BEAT*2+q.o*2),l=5+(n*7%5)*3.4,k=l*e+3,u=Math.cos(w),v=Math.sin(w);c.moveTo(sx+u*k,sy+v*k+e*e*9);c.lineTo(sx+u*(k+4*(1-e)),sy+v*(k+4*(1-e))+e*e*9);}
  c.stroke();c.restore();
 }
}
// dome.webp: the glass and, beside it, the lit pattern for the wave of light.
const DW=304,DH=240,DR=140,FOOT=172,FLAT=Math.sin(20*Math.PI/180);
const RADIUS={den0:166,den1:180,den2:200,den3:250};
const grown=(since,now)=>{const k=Math.min(1,Math.max(0,(now-since)/900));return 1-(1-k)**3;};
// The far half of the ring lies behind the lair.
export function drawRing(c,p,stage,since,now){
 const k=grown(since,now),r=RADIUS[stage]*k;if(!k)return;c.save();c.lineCap="butt";
 for(const [w,s] of [[9,"#5a6bff40"],[2.5,"#b9ccffcc"]]){c.strokeStyle=s;c.lineWidth=w;c.beginPath();c.ellipse(p.x,p.y+6,r,r*FLAT,0,Math.PI,2*Math.PI);c.stroke();}
 c.restore();
}
export function drawDome(c,i,p,stage,since,now,stamp,wave){
 if(!i?.naturalWidth)return;
 const k=grown(since,now),s=RADIUS[stage]/DR*(.6+.4*k),x=p.x-DW/2*s,y=p.y+6-FOOT*s;if(!k)return;
 c.save();c.globalAlpha=k*(wave?.9+.1*Math.sin(stamp/900+p.x):.95);c.drawImage(i,0,0,DW,DH,x,y,DW*s,DH*s);
 if(wave){c.globalCompositeOperation="lighter";const at=DH-((stamp/14+p.x)%420),step=12;
  for(let v=0;v<DH;v+=step){const a=Math.exp(-(((v-at)/34)**2))*k*.8;if(a>.03){c.globalAlpha=a;c.drawImage(i,DW,v,DW,step,x,y+v*s,DW*s,step*s);}}}
 c.restore();
}
