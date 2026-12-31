import {createPieces,castShadow} from "./map-land.mjs";
import {depthAt} from "./map-water.mjs";
import {drawMist,drawSparks} from "./map-weather.mjs";
// The places of the map: a mine, a sawmill, ruins, a treasury, a den. Eight looks of each,
// two for every level; the pictures are made by docs/clan-empire/places.*.
// A small sheet shows all of them from afar, a big one per level is fetched when the
// player comes near. The light of torches and runes is a layer of its own: it flickers,
// and goes out in a place that is empty.
// Every piece: x, y, width and height on the sheet, then where it lies from the foot of the place.
export const CELLS=[{v4:[0,0,203,173,-100,-135],w4:[205,0,220,166,-107,-128],m4:[427,0,208,160,-104,-120],w3:[637,0,204,154,-99,-118],b4:[843,0,202,153,-99,-116],m3:[0,175,199,149,-99,-109],r4:[201,175,210,146,-107,-109],b3:[413,175,199,140,-99,-104],w2:[614,175,187,135,-94,-101],r3:[803,175,202,134,-99,-98],v3:[0,326,200,131,-100,-93],m2:[202,326,188,130,-94,-90],b2:[392,326,188,128,-94,-94],w1:[582,326,179,125,-91,-93],m1:[763,326,183,123,-94,-83],b1:[0,459,186,118,-92,-86],r2:[188,459,199,118,-96,-84],r1:[389,459,199,110,-96,-78]},{wood:[0,0,426,298,-216,-222],mine:[428,0,437,292,-224,-196],beast:[867,0,441,280,-218,-204],ruins:[0,300,475,262,-229,-186],"mine+":[477,300,194,139,-183,-183],"wood+":[673,300,161,136,-191,-199],wolf:[836,300,150,135,0,0],"ruins+":[988,300,196,127,-197,-181],"beast+":[1186,300,164,107,-175,-141],wheel:[0,564,768,101,70,-94],cart:[770,564,82,82,-41,-68],saw:[854,564,414,32,-23,-54]},{wood:[0,0,449,320,-225,-239],mine:[451,0,449,310,-225,-214],beast:[902,0,449,305,-225,-224],ruins:[0,322,475,281,-229,-200],"mine+":[477,322,217,153,-221,-213],"wood+":[696,322,177,143,-167,-207],"ruins+":[875,322,200,136,-197,-193],wheel:[0,605,786,135,76,-126],wolf:[788,605,150,135,0,0],"beast+":[940,605,175,118,-175,-157],cart:[1117,605,82,82,-41,-68],saw:[0,742,630,75,-25,-78]},{wood:[0,0,476,367,-238,-281],mine:[478,0,476,355,-238,-259],beast:[956,0,476,333,-238,-247],ruins:[0,369,484,319,-238,-233],vault:[486,369,476,312,-238,-221],"mine+":[964,369,224,175,-221,-257],wheel:[0,690,948,175,95,-162],"wood+":[950,690,235,168,-223,-251],"vault+":[1187,690,235,155,-235,-219],"ruins+":[0,867,199,154,-197,-225],"beast+":[201,867,200,138,-223,-191],wolf:[403,867,150,135,0,0],cart:[555,867,82,85,-41,-71],saw:[639,867,702,84,-19,-104]},{vault:[0,0,487,412,-240,-322],wood:[489,0,502,397,-255,-306],mine:[993,0,495,382,-248,-286],beast:[0,414,487,366,-240,-277],ruins:[489,414,503,347,-256,-258],wheel:[0,782,1062,202,95,-186],"vault+":[1064,782,241,197,-235,-303],"mine+":[0,986,247,190,-247,-285],"wood+":[249,986,260,176,-255,-265],"ruins+":[511,986,214,168,-215,-251],"beast+":[727,986,233,155,-225,-223],wolf:[962,986,150,135,0,0],saw:[0,1178,750,96,-26,-112],cart:[752,1178,82,85,-41,-71]},{m4:[0,0,208,160,-104,-120],b4:[210,0,202,153,-103,-116],m3:[414,0,199,149,-100,-109],r4:[615,0,210,146,-103,-109],v4:[827,0,204,145,-103,-107],w4:[0,162,220,141,-113,-103],b3:[222,162,199,140,-100,-104],r3:[423,162,202,134,-103,-98],v3:[627,162,200,132,-100,-93],m2:[829,162,188,130,-94,-90],w3:[0,305,204,130,-105,-94],b2:[206,305,188,128,-94,-94],m1:[396,305,183,123,-89,-83],b1:[581,305,193,118,-94,-86],r2:[776,305,199,118,-103,-84],w2:[0,437,187,113,-93,-79],r1:[189,437,199,110,-103,-78],w1:[390,437,178,107,-87,-75]},{mine:[0,0,437,292,-213,-196],beast:[439,0,460,280,-223,-204],ruins:[901,0,475,263,-246,-186],wood:[0,294,425,253,-209,-177],"mine+":[427,294,201,144,-211,-195],wolf:[630,294,150,135,0,0],"ruins+":[782,294,223,128,-225,-183],"wood+":[1007,294,162,119,-133,-165],"beast+":[1171,294,168,108,-173,-143],wheel:[0,549,636,103,-173,-96],cart:[638,549,82,82,-41,-68],saw:[722,549,648,36,-71,-54]},{mine:[0,0,449,310,-224,-214],beast:[451,0,449,305,-224,-224],ruins:[902,0,475,282,-246,-201],wood:[0,312,449,268,-224,-187],"mine+":[451,312,218,153,-213,-213],"beast+":[671,312,169,151,-169,-223],"ruins+":[842,312,203,138,-201,-197],wolf:[1047,312,150,135,0,0],wheel:[0,582,780,134,-207,-125],"wood+":[782,582,180,129,-187,-179],cart:[964,582,82,82,-41,-68],saw:[0,718,720,65,-80,-68]},{mine:[0,0,476,355,-238,-259],beast:[478,0,476,333,-238,-247],ruins:[956,0,484,320,-246,-234],vault:[0,357,476,314,-238,-221],wood:[478,357,476,310,-238,-224],"mine+":[956,357,227,175,-227,-257],wheel:[0,673,948,173,-253,-161],"beast+":[950,673,225,166,-223,-247],"vault+":[1177,673,234,155,-233,-219],"ruins+":[0,848,228,154,-227,-227],"wood+":[230,848,239,151,-247,-217],wolf:[471,848,150,135,0,0],cart:[623,848,82,85,-41,-71],saw:[0,1004,798,81,-99,-101]},{mine:[0,0,495,382,-248,-286],beast:[497,0,485,365,-247,-277],ruins:[984,0,503,348,-247,-259],vault:[0,384,488,345,-247,-254],wood:[490,384,503,336,-247,-245],wheel:[0,731,1056,200,-272,-184],"mine+":[1058,731,247,189,-247,-283],"beast+":[0,933,232,182,-233,-277],"vault+":[234,933,241,171,-243,-251],"ruins+":[477,933,213,169,-215,-253],"wood+":[692,933,260,163,-265,-239],wolf:[954,933,150,135,0,0],saw:[0,1117,840,91,-99,-107],cart:[842,1117,82,85,-41,-71]}];
export const MARKS={mine1:{mouth:[[0,-1],[-25,-1],[25,-49]],rail:[[0,-3],[18,47]],fire:[[23,-27]]},wood1:{saw:[[2,-15]]},ruins1:{},beast1:{mouth:[[0,3],[-31,3],[31,-38]]},mine2:{mouth:[[0,-1],[-27,-1],[27,-52]],rail:[[0,-3],[18,47]],fire:[[-47,-30],[47,-30]]},wood2:{saw:[[2,-14]]},ruins2:{},beast2:{mouth:[[0,3],[-36,3],[36,-46]]},mine3:{mouth:[[0,-1],[-30,-1],[30,-58]],rail:[[0,-3],[18,47]],fire:[[-49,-30],[49,-30]]},wood3:{saw:[[7,-24]]},ruins3:{},vault3:{fire:[[-66,-10],[66,-10]]},beast3:{mouth:[[0,3],[-43,3],[43,-55]],fire:[[-75,-3]]},mine4:{mouth:[[0,-1],[-34,-1],[34,-67]],rail:[[0,-3],[18,47]],fire:[[-54,-30],[54,-30],[-98,-73],[98,-73],[-34,15],[59,14]]},wood4:{saw:[[5,-23]],smoke:[[-82,-124]]},ruins4:{},vault4:{fire:[[-82,-10],[82,-10]]},beast4:{mouth:[[0,3],[-50,3],[50,-67]],fire:[[-75,-3],[-57,5],[57,5]]},mine1b:{mouth:[[0,-1],[25,-1],[-25,-49]],rail:[[0,-3],[-18,47]],fire:[[-23,-27]]},wood1b:{saw:[[-2,-15]]},ruins1b:{},beast1b:{mouth:[[0,3],[31,3],[-31,-38]]},mine2b:{mouth:[[0,-1],[27,-1],[-27,-52]],rail:[[0,-3],[-18,47]],fire:[[47,-30],[-47,-30]]},wood2b:{saw:[[-2,-14]]},ruins2b:{},beast2b:{mouth:[[0,3],[36,3],[-36,-46]]},mine3b:{mouth:[[0,-1],[30,-1],[-30,-58]],rail:[[0,-3],[-18,47]],fire:[[49,-30],[-49,-30]]},wood3b:{saw:[[-7,-24]]},ruins3b:{},vault3b:{fire:[[66,-10],[-66,-10]]},beast3b:{mouth:[[0,3],[43,3],[-43,-55]],fire:[[75,-3]]},mine4b:{mouth:[[0,-1],[34,-1],[-34,-67]],rail:[[0,-3],[-18,47]],fire:[[54,-30],[-54,-30],[98,-73],[-98,-73],[34,15],[-59,14]]},wood4b:{saw:[[-5,-23]],smoke:[[82,-124]]},ruins4b:{},vault4b:{fire:[[82,-10],[-82,-10]]},beast4b:{mouth:[[0,3],[50,3],[-50,-67]],fire:[[75,-3],[57,5],[-57,5]]}};
const FAR=114/92,NEAR=114/220,FEET=2;
const noise=(n,t)=>.5+.3*Math.sin(t*1.7+n*2.1)+.2*Math.sin(t*4.3+n);
// Close to a bank there is less room; nothing else about the place changes.
const rooms=new Map();
export function roomOf(p){let k=rooms.get(p.cell);if(k===undefined){k=[[-118,0],[118,0],[-86,-46],[86,-46],[-70,40],[70,40]].some(([x,y])=>depthAt(p.x+x,p.y+y)>0)?.8:1;if(rooms.size>4000)rooms.clear();rooms.set(p.cell,k);}return k;}
// Two looks of every place; which one stands here is settled by the cell alone.
export const altOf=p=>Math.imul(p.cell+7,2654435761)>>>31;
export const wideOf=p=>{const q=CELLS[5*altOf(p)][p.kind[0]+p.level];return q[2]*FAR*roomOf(p);};
export function createPlaces({doc,load}){
 const pic=[],shades=new Map();load("places",i=>{pic[0]=i;});load("places-b",i=>{pic[5]=i;});
 const near=l=>{if(pic[l]===undefined){pic[l]=null;load("places-"+(l>5?l-5+"b":l),i=>{pic[l]=i;});}return pic[l];};
 const cut=createPieces(doc),cell=(c,i,q,k,part=0,parts=1,two=1)=>{const w=q[2]/parts;c.drawImage(cut(i,q),part*w,0,w,q[3],q[4]*k,q[5]*k,w*k*two,q[3]*k*two);};
 function shadow(c,p){
  const a=5*altOf(p);if(!pic[a])return;const id=p.kind[0]+p.level,q=CELLS[a][id];let s=shades.get(a+id);
  if(!s){const o=doc.createElement("canvas");o.width=o.naturalWidth=q[2];o.height=o.naturalHeight=q[3];o.getContext("2d").drawImage(pic[a],q[0],q[1],q[2],q[3],0,0,q[2],q[3]);s=castShadow(doc,o,q[2]*FAR);shades.set(a+id,s);}
  // Twice, a step apart: dark under the walls, soft at the end.
  const k=roomOf(p),y=p.y+FEET+(q[5]+q[3])*FAR*k;c.drawImage(s.o,p.x-s.w*k*.5,y-s.h*k*.62,s.w*k,s.h*k);c.drawImage(s.o,p.x-s.w*k*.45,y-s.h*k*.6,s.w*k,s.h*k);
 }
 // The chosen place: a golden ring of light around its foot.
 function ring(c,p){const r=wideOf(p)*.54;c.save();for(const [w,a] of [[22,.12],[11,.22],[3.5,1]]){c.globalAlpha=a;c.strokeStyle="#ffd977";c.lineWidth=w;c.beginPath();c.ellipse(p.x,p.y+6,r,r*.44,0,0,7);c.stroke();}c.restore();}
 const puff=(c,x,y,r,a,color)=>{c.globalAlpha=a;c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill();};
 function eyes(c,x,y,gap,r,shut){
  if(shut)return;gap=Math.abs(gap);r=Math.abs(r);for(const e of [-1,1]){c.globalAlpha=.3;c.fillStyle="#ff7a1e";c.beginPath();c.ellipse(x+e*gap,y,r*2.4,r*1.9,0,0,7);c.fill();c.globalAlpha=1;c.fillStyle="#ffd24a";c.beginPath();c.ellipse(x+e*gap,y,r*1.25,r*.7,e*.3,0,7);c.fill();}
 }
 // o: sharp – real dots per unit, stamp – the clock of the picture, live – things may move, busy – a squad works here, spent – empty.
 function draw(c,p,{sharp,stamp,live,busy,spent}){
  const e=5*altOf(p);if(!pic[e])return;
  const l=p.level,id=p.kind[0]+l,big=sharp>1.02?near(e+l):null,q=CELLS[e+l],m=MARKS[p.kind+l+(e?"b":"")],n=p.cell%97,t=live?stamp/1000:1.4,fast=live&&busy,k=roomOf(p);
  c.save();c.translate(p.x,p.y+FEET);c.scale(k,k);if(spent)c.globalAlpha=.86;
  if(!big){
   cell(c,pic[e],CELLS[e][id],FAR);
   if(spent){c.restore();return;}
   if(p.kind==="beast"){const [,a,b]=m.mouth;eyes(c,(a[0]+b[0])/2,a[1]+(b[1]-a[1])*.45,5,2.2,false);}
   c.restore();return;
  }
  cell(c,big,q[p.kind],NEAR);
  if(p.kind==="wood"){const f=fast?Math.floor(stamp/70)%6:0;cell(c,big,q.saw,NEAR,fast?Math.floor(stamp/33)%6:0,6);cell(c,big,q.wheel,NEAR,f,6);}
  if(p.kind==="beast"&&!spent){
   const [,a,b]=m.mouth,w=b[0]-a[0],h=a[1]-b[1],breath=Math.sin(t*1.9+n),step=Math.sin(t*.5+n)*w*.07,s=w*(l<3?.5:.46),x=a[0]+w*.5+step,y=a[1]-1,v=q.wolf,S=s*(1+breath*.018),H=s*.9*(1+breath*.035);
   c.drawImage(cut(big,v),0,0,v[2],v[3],x-S/2,y-H,S,H);
   eyes(c,x-S*.06,y-H*.612,S*.083,s*.034,live&&(t+n)%4.6<.16);
   if(l>1)eyes(c,a[0]+w*.2-step*.6,a[1]-h*.5,3.2,1.2,live&&(t+n*.7)%5.3<.2);
   if(l>2)eyes(c,a[0]+w*.8+step*.4,a[1]-h*.4,3,1.1,live&&(t+n*.3)%6.1<.2);
  }
  if(p.kind==="mine"){
   const [a,b]=m.rail,u=fast?.5+.5*Math.sin(t*.75+n):.76,f=.04+u*.76,v=q.cart,x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f+(fast?Math.sin(t*23)*.35:0);
   c.globalAlpha=(spent?.86:1)*Math.min(1,Math.max(0,(f-.05)*7));c.drawImage(cut(big,v),0,0,v[2],v[3],x+v[4]*NEAR,y+v[5]*NEAR,v[2]*NEAR,v[3]*NEAR);
  }
  if(!spent){
   // Runes and gates breathe slowly, torches flicker.
   const slow=p.kind==="ruins"||p.kind==="vault";
   c.globalCompositeOperation="lighter";c.globalAlpha=live?slow?.82+.18*Math.sin(t*1.5+n):.72+.28*noise(n,t*5):.9;cell(c,big,q[p.kind+"+"],NEAR,0,1,2);
   if(live&&p.kind==="vault")for(let i=0;i<4+l*2;i++){const f=(t/4.5+i*.377)%1,x=Math.sin(i*12.9+n)*(34+l*9)+Math.sin(t*1.3+i)*4;c.globalAlpha=Math.sin(f*3.14)*.95;const r=i%3?1.5:1,y=18-f*(74+l*12),g=c.globalAlpha;puff(c,x,y,r*2.6,g*.28,"#ffb52e");puff(c,x,y,r,g,i%3?"#ffd873":"#fff3c4");}
   if(live&&m.fire&&p.kind!=="wood")for(const [i,[x,y]] of m.fire.entries()){const f=(t/1.6+i*.41+n*.1)%1;c.globalAlpha=(1-f)*.8;c.fillStyle="#ffa64a";c.fillRect(x+Math.sin(f*7+i)*3,y-6-f*20,1.5,1.5);}
   c.globalCompositeOperation="source-over";
  }
  if(live&&!spent){
   if(p.kind==="ruins"){c.globalAlpha=.75;for(const e of [-1,1])drawMist(c,doc,{x:e*48+Math.sin(t*.35+n+e)*16,y:22-e*12,r:74+l*6});}
   if(m.smoke)for(let i=0;i<4;i++){const f=(t/5+i/4)%1;puff(c,m.smoke[0][0]+f*16,m.smoke[0][1]-f*36,3+f*9,(1-f)*.2,"#c9c6c0");}
  }
  if(fast){
   if(p.kind==="mine"){const [a]=m.rail;for(let i=0;i<4;i++){const f=(t/2.6+i/4)%1;puff(c,a[0]+(i-1.5)*12+f*6,a[1]+6-f*14,4+f*10,(1-f)*.17,"#c2ab8c");}c.globalAlpha=1;drawSparks(c,{x:-46,y:22},stamp);}
   if(p.kind==="wood"){const [x,y]=m.saw[0];c.fillStyle="#f0cf94";for(let i=0;i<14;i++){const f=(t*1.5+i*.31)%1,v=16+(i*7)%19;c.globalAlpha=1-f*.8;c.fillRect(x-6-v*f,y-3-Math.sin(f*2.4)*9+f*18,1.9,1.9);}}
  }
  c.restore();
 }
 return {draw,shadow,ring,ready:()=>!!pic[0],near:()=>pic.filter((i,n)=>n%5&&i).length};
}
