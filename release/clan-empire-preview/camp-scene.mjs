import {HEADED,campCrest,campLayers,campSeat,campWolf,campBag,campVisibleGear} from "./wolf-gear.mjs";
import {iconNode} from "./camp-art.mjs";
import {FIRE,mountFire} from "./camp-fire.mjs";
import {WIND,mountWind} from "./camp-wind.mjs";
import {mountHearth} from "./camp-hearth.mjs";
import {mountFlame} from "./camp-flame.mjs";
import {PITS,RAISE} from "./camp-pits.mjs";
import {SKY,mountMoon} from "./camp-moon.mjs";
import {TRAIL,mountGuest} from "./camp-guest.mjs";
// The camp: a painting per stage of the lair and the player's own wolf by the
// fire. There are no signs: a tapped object lights up and opens its section.
// Numbers are pixels of the 1024 x 1536 paintings, in which every object keeps
// its place: box = [left, top, right, bottom] is where a tap counts, at = the
// centre of its mark ("!" or a gift), always on the 32-pixel grid (see SIZES.md).
// over = the sky that goes on above the painting, for a screen taller than it is.
export const SCENE=Object.freeze({width:1024,height:1536,top:285,visible:1110,over:400});
// The wolf sits on a log between the board and the fire, its backpack leans on the stump.
export const WOLF={left:16,top:664,width:480,height:640},BAG={left:832,top:1056,width:184,height:206};
// Light in the shape of an object, laid over the painting: [left, top, right, bottom].
export const GLOWS=Object.freeze({guide:[108,360,324,588],map:[12,564,256,756],quests:[8,692,260,928],daily:[508,828,880,988],fire:[412,908,688,1140],"craft-0":[608,952,944,1256],"craft-1":[600,944,936,1256],"craft-2":[576,956,968,1264],"craft-3":[580,956,980,1260],hunt:[220,512,392,716],"shop-0":[768,528,1316,976],"shop-1":[748,532,1304,988],"shop-2":[768,512,1320,988],"shop-3":[760,500,1336,988],"lair-0":[376,448,772,780],"lair-1":[376,448,772,780],"lair-2":[304,316,788,756],"lair-3":[320,204,964,732],"clan-0":[768,376,988,688],"clan-1":[768,368,992,688],"clan-2":[776,384,976,692],"clan-3":[772,380,992,692]});
const EYES=[248,552,364,672];
// Later objects lie over earlier ones. shape cuts a box down to the object itself.
export const SPOTS=[
 {id:"lair",box:[400,300,790,784],at:[608,672]},
 {id:"clan",box:[784,384,976,680],at:[864,384]},
 {id:"guide",box:[8,380,284,580],at:[288,384]},
 // One board, two buttons: the map above its middle beam, the notes below it.
 {id:"map",box:[8,556,264,724],at:[224,608]},
 {id:"quests",box:[8,724,264,908],at:[96,800]},
 {id:"hunt",box:[228,532,404,704],at:[352,576]},
 {id:"shop",box:[744,540,1024,968],shape:[[84,0],[100,0],[100,100],[42,100],[0,82],[36,38]],
  // With the land beside the painting the whole tent is there to tap.
  wide:{box:[744,540,1320,968],shape:[[42,0],[48,0],[82,35],[100,78],[86,100],[20,100],[0,82],[17,38]]}},
 {id:"daily",box:[532,824,864,992],at:[768,864]},
 {id:"fire",box:[432,912,664,1116],at:[480,960]},
 {id:"craft",box:[640,964,928,1220]},
 {id:"hero",box:[56,680,488,1304],at:[352,768],shape:[[30,0],[64,0],[66,28],[86,40],[90,66],[100,100],[0,100],[0,52],[12,30],[30,24]]},
 {id:"bag",box:[840,1064,1008,1264]}
];
const LIT=320;
const words={
 ru:{map:"Карта мира",lair:"Ратуша",found:"Построить логово",hunt:"Охота",guide:"Как играть",quests:"Задания",clan:"Клан",shop:"Магазин",daily:"Награда",fire:"Костёр",craft:"Крафт",bag:"Рюкзак",hero:"Герой",soon:"скоро",gift:"есть подарок",news:"есть новое"},
 uk:{map:"Мапа світу",lair:"Ратуша",found:"Збудувати лігво",hunt:"Полювання",guide:"Як грати",quests:"Завдання",clan:"Клан",shop:"Магазин",daily:"Нагорода",fire:"Багаття",craft:"Крафт",bag:"Рюкзак",hero:"Герой",soon:"скоро",gift:"є подарунок",news:"є нове"},
 en:{map:"World map",lair:"Hall",found:"Build the lair",hunt:"Hunt",guide:"How to play",quests:"Quests",clan:"Clan",shop:"Shop",daily:"Reward",fire:"Campfire",craft:"Craft",bag:"Backpack",hero:"Hero",soon:"soon",gift:"a gift is waiting",news:"something new"},
 ar:{map:"خريطة العالم",lair:"القاعة",found:"بناء عرين",hunt:"الصيد",guide:"كيف تلعب",quests:"المهام",clan:"العشيرة",shop:"المتجر",daily:"المكافآت",fire:"النار",craft:"الصناعة",bag:"الحقيبة",hero:"البطل",soon:"قريبًا",gift:"هدية تنتظرك",news:"هناك جديد"},
 zh:{map:"世界地图",lair:"大厅",found:"建造巢穴",hunt:"狩猎",guide:"游戏帮助",quests:"任务",clan:"氏族",shop:"商店",daily:"奖励",fire:"营火",craft:"制作",bag:"背包",hero:"英雄",soon:"即将开放",gift:"有礼物等着你",news:"有新内容"},
 fr:{map:"Carte",lair:"Salle",found:"Bâtir le repaire",hunt:"Chasse",guide:"Comment jouer",quests:"Quêtes",clan:"Clan",shop:"Boutique",daily:"Cadeau",fire:"Feu de camp",craft:"Artisanat",bag:"Sac à dos",hero:"Héros",soon:"bientôt",gift:"un cadeau t’attend",news:"du nouveau"}
};
export const campGlow=name=>"./assets/scenes/glow/"+name+".webp";
// Field (nothing built, or only the free first level), hut (2-3), hall with a palisade (4-9), fortress (10).
export const stageOf=level=>level<2?0:level<4?1:level<10?2:3;
export function campStage(lair){
 return stageOf(lair?.founded?lair.buildings?.find(b=>b.id==="den")?.level??1:0);
}
// Fills the screen and cuts only sky first. A very wide or low screen gets the
// whole camp with the land on both sides of it instead of a slice, a tall one the
// whole camp with more sky over it; top is then the height of that sky.
export function campFrame(width,height){
 const s=Math.min(Math.max(width/SCENE.width,height/(SCENE.height+SCENE.over)),height/SCENE.visible),extra=SCENE.height*s-height;
 return {scale:s,left:(width-SCENE.width*s)/2,top:-Math.min(extra,SCENE.top*s)};
}
// The land on both sides of the painting. Only a screen that has room for it asks
// for the pictures; until both are here the edges of the painting fade out.
export const SIDES=Object.freeze(["left","right"]);
export function mountSides({doc,track,back}){
 const over=doc.createElement("div");over.className="camp-over";back.after(over);
 const land=SIDES.map(side=>{const n=doc.createElement("div");n.className="camp-side camp-side-"+side;back.after(n);return {side,n};});
 let stage=null,left=0,top=0,asked=null,loaded=null,serial=0,sky=null;
 function rise(){
  if(top<1||stage===null||sky===stage)return;
  const mine=sky=stage,img=doc.createElement("img");img.alt="";img.draggable=false;
  img.onload=()=>{if(sky===mine)over.replaceChildren(img);};img.onerror=()=>{if(sky===mine)sky=null;};
  img.src=new URL("./assets/scenes/camp-"+mine+"-over.webp",import.meta.url).href;
 }
 function draw(){
  rise();
  const wide=left>=96;
  if(wide&&stage!==null&&loaded!==stage&&asked!==stage){
   const mine=asked=stage,request=++serial;let rest=2;
   const got=land.map(({side,n})=>{const img=doc.createElement("img");img.alt="";img.draggable=false;img.onload=()=>{if(serial!==request||stage!==mine||--rest)return;for(const g of got)g.n.replaceChildren(g.img);loaded=mine;draw();};img.onerror=()=>{if(serial===request){asked=null;serial++;}};img.src=new URL("./assets/scenes/camp-"+mine+"-"+side+".webp",import.meta.url).href;return {n,img};});
  }
  // Corrections overlap the centre, so never show a stale stage or a desktop
  // wing on a narrow phone (including after a live resize).
  const ready=wide&&stage!==null&&loaded===stage;
  track.classList.toggle("camp-wide",ready);
  track.classList.toggle("camp-narrow",left>1&&!ready);
 }
 return Object.freeze({at(value){if(stage!==value){stage=value;asked=null;serial++;}draw();},frame(f){left=f.left;top=f.top;draw();}});
}
export function mountCamp({doc,open,act=()=>{},readFire=null}){
 const root=doc.getElementById("camp");
 if(!root)return null;
 root.replaceChildren();
 const make=(tag,cls,to)=>{const n=doc.createElement(tag);if(cls)n.className=cls;to.append(n);return n;};
 const track=make("div","camp-track",root),back=make("div","camp-back",track),sides=mountSides({doc,track,back}),under=make("div","camp-pitground",track),pit=make("div","camp-pit",track);
 const sheet=(cls,width,height)=>{const n=make("canvas",cls,track);n.width=width;n.height=height;n.setAttribute("aria-hidden","true");return n;};
 const air=sheet("camp-wind",1024,528),flame=sheet("camp-flame",384,448),wind=mountWind({canvas:air,doc}),fire=mountFire({canvas:flame,doc}),still=make("div","camp-pitflame",track);
 const moonSpot=make("button","camp-spot",track),moonCard=make("section","world-card camp-card",root),moon=mountMoon({doc,track,card:moonCard,spot:moonSpot});
 moonSpot.type="button";moonSpot.dataset.spot="moon";
 const guestSpot=make("button","camp-spot",track),guestMark=make("span","home-badge camp-mark",track),guestCard=make("section","world-card camp-card",root),guest=mountGuest({doc,track,card:guestCard,spot:guestSpot,mark:guestMark,act});
 guestSpot.type="button";guestSpot.dataset.spot="guest";guestMark.textContent="!";guestMark.setAttribute("aria-hidden","true");
 make("span","camp-fire",track).setAttribute("aria-hidden","true");
 const wish=make("span","camp-wish",track);wish.setAttribute("aria-hidden","true");wish.onanimationend=()=>wish.classList.remove("camp-lit");
 const offers=mountFlame({act,flash:()=>wish.classList.add("camp-lit"),redraw:()=>hearth.draw(),readFire,go:id=>open(id)});
 const hearth=mountHearth({doc,card:make("section","world-card camp-card",root),offers});
 const glows=new Map([...SPOTS.map(s=>s.id),"eyes"].map(id=>[id,make("div",id==="eyes"?"camp-eyes":"camp-glow",track)]));
 const seat=make("div","camp-seat",track),figure=make("div","camp-wolf",track),guard=make("div","camp-shield",track),pack=make("div","camp-pack",track);
 const lining=make("div","",figure),worn=new Map(campLayers().map(({slot})=>[slot,make("div","",figure)])),hat=make("div","",figure);
 const pct=(n,of)=>n/of*100+"%",W=SCENE.width,H=SCENE.height;
 const put=(n,[l,top,r,bottom])=>{n.style.left=pct(l,W);n.style.top=pct(top,H);n.style.width=pct(r-l,W);n.style.height=pct(bottom-top,H);};
 for(const [n,at] of [[seat,WOLF],[figure,WOLF],[guard,WOLF],[pack,BAG]])put(n,[at.left,at.top,at.left+at.width,at.top+at.height]);
 for(const n of track.querySelectorAll(".camp-sky,.camp-moon"))put(n,SKY.box);
 put(guest.trail,TRAIL.art);put(guestSpot,TRAIL.box);guestMark.style.left=pct(TRAIL.at[0],W);guestMark.style.top=pct(TRAIL.at[1],H);
 put(air,WIND.box);put(flame,FIRE.box);put(under,FIRE.box);
 // The old picture stays until the new one is ready, then they cross-fade.
 // at: where on the sheet it lies, for a picture that is smaller than the sheet.
 function picture(to,path,done,seen,at){
  const key=path&&at?path+" "+Object.values(at).join(" "):path;
  if((to.dataset.path??null)===key)return;
  if(!path){delete to.dataset.path;to.replaceChildren();return;}
  to.dataset.path=key;
  const img=doc.createElement("img");img.alt="";img.draggable=false;if(at)Object.assign(img.style,at);
  img.onload=()=>{if(to.dataset.path!==key)return;const old=[...to.querySelectorAll("img")];to.append(img);seen?.();if(old.length)img.className="camp-new";setTimeout(()=>{for(const n of old)n.remove();if(to.dataset.path===key)done?.(img);},900);};
  img.onerror=()=>{if(to.dataset.path===key)delete to.dataset.path;};
  img.src=new URL(path,import.meta.url).href;
 }
 // The pit under the fire. The painted one stays until both pictures of a
 // bought pit are here; the flame goes on above it.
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
 const lights={hero:[figure,guard],bag:[pack],moon:[moon.face],guest:[guest.trail]};
 function light(id,on){for(const n of lights[id]??[glows.get(id)])n.classList.toggle("camp-lit",on);}
 const plain=()=>{for(const n of track.querySelectorAll(".camp-hello"))n.classList.remove("camp-hello");};
 function calm(){clearTimeout(timer);timer=0;hint.hidden=true;for(const id of [...spots.keys(),"moon","guest"])light(id,false);}
 // The clan waits for its database; until then the banner only promises it.
 const later=s=>s.id==="clan"&&!clans;
 function tap(s){
  moon.close();guest.close();hearth.close();
  if(timer&&!hint.hidden)calm();
  if(timer)return;
  plain();light(s.id,true);
  if(later(s)){hint.textContent=t[s.id]+": "+t.soon;hint.hidden=false;timer=setTimeout(calm,1600);return;}
  timer=setTimeout(()=>{calm();if(s.id==="moon")moon.open();else if(s.id==="guest")guest.open();else if(s.id==="fire")hearth.open();else open(s.id);},LIT);
 }
 for(const [id,b] of [["moon",moonSpot],["guest",guestSpot]]){b.onclick=()=>tap({id});b.onfocus=()=>{if(b.matches(":focus-visible"))light(id,true);};b.onblur=()=>{if(!timer)light(id,false);};}
 const cut=(b,{box,shape})=>{put(b,box);if(shape)b.style.clipPath="polygon("+shape.map(p=>p.map(n=>n+"%").join(" ")).join(",")+")";};
 for(const s of SPOTS){
  const b=make("button","camp-spot",track);b.type="button";b.dataset.spot=s.id;cut(b,s);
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
  sides.frame(f);moon.frame(f);
  for(const {s,b} of spots.values())if(s.wide)cut(b,f.left>=96?s.wide:s);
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
  const {b,badge}=spots.get("map");b.hidden=!world;if(!world)badge.hidden=true;
  arrange();
 }
 return Object.freeze({mark,
  show(on,language,snapshot,now=0,state={}){
   t=words[language]??words.ru;root.hidden=!on;
   if(!on){calm();plain();fire.hide();wind.hide();moon.hide();guest.hide();hearth.hide();return;}
   // close() stops the observer, and the same camp can be shown again later.
   if(watch&&!watching){watching=true;watch.observe(root);}
   place=campStage(snapshot.lair);clans=snapshot.lair?.clans===true;world=!!snapshot.lair?.map;const scene="./assets/scenes/camp-"+place+".webp";if(back.dataset.path!==scene){const stage=place;wind.picture("s",null);picture(back,scene,img=>wind.picture("s",img),()=>{moon.picture(stage);sides.at(stage);});}moon.show(now,language);guest.show(snapshot.wilds?.guest,state,language);picture(pack,campBag);under.style.backgroundPosition=(place+1)*25+"% 0";choosePit(snapshot.wilds?.pits?.on??"common");fire.show(place);offers.show(snapshot.wilds?.flame,now,state,language,{fire:snapshot.wilds?.fire===true,meat:snapshot.materials?.meat,gold:snapshot.wallet?.gold,room:snapshot.character.maxEnergy-snapshot.character.energy});hearth.show(language);wind.show(place);
   for(const [id,n] of glows){
    if(id==="fire"){shine();continue;}
    const name=["lair","shop","craft","clan"].includes(id)?id+"-"+place:id,box=id==="eyes"?EYES:GLOWS[name];
    if(box){put(n,box);picture(n,campGlow(name));}
   }
   // Once per visit everything that can be tapped shimmers, one after another.
   if(!greeted){greeted=true;[...spots.keys(),"moon"].forEach((id,i)=>{for(const n of lights[id]??[glows.get(id)]){n.style.animationDelay=.9+i*.12+"s";n.classList.add("camp-hello");n.addEventListener("animationend",e=>{if(e.animationName.startsWith("camp-hello"))n.classList.remove("camp-hello");});}});}
   const {form}=snapshot.character,items=campVisibleGear(snapshot.inventory?.items),crest=campCrest(form,items);
   picture(seat,campSeat(form,items));
   for(const {slot,name} of campLayers(items))picture(worn.get(slot),name&&campWolf(form,name));
   // The head ends at the edge of a helmet only once the helmet is there.
   const trim=()=>{for(const slot of HEADED)worn.get(slot).style.clipPath=crest.cut;};
   if(!crest.helmet)trim();
   picture(lining,crest.lining?.path??null,null,null,crest.lining?.at);picture(hat,crest.helmet?.path??null,null,trim,crest.helmet?.at);
   const ground=crest.shield?.ground;
   if(!ground)guard.classList.remove("camp-grounded");
   picture(guard,crest.shield?.path??null,null,()=>{if(ground){
    for(const [key,value] of Object.entries(ground))guard.style.setProperty("--shield-"+key,value);
    guard.classList.add("camp-grounded");
   }},crest.shield?.at);
  },
  close(){calm();hearth.hide();fire.hide();wind.hide();moon.hide();guest.hide();watch?.disconnect();watching=false;root.hidden=true;}
 });
}
