import {castle} from "./map-ground.mjs";
import {crestColor,paintCrest} from "./clan-view.mjs";
import {drawMist} from "./map-weather.mjs";

// Keep the map footprint and gate fixed. Art coordinates are independent of world units.
const W=castle.x1-castle.x0,H=W*933/1261,X=castle.x0,Y=castle.y1-H*.99;
export const picture=Object.freeze({x:X,y:Y,w:W,h:H,tip:{x:X+W*.503,y:Y+H*.009},px:945/W});
// up: 1 at the top of the pole, 0 lowered to its foot.
export function drawFlag(c,x,y,h,color,crest,stamp,up=1){
 const w=h*.98,t=h*.52,high=y-h*.96,top=high+(1-up)*h*.5,wave=u=>Math.sin(u*7.2-stamp/310)*h*.045*Math.min(1,u*2.2)+u*u*h*.05;
 c.save();c.lineCap="round";c.strokeStyle="#1a1210";c.lineWidth=h*.05;c.beginPath();c.moveTo(x,y);c.lineTo(x,high-h*.03);c.stroke();c.strokeStyle="#c9974a";c.lineWidth=h*.022;c.stroke();c.fillStyle="#e2b04a";c.beginPath();c.arc(x,high-h*.05,h*.04,0,7);c.fill();if(up<=0){c.restore();return;}c.globalAlpha=Math.min(1,up*3);
 const edge=(dy,back)=>{for(let i=0;i<=20;i++){const u=(back?20-i:i)/20;c.lineTo(x+u*w,top+wave(u)+dy);}};
 c.beginPath();edge(0);c.lineTo(x+w*.84,top+t/2+wave(.84));edge(t,true);c.closePath();c.fillStyle=color;c.fill();c.save();c.clip();
 // Folds run through the cloth: lit where it turns to the light, dark behind.
 const f=c.createLinearGradient(x,0,x+w,0);for(let i=0;i<=24;i++){const u=i/24,k=Math.cos(u*7.2-stamp/310)*Math.min(1,u*2.2+.25);f.addColorStop(u,k>0?`rgba(8,4,14,${(.55*k).toFixed(3)})`:`rgba(255,226,170,${(-.16*k).toFixed(3)})`);}
 c.fillStyle=f;c.fillRect(x,top-h*.2,w,t+h*.4);
 const g=c.createLinearGradient(0,top,0,top+t);g.addColorStop(0,"#ffffff12");g.addColorStop(1,"#0a061066");c.fillStyle=g;c.fillRect(x,top-h*.2,w,t+h*.4);
 c.restore();c.strokeStyle="#d9b061";c.lineWidth=h*.018;c.stroke();if(crest)crest(x+w*.42,top+t*.14+wave(.42),t*.7);
 c.restore();
}

