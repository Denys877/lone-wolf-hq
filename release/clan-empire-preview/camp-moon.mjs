import {moonOf,moonUntil,moonWords,MOONS} from "./moon.mjs";
// The moon over the camp. scenes/sky.webp holds the sky of each stage without the
// painted moon; its alpha is the open sky, so trees and towers stay in front.
// scenes/moons.webp holds the four moons. Until both are ready, and without a
// canvas, the painted moon simply stays. Numbers are pixels of the painting.
// bare = no moon is painted in it (by day): the sheet then only holds the open sky.
export const SKY=Object.freeze({box:[608,0,1000,400],size:[1024,1536],sheet:"sky",moon:240,cell:320,low:340,air:56,
 at:Object.freeze([[799.5,101.5],[795,99.5],[801.5,107.5],[797.5,98.5]]),sink:Object.freeze([745,745,745,790])});
// Low screens cut the top of the painting: there the moon hangs lower, in the part that is seen.
export function moonPlace(stage,top,sky=SKY){
 const [x,y]=sky.at[stage],down=Math.max(y,Math.min(sky.low,top+sky.air)),k=(down-y)/(sky.low-y);
 return {x:x+(sky.sink[stage]-x)*k,y:down};
}
export function mountMoon({doc,track,card,spot,sky:dome=SKY}){
 const win=doc.defaultView;let L,T,W,H;
 const sheets=["camp-sky","camp-moon"].map(cls=>{const n=doc.createElement("canvas");n.className=cls;n.hidden=true;n.setAttribute("aria-hidden","true");track.append(n);return n;});
 const size=()=>{const [l,t,r,b]=dome.box;[L,T,W,H]=[l,t,r-l,b-t];for(const n of sheets){n.width=W;n.height=H;}sheets[1].style.opacity=dome.face??"";};size();
 const images={};let asked=false,stage=null,frame={top:0,scale:1},base=0,read=0,language="ru",on=false,timer=0,drawn="";
 const now=()=>base+Date.now()-read;
 spot.hidden=true;card.hidden=true;
 function draw(){
  clearTimeout(timer);
  const ready=on&&stage!==null&&images.sky&&images.moons;
  for(const n of [...sheets,spot])n.hidden=!ready;
  if(dome.bare)sheets[0].hidden=true;
  if(!ready){drawn="";return;}
  timer=setTimeout(draw,moonUntil(now())-now()+500);
  const moon=moonOf(now()),{x,y}=moonPlace(stage,-frame.top/frame.scale,dome),size=Math.max(96,Math.ceil(44/frame.scale)),key=[moon,stage,x.toFixed(1),y.toFixed(1)].join();
  Object.assign(spot.style,{left:(x-size/2)/dome.size[0]*100+"%",top:Math.max(y-size/2,-frame.top/frame.scale)/dome.size[1]*100+"%",width:size/dome.size[0]*100+"%",height:size/dome.size[1]*100+"%"});
  const t=moonWords(language);spot.setAttribute("aria-label",t.today+": "+t[moon][0]);
  if(drawn===key)return;
  const [sky,face]=sheets.map(n=>n.getContext?.("2d")??null);
  if(!sky||!face){for(const n of [...sheets,spot])n.hidden=true;return;}
  drawn=key;
  const back=c=>c.drawImage(images.sky,stage*W,0,W,H,0,0,W,H);
  for(const c of [sky,face]){c.globalCompositeOperation="source-over";c.clearRect(0,0,W,H);}
  if(!dome.bare)back(sky);
  face.drawImage(images.moons,MOONS.indexOf(moon)*SKY.cell,0,SKY.cell,SKY.cell,x-L-dome.moon/2,y-T-dome.moon/2,dome.moon,dome.moon);
  face.globalCompositeOperation="destination-in";back(face);
  // Its glow melts away before the upper edge: on a tall screen the sky goes on there.
  const melt=face.createLinearGradient(0,0,0,32);melt.addColorStop(0,"#0000");melt.addColorStop(1,"#000");face.fillStyle=melt;face.fillRect(0,0,W,H);
 }
 function load(){
  if(asked)return;asked=true;const mine=dome;
  for(const [name,file] of [["sky",mine.sheet],["moons","moons"]]){if(images[name])continue;const img=doc.createElement("img");img.onload=()=>{if(name==="sky"&&dome!==mine)return;images[name]=img;draw();};img.src=new URL("./assets/scenes/"+file+".webp",import.meta.url).href;}
 }
 function close(){card.hidden=true;card.replaceChildren();}
 function open(){
  const t=moonWords(language),at=now(),until=moonUntil(at),moon=t[moonOf(at)],next=t[moonOf(until)],minutes=Math.max(1,Math.ceil((until-at)/60000)),h=Math.floor(minutes/60),m=minutes%60;
  const add=(tag,text,cls)=>{const n=doc.createElement(tag);n.textContent=text;if(cls)n.className=cls;card.append(n);return n;};
  card.replaceChildren();
  const shut=add("button","✕","world-close");shut.type="button";shut.setAttribute("aria-label",t.close);shut.onclick=close;
  add("h2",moon[1]+" "+moon[0]);add("p",moon[2]);
  add("p",t.next+" "+t.left+" "+[h?h+" "+t.h:"",m?m+" "+t.m:""].filter(Boolean).join(" ")+": "+next[1]+" "+next[0]+". "+next[2],"world-facts");
  card.hidden=false;
 }
 return Object.freeze({sheets,face:sheets[1],open,close,
  // The painting of a stage has appeared: only then the clean sky may cover it.
  picture(value){stage=value;draw();},
  frame(value){frame=value;draw();},
  // Another painting has another sky.
  over(value){if(dome===value)return;dome=value;size();images.sky=null;stage=null;drawn="";asked=false;draw();if(on)load();},
  show(time,lang){const same=on&&language===lang;on=true;base=time;read=Date.now();language=lang;if(!same)close();load();draw();},
  hide(){on=false;close();draw();clearTimeout(timer);}
 });
}
