import {campLayers,campWolf,campBag} from "./wolf-gear.mjs";
import {iconNode} from "./camp-art.mjs";
import {FIRE,mountFire} from "./camp-fire.mjs";
import {WIND,mountWind} from "./camp-wind.mjs";
import {HEARTH,mountHearth} from "./camp-hearth.mjs";
import {mountFlame} from "./camp-flame.mjs";
import {PITS,RAISE} from "./camp-pits.mjs";
import {SKY,mountMoon} from "./camp-moon.mjs";
import {TRAIL,mountGuest} from "./camp-guest.mjs";
// The camp: a painting per stage of the lair and the player's own wolf by the
// fire. There are no signs: a tapped object lights up and opens its section.
// Numbers are pixels of the 1024 x 1536 paintings, in which every object keeps
// its place: box = [left, top, right, bottom] is where a tap counts, at = the
// centre of its mark ("!" or a gift), always on the 32-pixel grid (see SIZES.md).
export const SCENE=Object.freeze({width:1024,height:1536,top:285,visible:1110});
// The wolf sits on a log between the board and the fire, behind its own backpack.
const WOLF={left:16,top:664,width:480,height:640},BAG={left:0,top:1040,width:288,height:272};
// Light in the shape of an object, laid over the painting: [left, top, right, bottom].
export const GLOWS=Object.freeze({guide:[108,360,324,588],quests:[16,592,256,928],clan:[760,364,992,688],daily:[516,832,884,1004],fire:[412,908,688,1140],craft:[616,944,940,1256],hunt:[220,512,392,716],"shop-0":[760,508,1024,972],"shop-1":[752,520,1024,980],"shop-2":[756,504,1024,972],"shop-3":[744,504,1024,972],"lair-0":[376,448,772,780],"lair-1":[376,448,772,780],"lair-2":[280,320,764,728],"lair-3":[308,196,872,696]});
const EYES=[248,552,364,672];
// Later objects lie over earlier ones. shape cuts a box down to the object itself.
export const SPOTS=[
 {id:"lair",box:[400,300,790,784],at:[608,672]},
 {id:"clan",box:[784,384,976,680],at:[864,384]},
 {id:"guide",box:[8,380,284,580],at:[288,384]},
 {id:"hunt",box:[228,532,404,704],at:[352,576]},
 {id:"map",box:[344,728,520,912],at:[448,736]},
 {id:"quests",soon:true,box:[32,604,240,908]},
 {id:"shop",box:[744,540,1024,968],shape:[[84,0],[100,0],[100,100],[42,100],[0,82],[36,38]]},
 {id:"daily",box:[532,824,864,992],at:[768,864]},
 {id:"fire",box:[432,912,664,1116],at:[480,960]},
 {id:"craft",box:[640,964,928,1220]},
 {id:"hero",box:[56,680,488,1304],shape:[[30,0],[64,0],[66,28],[86,40],[90,66],[100,100],[0,100],[0,52],[12,30],[30,24]]},
 {id:"bag",box:[8,1056,264,1312]}
];
// The arrow lies on the road out of the camp and leads to the world map.
export const ROAD=Object.freeze({box:Object.freeze([320,704,544,928]),head:"M388 746 346 792 376 791C384 830 408 868 442 908L512 896C468 862 432 824 416 787L448 784Z"});
const LIT=320;
const words={
 ru:{map:"Карта мира",lair:"Ратуша",found:"Построить логово",hunt:"Охота",guide:"Как играть",quests:"Задания",clan:"Клан",shop:"Магазин",daily:"Награда",fire:"Костёр",craft:"Крафт",bag:"Рюкзак",hero:"Герой",soon:"скоро",gift:"есть подарок",news:"есть новое"},
 uk:{map:"Мапа світу",lair:"Ратуша",found:"Збудувати лігво",hunt:"Полювання",guide:"Як грати",quests:"Завдання",clan:"Клан",shop:"Магазин",daily:"Нагорода",fire:"Багаття",craft:"Крафт",bag:"Рюкзак",hero:"Герой",soon:"скоро",gift:"є подарунок",news:"є нове"},
 en:{map:"World map",lair:"Hall",found:"Build the lair",hunt:"Hunt",guide:"How to play",quests:"Quests",clan:"Clan",shop:"Shop",daily:"Reward",fire:"Campfire",craft:"Craft",bag:"Backpack",hero:"Hero",soon:"soon",gift:"a gift is waiting",news:"something new"}
};
export const campGlow=name=>"./assets/scenes/glow/"+name+".webp";
// Field (nothing built, or only the free first level), hut (2-3), hall with a palisade (4-9), fortress (10).
export function campStage(lair){
 const level=lair?.founded?lair.buildings?.find(b=>b.id==="den")?.level??1:0;
 return level<2?0:level<4?1:level<10?2:3;
}
// Fills the screen and cuts only sky first. A very wide or low screen gets the
// whole camp with darkness on both sides instead of a slice of it.
export function campFrame(width,height){
 const s=Math.min(Math.max(width/SCENE.width,height/SCENE.height),height/SCENE.visible),extra=SCENE.height*s-height;
 return {scale:s,left:(width-SCENE.width*s)/2,top:-Math.min(extra,SCENE.top*s)};
}
export function mountCamp({doc,open,act=()=>{},readFire=null}){
 const root=doc.getElementById("camp");
 if(!root)return null;
 root.replaceChildren();
 const make=(tag,cls,to)=>{const n=doc.createElement(tag);if(cls)n.className=cls;to.append(n);return n;};
 const track=make("div","camp-track",root),back=make("div","camp-back",track),under=make("div","camp-pitground",track),cold=make("div","camp-coldground",track),pit=make("div","camp-pit",track);
 const sheet=(cls,width,height)=>{const n=make("canvas",cls,track);n.width=width;n.height=height;n.setAttribute("aria-hidden","true");return n;};
 const air=sheet("camp-wind",1024,528),flame=sheet("camp-flame",384,448),wind=mountWind({canvas:air,doc}),fire=mountFire({canvas:flame,doc}),still=make("div","camp-pitflame",track);
 const moonSpot=make("button","camp-spot",track),moonCard=make("section","world-card camp-card",root),moon=mountMoon({doc,track,card:moonCard,spot:moonSpot});
 moonSpot.type="button";moonSpot.dataset.spot="moon";
 const guestSpot=make("button","camp-spot",track),guestMark=make("span","home-badge camp-mark",track),guestCard=make("section","world-card camp-card",root),guest=mountGuest({doc,track,card:guestCard,spot:guestSpot,mark:guestMark,act});
 guestSpot.type="button";guestSpot.dataset.spot="guest";guestMark.textContent="!";guestMark.setAttribute("aria-hidden","true");
 make("span","camp-fire",track).setAttribute("aria-hidden","true");
 const coals=make("span","camp-coals",track);coals.setAttribute("aria-hidden","true");cold.setAttribute("aria-hidden","true");
 const wish=make("span","camp-wish",track);wish.setAttribute("aria-hidden","true");wish.onanimationend=()=>wish.classList.remove("camp-lit");
 const offers=mountFlame({act,flash:()=>wish.classList.add("camp-lit"),redraw:()=>hearth.draw(),readFire,go:id=>open(id)});
 const hearth=mountHearth({doc,track,cold,card:make("section","world-card camp-card",root),flame:fire,offers});
 const glows=new Map([...SPOTS.map(s=>s.id),"eyes"].map(id=>[id,make("div",id==="eyes"?"camp-eyes":"camp-glow",track)]));
 const figure=make("div","camp-wolf",track),pack=make("div","camp-pack",track),sword=make("div","camp-pack",track);
 const worn=new Map(campLayers().map(({slot})=>[slot,slot==="weapon"?sword:make("div","",figure)]));
 const pct=(n,of)=>n/of*100+"%",W=SCENE.width,H=SCENE.height;
 const put=(n,[l,top,r,bottom])=>{n.style.left=pct(l,W);n.style.top=pct(top,H);n.style.width=pct(r-l,W);n.style.height=pct(bottom-top,H);};
 function mountRoad(){
  const NS="http://www.w3.org/2000/svg",[l,top,r,bottom]=ROAD.box,node=(tag,attrs,to)=>{const n=doc.createElementNS(NS,tag);for(const k in attrs)n.setAttribute(k,attrs[k]);to?.append(n);return n;};
  const box=make("div","camp-road",track),svg=node("svg",{viewBox:[l,top,r-l,bottom-top].join(" "),width:"100%",height:"100%","aria-hidden":"true"},box);
  const fill=node("linearGradient",{id:"camp-road-gold",x1:0,y1:0,x2:0,y2:1},node("defs",{},svg));
  for(const [offset,color] of [[0,"#ffdf86"],[.45,"#e39c33"],[1,"#9a5418"]])node("stop",{offset,"stop-color":color},fill);
  node("path",{d:ROAD.head,class:"camp-road-light"},svg);node("path",{d:ROAD.head,class:"camp-road-arrow",fill:"url(#camp-road-gold)"},svg);
  put(box,ROAD.box);return box;
 }
 const road=mountRoad();figure.before(road);
 for(const [n,at] of [[figure,WOLF],[pack,BAG],[sword,WOLF]])put(n,[at.left,at.top,at.left+at.width,at.top+at.height]);
 for(const n of track.querySelectorAll(".camp-sky,.camp-moon"))put(n,SKY.box);
 put(guest.trail,TRAIL.art);put(guestSpot,TRAIL.box);guestMark.style.left=pct(TRAIL.at[0],W);guestMark.style.top=pct(TRAIL.at[1],H);
 put(air,WIND.box);put(flame,FIRE.box);put(cold,HEARTH.box);put(under,FIRE.box);put(coals,HEARTH.coals);glows.get("fire").classList.add("camp-glow-fire");
 // The old picture stays until the new one is ready, then they cross-fade.
 function picture(to,path,done,seen){
  if((to.dataset.path??null)===path)return;
  if(!path){delete to.dataset.path;to.replaceChildren();return;}
  to.dataset.path=path;
  const img=doc.createElement("img");img.alt="";img.draggable=false;
  img.onload=()=>{if(to.dataset.path!==path)return;const old=[...to.querySelectorAll("img")];to.append(img);seen?.();if(old.length)img.className="camp-new";setTimeout(()=>{for(const n of old)n.remove();if(to.dataset.path===path)done?.(img);},900);};
  img.onerror=()=>{if(to.dataset.path===path)delete to.dataset.path;};
  img.src=new URL(path,import.meta.url).href;
 }
 // The pit under the fire. The painted one stays until both pictures of a
 // bought pit are here; the flame, the smoke and the coals go on above it.
 let pitOn="common",asked=null;
 for(const n of [under,pit,still])n.setAttribute("aria-hidden","true");
 function lay(id){
  pitOn=id;const {art}=PITS[id],own=!!art,[l,top,r,bottom]=FIRE.box;
  track.classList.toggle("camp-ownpit",own);fire.alone(own);if(own)put(pit,art);else pit.replaceChildren();
  for(const n of [flame,still])put(n,own?[l,top-RAISE,r,bottom-RAISE]:FIRE.box);
  if(own&&!still.style.backgroundImage)for(const n of [under,still])n.style.backgroundImage='url("'+new URL("./assets/scenes/fire.webp",import.meta.url).href+'")';
 }
 function choosePit(id){
  if(asked===id)return;
  asked=id;
  if(!PITS[id]?.art){lay("common");shine();return;}
  const parts=[id,id+"-lit"].map((name,i)=>{const img=doc.createElement("img");img.alt="";img.draggable=false;if(i)img.className="camp-pit-lit";return {img,src:new URL("./assets/scenes/pit/"+name+".webp",import.meta.url).href};});
  let left=2;
  for(const {img,src} of parts){img.onload=()=>{if(asked!==id||--left)return;pit.replaceChildren(...parts.map(x=>x.img));lay(id);shine();};img.onerror=()=>{if(asked===id)asked=null;};img.src=src;}
 }
 function shine(){const n=glows.get("fire"),{art}=PITS[pitOn];put(n,art??GLOWS.fire);picture(n,campGlow(art?"pit-"+pitOn:"fire"));}
 const spots=new Map(),hint=make("p","camp-hint",root);hint.hidden=true;hint.setAttribute("role","status");
 let t=words.ru,clans=false,world=false,badges={},place=0,timer=0,greeted=false;
 // What lights up for an object: the wolf and the backpack are pictures of their
 // own, everything else is a light over the painting.
 const lights={map:[road],hero:[figure,sword],bag:[pack],moon:[moon.face],guest:[guest.trail]};
 function light(id,on){for(const n of lights[id]??[glows.get(id)])n.classList.toggle("camp-lit",on);}
 const plain=()=>{for(const n of track.querySelectorAll(".camp-hello"))n.classList.remove("camp-hello");};
 function calm(){clearTimeout(timer);timer=0;hint.hidden=true;for(const id of [...spots.keys(),"moon","guest"])light(id,false);}
 // The clan waits for its database; until then the banner only promises it.
 const later=s=>s.soon||s.id==="clan"&&!clans;
 function tap(s){
  moon.close();guest.close();hearth.close();
  if(timer&&!hint.hidden)calm();
  if(timer)return;
  plain();light(s.id,true);
  if(later(s)){hint.textContent=t[s.id]+": "+t.soon;hint.hidden=false;timer=setTimeout(calm,1600);return;}
  timer=setTimeout(()=>{calm();if(s.id==="moon")moon.open();else if(s.id==="guest")guest.open();else if(s.id==="fire")hearth.open();else open(s.id);},LIT);
 }
 for(const [id,b] of [["moon",moonSpot],["guest",guestSpot]]){b.onclick=()=>tap({id});b.onfocus=()=>{if(b.matches(":focus-visible"))light(id,true);};b.onblur=()=>{if(!timer)light(id,false);};}
 for(const s of SPOTS){
  const b=make("button","camp-spot",track);b.type="button";b.dataset.spot=s.id;put(b,s.box);
  if(s.shape)b.style.clipPath="polygon("+s.shape.map(p=>p.map(n=>n+"%").join(" ")).join(",")+")";
  const badge=s.at?make("span","home-badge camp-mark",track):null;
  if(badge){badge.hidden=true;badge.setAttribute("aria-hidden","true");badge.style.left=pct(s.at[0],W);badge.style.top=pct(s.at[1],H);}
  b.onclick=()=>tap(s);b.onfocus=()=>{if(b.matches(":focus-visible"))light(s.id,true);};b.onblur=()=>{if(!timer)light(s.id,false);};
  spots.set(s.id,{s,b,badge,sign:""});
 }
 // On low screens the moon hangs close to the lair, so it is tapped first.
 track.append(moonSpot,guestSpot,guestMark);
 const shown=()=>!root.hidden&&root.clientWidth>0;
 function layout(){
  if(!shown())return;
  const width=root.clientWidth,f=campFrame(width,root.clientHeight),px=n=>n.toFixed(1)+"px";
  track.style.width=px(W*f.scale);track.style.height=px(H*f.scale);track.style.left=px(f.left);track.style.top=px(f.top);
  track.classList.toggle("camp-narrow",f.left>1);moon.frame(f);
 }
 const watch=doc.defaultView.ResizeObserver?new doc.defaultView.ResizeObserver(layout):null;
 let watching=false;
 // The top panel is emptied and refilled during a render, so the free height is
 // only true once the render is over; this still runs before the next paint.
 let frame=0;
 const arrange=()=>{frame||=doc.defaultView.requestAnimationFrame(()=>{frame=0;layout();});};
 function mark(value=badges){
  badges=value;
  for(const [id,v] of spots){
   const sign=badges[id]??"",word=id==="lair"&&place===0?t.found:t[id];
   if(v.badge&&v.sign!==sign){v.sign=sign;v.badge.hidden=!sign;v.badge.classList.toggle("home-gift",sign==="🎁");if(sign==="🎁")v.badge.replaceChildren(iconNode(doc,"gift"));else v.badge.textContent=sign;}
   v.b.setAttribute("aria-label",word+(later(v.s)?", "+t.soon:sign==="🎁"?", "+t.gift:sign?", "+t.news:""));
  }
  for(const {s,b} of spots.values())if(later(s))b.setAttribute("aria-disabled","true");else b.removeAttribute("aria-disabled");
  const {b,badge}=spots.get("map");road.toggleAttribute("hidden",!world);b.hidden=!world;if(!world)badge.hidden=true;
  arrange();
 }
 return Object.freeze({mark,
  show(on,language,snapshot,now=0,state={}){
   t=words[language]??words.ru;root.hidden=!on;
   if(!on){calm();plain();fire.hide();wind.hide();moon.hide();guest.hide();hearth.hide();return;}
   // close() stops the observer, and the same camp can be shown again later.
   if(watch&&!watching){watching=true;watch.observe(root);}
   place=campStage(snapshot.lair);clans=snapshot.lair?.clans===true;world=!!snapshot.lair?.map;const scene="./assets/scenes/camp-"+place+".webp";if(back.dataset.path!==scene){const stage=place;wind.picture("s",null);picture(back,scene,img=>wind.picture("s",img),()=>moon.picture(stage));}moon.show(now,language);guest.show(snapshot.wilds?.guest,state,language);picture(pack,campBag(place));under.style.backgroundPosition=(place+1)*25+"% 0";choosePit(snapshot.wilds?.pits?.on??"common");fire.show(place);offers.show(snapshot.wilds?.flame,now,state,language,{fire:snapshot.wilds?.fire===true,meat:snapshot.materials?.meat,gold:snapshot.wallet?.gold,room:snapshot.character.maxEnergy-snapshot.character.energy});hearth.show(place,language);wind.show(place);
   for(const [id,n] of glows){
    if(id==="fire"){shine();continue;}
    const name=id==="lair"||id==="shop"?id+"-"+place:id,box=id==="eyes"?EYES:GLOWS[name];
    if(box){put(n,box);picture(n,campGlow(name));}
   }
   // Once per visit everything that can be tapped shimmers, one after another.
   if(!greeted){greeted=true;[...spots.keys(),"moon"].forEach((id,i)=>{for(const n of lights[id]??[glows.get(id)]){n.style.animationDelay=.9+i*.12+"s";n.classList.add("camp-hello");n.addEventListener("animationend",e=>{if(e.animationName.startsWith("camp-hello"))n.classList.remove("camp-hello");});}});}
   for(const {slot,name} of campLayers(snapshot.inventory?.items))picture(worn.get(slot),name&&campWolf(snapshot.character.form,name));
  },
  close(){calm();hearth.hide();fire.hide();wind.hide();moon.hide();guest.hide();watch?.disconnect();watching=false;root.hidden=true;}
 });
}