function cloth(c,x,y,width,height,color,time,crest){
 c.save();c.translate(x,y);c.scale(width/140,height/260);
 const dx=Math.sin(time*1.6)*6,hem=251+Math.cos(time*2.7)*5;
 c.beginPath();c.moveTo(-70,0);c.lineTo(70,0);
 c.bezierCurveTo(64,85,78+dx,145,70+dx,hem-45);
 c.lineTo(dx,hem);c.lineTo(dx-70,hem-45);
 c.bezierCurveTo(dx-61,145,-74,75,-70,0);
 c.closePath();c.fillStyle=color;c.fill();c.strokeStyle="#dfac5b";c.lineWidth=3;c.stroke();
 c.clip();
 if(crest)crest(dx*.5,64,114);
 const silk=c.createLinearGradient(-80,0,80,0);
 for(let i=0;i<=24;i++){
  const u=i/24,k=Math.sin(u*19+Math.sin(time*2+u*5))*.27-.13;
  silk.addColorStop(u,k>0?`rgba(255,215,146,${k})`:`rgba(14,3,14,${-k})`);
 }
 c.fillStyle=silk;c.fillRect(-80,0,160,265);
 c.strokeStyle="#ffd682a0";c.lineWidth=1.5;c.beginPath();c.moveTo(-63,4);c.lineTo(dx-61,hem-52);c.lineTo(dx,hem-13);c.lineTo(dx+61,hem-52);c.lineTo(63,4);c.stroke();
 c.restore();
}
// The painted banners are dyed for the clan that holds the palace. The cloth is a sheet of the same
// size with nothing but the banners in plain shades; nobody's palace keeps the painter's dark red.
const LINEN="#6b171c",SHEET=[945,700],VISTA=[1536,1024];
function dye(make,o,art,cloth,color){
 const [w,h]=[o.width,o.height],g=o.getContext("2d");g.clearRect(0,0,w,h);g.drawImage(art,0,0,w,h);
 if(!color)return o;
 const q=make(w,h),k=q.getContext("2d");k.fillStyle=color;k.fillRect(0,0,w,h);
 k.globalCompositeOperation="multiply";k.drawImage(cloth,0,0,w,h);k.globalCompositeOperation="destination-in";k.drawImage(cloth,0,0,w,h);
 g.drawImage(q,0,0);q.width=q.height=0;return o;
}
const maker=doc=>(w,h)=>{const o=doc.createElement("canvas");o.width=w;o.height=h;return o;};
// The size of a picture is known before all of it has come: only a whole one may be painted into a copy.
const whole=i=>i?.complete!==false&&i?.naturalWidth;
const cx=X+W/2,gate=castle.y1;
// Nothing wild grows on the square, by the statues or over the road; r: how wide it spreads.
export function onCourt(x,y,r=0){
 const d=Math.abs(x-cx),v=y-gate;return (d/(665+r))**2+((v+150)/(300+r/2))**2<1||v>0&&v<1040+2*r&&d<(v<240+r?450:v<660?285:172)+r;
}
// Guards are scenery and never enter the army list: two spearmen keep the gate, two swordsmen walk
// the square and stop at its ends. A step is tied to the way behind it, so the feet do not slide.
export function sentries(stamp){
 return [-1,1].flatMap(side=>{
  const t=(stamp+(side>0?7000:0))%18000,back=t>=9000,q=Math.min(1,t%9000/7600),way=240*(q-Math.sin(q*2*Math.PI)*.06),d=205+(back?240-way:way);
  return [{x:cx+side*128,y:gate+26,dx:-side,dy:1,cell:11},{x:cx+side*d,y:gate+43-.00062*d*d,dx:back?-side:side,dy:back?1:-1,cell:q<1?1+Math.floor(way/3.96)%10:0,walks:true}];
 });
}
// The lanterns of the old road; their shadows are painted on it.
export const lamps=[[-222,452],[222,452],[-150,770],[160,770]].map(([x,y])=>({x:cx+x,y:gate+y}));
const flicker=(t,n)=>.82+.1*Math.sin(t*3.1+n*2.3)+.08*Math.sin(t*7.3+n*5);
export function createPalace({doc,load}){
 let yard,statue,men,shade,lamp,art,board,said,wide=1,ember,fog,sheet=null,linen=null,dyed,copies=[];const make=maker(doc);
 function dress(color){
  copies=[dye(make,copies[0]??make(...SHEET),sheet,linen,color)];dyed=color;
  for(let i=1;i<3;i++){const p=copies[i-1],n=make(Math.ceil(p.width/2),Math.ceil(p.height/2)),c=n.getContext("2d");c.imageSmoothingQuality="high";c.drawImage(p,0,0,n.width,n.height);copies.push(n);}
 }
 // One soft light is painted once and laid wherever something burns.
 function shine(c,x,y,w,h,a){
  if(!ember){ember=make(64,64);const g=ember.getContext("2d"),l=g.createRadialGradient(32,32,0,32,32,32);l.addColorStop(0,"#ffb552");l.addColorStop(.35,"#ff8a2a70");l.addColorStop(1,"#e8600a00");g.fillStyle=l;g.fillRect(0,0,64,64);}
  c.save();c.globalCompositeOperation="lighter";c.globalAlpha=a;c.drawImage(ember,x-w,y-h,2*w,2*h);c.restore();
 }
 function guard(c,q,z,stamp,a){
  if(!whole(men))return;
  if(!shade){shade=make(876,196);const g=shade.getContext("2d");g.drawImage(men,0,0,876,196);g.globalCompositeOperation="source-in";g.fillStyle="#0e0a12";g.fillRect(0,0,876,196);}
  // From afar they stay big enough to be seen.
  const k=.68*Math.max(1,Math.min(1.7,.42/z)),f=q.dx<0?-k:k,u=q.cell*146,v=q.dy<0?196:0;
  c.save();c.translate(q.x,q.y);c.save();c.globalAlpha=.5*a;c.transform(1,0,-.48,.24,0,0);c.scale(f,k);c.drawImage(shade,u/2,v/2,73,98,-67,-179,146,196);c.restore();
  c.globalAlpha=a;c.scale(f,k*(q.walks?1:1+.01*Math.sin(stamp/800+q.x)));c.drawImage(men,u,v,146,196,-67,-179,146,196);c.restore();
 }
 return {
  // The square, the road, the green around them and every still shadow are one picture.
  ground(c,stamp,spare){
   yard??=load("palace-yard");if(!whole(yard))return;
   c.drawImage(yard,cx-740,gate-410,1480,1480);
   const t=stamp/1000;
   for(const side of [-1,1]){shine(c,cx+side*240,gate+165,60,60,.7*flicker(t,side));tongue(c,cx+side*240,gate+165,t,25);}
   if(!spare)lamps.forEach((p,n)=>shine(c,p.x,p.y,190,95,.34*flicker(t,n)));
  },
  haze(c,stamp){
   if(!fog){fog=make(128,56);const g=fog.getContext("2d");for(let i=0;i<2;i++)drawMist(g,doc,{x:64,y:28,r:64});}
   const t=stamp/1000;shine(c,cx,gate-50,170,120,.22*flicker(t,9));
   for(const i of [-3,-2,-1,1,2,3]){const r=165+18*Math.sin(t/6+i*3);c.drawImage(fog,cx+i*165+55*Math.sin(t/4.5+i*2)-r,gate+18-i*i*15+7*Math.sin(t/3+i)-r*.42,2*r,r*.84);}
  },
  // What stands on the square and along the road; gap tells how near a real squad or wolf is.
  scene(c,stamp,z,gap){
   men??=load("palace-guard");lamp??=load("palace-lamp");statue??=load("palace-statue");const t=stamp/1000;
   return [...sentries(stamp).map(q=>({y:q.y,f:()=>{const a=q.walks?Math.min(1,(gap(q)-75)/50):1;if(a>0)guard(c,q,z,stamp,a);}})),
    // Two stone wolves look at those who come.
    ...[-1,1].map(side=>({y:gate+215,f:()=>{if(!whole(statue))return;c.save();c.translate(cx+side*362,gate+217);c.scale(side,1);c.drawImage(statue,-79,-232,159,232);c.restore();}})),
    ...lamps.map((p,n)=>({y:p.y,f:()=>{if(lamp.naturalWidth)c.drawImage(lamp,p.x-21,p.y-169,42,175);shine(c,p.x,p.y-119,56,56,.75*flicker(t,n));}})),
    {y:gate+290,f:()=>{c.fillStyle="#ffc65c";for(let i=0;i<20;i++){const u=(t*.3+i*.618)%1,s=Math.max(3,1.2/z)*(1-u*.6);c.globalAlpha=1-u;c.fillRect(cx+(i%2?240:-240)+Math.sin(t*1.7+i*2.4)*13*u+(i%5-2)*8*u,gate+150-125*u,s,s);}c.globalAlpha=1;}}];
  },
  // The name of the holder on dark metal below the steps, the crest in the frame. A long name gets a wider plate.
  plate(c,name,crest,color,z){
   art??=load("palace-plate");if(!whole(art))return false;
   const key=[name,crest,color,doc.fonts?.check?.("700 20px Forum")].join("|");
   if(said!==key){
    said=key;board??=make(788,266);const g=board.getContext("2d");g.clearRect(0,0,788,266);g.drawImage(art,0,0,788,254,0,12,788,254);
    if(crest){g.drawImage(art,792,0,114,118,341,0,106,108);paintCrest(g,crest,394,24,60);}
    const font=n=>{g.font=`700 ${n}px Forum,Georgia,serif`;};font(80);const size=Math.min(80,80*580/g.measureText(name).width);font(size);wide=Math.min(1.3,Math.max(1,64/size));
    g.textAlign="center";g.textBaseline="middle";g.lineWidth=9;g.strokeStyle="#0b080c";g.strokeText(name,394,154);g.fillStyle=color;g.fillText(name,394,154);
   }
   const w=wide*Math.max(175,116/z);c.drawImage(board,cx-w/2,gate+325,w,w*266/788);return true;
  },
  // px: screen pixels for one unit of the map; color: of the clan inside, null for nobody.
  draw(c,px,color){
   sheet??=load("palace-keep");linen??=load("palace-cloth");if(!whole(sheet))return false;
   const worn=whole(linen)?color??null:null;if(!copies.length||dyed!==worn)dress(worn);
   c.drawImage(copies[px*2<picture.px?px*4<picture.px?2:1:0],X,Y,W,H);return true;
  },
  // up: how far the banners are raised, while the palace passes from clan to clan.
  flag(c,color,crest,stamp,up=1){
   if(crest&&up>.02){c.save();if(up<1){c.beginPath();c.rect(X+W*.4,Y+H*.42,W*.2,H*.27*up);c.clip();}cloth(c,X+W*.502,Y+H*.426,W*.09,H*.25,color,stamp/1000,crest);c.restore();}
   drawFlag(c,picture.tip.x,picture.tip.y,112,color,crest,stamp,up);
  }
 };
}

// Only battles already visible in the log leave scorch marks. Traces fade over five minutes.
export function siege(f,now){
 const age=now-f.log[0]?.at;
 return age>=0?Math.max(0,1-age/300000):0;
}
const fires=[[105,566],[335,595],[421,644],[690,644],[849,644],[1114,644],[1200,595],[1431,566]];
function flame(c,x,y,t,r){
 const light=c.createRadialGradient(x,y,0,x,y,2*r);
 light.addColorStop(0,"#ffcf6db0");light.addColorStop(.38,"#ff771f55");light.addColorStop(1,"#e84d0700");
 c.fillStyle=light;c.fillRect(x-2*r,y-2*r,4*r,4*r);tongue(c,x,y,t,r);
}
function tongue(c,x,y,t,r){
 const wind=4*Math.sin(t*7+x),h=r*(.6+.1*Math.sin(t*13+y)+.12*Math.cos(t*9+x));
 c.fillStyle="#ffed9a";c.beginPath();c.moveTo(x-6,y);
 c.quadraticCurveTo(x-6,y-h*.45,x+wind,y-h);c.quadraticCurveTo(x+10,y-h*.25,x+6,y);c.fill();
 for(let i=0;i<5;i++){
  const u=(t*.63+i*.23+x)%1;
  c.fillRect(x+Math.sin(i+x+t*4)*6+u*18,y-u*r*2,2*(1-u),3*(1-u));
 }
}
export function paintVista(c,img,f,now,t){
 c.save();c.scale(c.canvas.width/1536,c.canvas.height/1024);
 c.drawImage(img,0,0,1536,1024);
 // The server clock sets the light for all players in the same world.
 const night=(1+Math.cos(now*2*Math.PI/86400000))*.5;
 const dusk=c.createLinearGradient(0,0,0,1024);
 dusk.addColorStop(0,"#031239ee");dusk.addColorStop(.55,"#11245577");dusk.addColorStop(1,"#091838be");
 c.fillStyle=dusk;c.globalAlpha=night;c.fillRect(0,0,1536,1024);c.globalAlpha=1;
 const crest=f.owner?.crest;
 cloth(c,768,359,138,268,crest?crestColor(crest):LINEN,t,crest?(x,y,w)=>paintCrest(c,crest,x,y,w):null);
 // Water accelerates away from the lip of the falls.
 for(let i=0;i<64;i++){
  const u=(t*(.53+i%5*.03)+i*.618)%1;
  c.fillStyle=`rgba(213,237,255,${(1-u)*.55})`;
  c.fillRect(776+Math.sin(i*72)*(17+u*4)+3*u,826+197*u*u,1+i%3,6+34*u);
 }
 const damage=siege(f,now);
 for(const [x,y] of fires)flame(c,x,y,t,30);
 if(damage){
  c.save();c.globalAlpha=damage;
  for(const [x,y] of [[292,634],[1250,625]]){
   // Blackened masonry and embers falling away from the parapet.
   const char=c.createRadialGradient(x,y+30,3,x,y+30,78);
   char.addColorStop(0,"#0a0806fa");char.addColorStop(1,"#16110b00");
   c.fillStyle=char;c.fillRect(x-80,y-50,160,160);
   c.beginPath();c.moveTo(x-25,y-3);
   for(const [a,b] of [[-12,9],[-8,4],[1,19],[-5,35],[8,43],[0,71],[16,39],[3,32],[17,0]])c.lineTo(x+a,y+b);
   c.fillStyle="#130c0b";c.fill();
   for(let i=0;i<16;i++){
    const fall=(t*.7+i*.37)%1;
    c.fillStyle=i%3?"#452f24":"#fc9139";
    c.fillRect(x+(i-7)*4*fall,y+fall*fall*116,3,4);
    const u=(t*.23+i/16)%1;
    c.fillStyle=`rgba(22,16,24,${.52*(1-u)})`;c.beginPath();
    c.arc(x+u*65+Math.sin(i)*10,y-u*245,19+u*43,0,7);c.fill();
   }
   flame(c,x,y,t,76);
  }
  c.restore();
 }
 for(let i=0;i<8;i++){
  c.globalAlpha=i<4?.42:.8;
  drawMist(c,c.canvas.ownerDocument,{x:160+i%4*430+100*Math.sin(i+t*.14),y:(i<4?727:977)+24*Math.cos(i+t*.28),r:310});
 }
 c.restore();
}

// One canvas moves between the card and the expanded view. No new game commands.
export function palaceVista(doc,clock,fort,calm){
 const win=doc.defaultView,make=maker(doc),img=doc.createElement("img"),linen=doc.createElement("img"),canvas=doc.createElement("canvas");
 const button=doc.createElement("button"),dialog=doc.createElement("dialog"),close=doc.createElement("button");
 button.type=close.type="button";button.className="palace-view";dialog.className="palace-wide";
 close.textContent="✕";dialog.append(close);button.hidden=true;button.append(canvas);
 const c=canvas.getContext("2d");let timer=0,large=false,base=null,dyed=null;
 // The art with the banners of the owner, made anew only when the palace changes hands.
 function dressed(){
  const color=whole(linen)&&fort().owner?crestColor(fort().owner.crest):null;
  if(!color)return img;
  if(dyed!==color){base=dye(make,base??make(...VISTA),img,linen,color);dyed=color;}
  return base;
 }
 function paint(){
  win.clearTimeout(timer);
  if(!c||!whole(img)||!fort()||!canvas.isConnected||doc.hidden)return;
  const w=large?1536:Math.min(960,Math.ceil(button.clientWidth*2/3)*3);
  if(w&&canvas.width!==w){canvas.width=w;canvas.height=w*2/3;}
  c.imageSmoothingQuality="high";
  paintVista(c,dressed(),fort(),clock(),calm?0:win.performance.now()/1000);
  timer=win.setTimeout(paint,calm?30000:large?50:80);
 }
 function collapse(){
  if(!large)return;
  large=false;button.append(canvas);dialog.remove();paint();
 }
 close.onclick=()=>dialog.close();dialog.onclose=collapse;
 button.onclick=()=>{
  // Old phones have no window over the page: the picture stays in the card there.
  if(large||typeof dialog.showModal!=="function")return;
  large=true;doc.body.append(dialog);dialog.append(canvas);dialog.showModal();paint();
 };
 img.onload=()=>{button.hidden=false;paint();};linen.onload=paint;
 linen.src=new URL("./assets/map/palace-cloth-vista.webp",import.meta.url).href;
 img.src=new URL("./assets/map/palace-vista.webp",import.meta.url).href;
 doc.addEventListener("visibilitychange",paint);
 return {
  attach(card,label){
   button.setAttribute("aria-label",label+" ⛶");dialog.setAttribute("aria-label",label);
   close.setAttribute("aria-label",card.querySelector(".world-close").getAttribute("aria-label"));
   card.querySelector("h2").after(button);paint();
  },
  stop(){
   doc.removeEventListener("visibilitychange",paint);img.onload=linen.onload=null;
   if(large){dialog.close();collapse();}
   win.clearTimeout(timer);button.remove();canvas.width=canvas.height=0;if(base)base.width=base.height=0;
  }
 };
}
