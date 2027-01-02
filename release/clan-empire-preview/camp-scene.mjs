import {HEADED,campCrest,campLayers,campSeat,campWolf,campBag,campVisibleGear} from "./wolf-gear.mjs";
import {iconNode} from "./camp-art.mjs";
import {mountFire} from "./camp-fire.mjs";
import {mountWind} from "./camp-wind.mjs";
import {mountHearth} from "./camp-hearth.mjs";
import {mountFlame} from "./camp-flame.mjs";
import {PITS} from "./camp-pits.mjs";
import {mountMoon} from "./camp-moon.mjs";
import {mountGuest} from "./camp-guest.mjs";
import {onCampTime} from "./camp-time.mjs";
import {CAMP_VIEWS,SPOTS,airOf,campPads,followView,glowName,homeOf,scenePath,spotOf,stageOf,windSize} from "./camp-views.mjs";
export * from "./camp-views.mjs";
const LIT=320;
const words={
 ru:{map:"Карта мира",lair:"Ратуша",found:"Построить логово",hunt:"Охота",guide:"Как играть",quests:"Задания",clan:"Клан",shop:"Магазин",daily:"Награда",fire:"Костёр",craft:"Крафт",bag:"Рюкзак",hero:"Герой",soon:"скоро",gift:"есть подарок",news:"есть новое"},
 uk:{map:"Мапа світу",lair:"Ратуша",found:"Збудувати лігво",hunt:"Полювання",guide:"Як грати",quests:"Завдання",clan:"Клан",shop:"Магазин",daily:"Нагорода",fire:"Багаття",craft:"Крафт",bag:"Рюкзак",hero:"Герой",soon:"скоро",gift:"є подарунок",news:"є нове"},
 en:{map:"World map",lair:"Hall",found:"Build the lair",hunt:"Hunt",guide:"How to play",quests:"Quests",clan:"Clan",shop:"Shop",daily:"Reward",fire:"Campfire",craft:"Craft",bag:"Backpack",hero:"Hero",soon:"soon",gift:"a gift is waiting",news:"something new"},
 ar:{map:"خريطة العالم",lair:"القاعة",found:"بناء عرين",hunt:"الصيد",guide:"كيف تلعب",quests:"المهام",clan:"العشيرة",shop:"المتجر",daily:"المكافآت",fire:"النار",craft:"الصناعة",bag:"الحقيبة",hero:"البطل",soon:"قريبًا",gift:"هدية تنتظرك",news:"هناك جديد"},
 zh:{map:"世界地图",lair:"大厅",found:"建造巢穴",hunt:"狩猎",guide:"游戏帮助",quests:"任务",clan:"氏族",shop:"商店",daily:"奖励",fire:"营火",craft:"制作",bag:"背包",hero:"英雄",soon:"即将开放",gift:"有礼物等着你",news:"有新内容"},
 fr:{map:"Carte",lair:"Salle",found:"Bâtir le repaire",hunt:"Chasse",guide:"Comment jouer",quests:"Quêtes",clan:"Clan",shop:"Boutique",daily:"Cadeau",fire:"Feu de camp",craft:"Artisanat",bag:"Sac à dos",hero:"Héros",soon:"bientôt",gift:"un cadeau t’attend",news:"du nouveau"}
};
// The level of the lair as the server has it; 0 = not founded yet.
export const denLevel=lair=>lair?.founded?lair.buildings?.find(b=>b.id==="den")?.level??1:0;
export const campStage=lair=>stageOf(denLevel(lair)),campHome=lair=>homeOf(denLevel(lair));
// The land on both sides of the painting. Only a screen that has room for it asks
// for the pictures; until both are here the edges of the painting fade out.
export const SIDES=Object.freeze(["left","right"]);
export function mountSides({doc,track,back,view=CAMP_VIEWS.night}){
 const over=doc.createElement("div");over.className="camp-over";back.after(over);
 const land=SIDES.map(side=>{const n=doc.createElement("div");n.className="camp-side camp-side-"+side;back.after(n);return {side,n};});
 let stage=null,left=0,top=0,asked=null,loaded=null,serial=0,sky=null;
 function rise(){
  const path=stage===null?null:view.over(stage);
  if(top<1||!path||sky===path)return;
  const mine=sky=path,img=doc.createElement("img");img.alt="";img.draggable=false;
  img.onload=()=>{if(sky===mine)over.replaceChildren(img);};img.onerror=()=>{if(sky===mine)sky=null;};
  img.src=new URL(scenePath(mine),import.meta.url).href;
 }
 function draw(){
  rise();
  const wide=left>=96&&!!view.side;
  if(wide&&stage!==null&&loaded!==stage&&asked!==stage){
   const mine=asked=stage,request=++serial;let rest=2;
   const got=land.map(({side,n})=>{const img=doc.createElement("img");img.alt="";img.draggable=false;img.onload=()=>{if(serial!==request||stage!==mine||--rest)return;for(const g of got)g.n.replaceChildren(g.img);loaded=mine;draw();};img.onerror=()=>{if(serial===request){asked=null;serial++;}};img.src=new URL(scenePath(view.side(mine,side)),import.meta.url).href;return {n,img};});
  }
  // Corrections overlap the centre, so never show a stale stage or a desktop
  // wing on a narrow phone (including after a live resize).
  const ready=wide&&stage!==null&&loaded===stage;
  track.classList.toggle("camp-wide",ready);
  track.classList.toggle("camp-narrow",left>1&&!ready);
 }
 return Object.freeze({look(value){view=value;},at(value){if(stage!==value){stage=value;asked=null;serial++;}draw();},frame(f){left=f.left;top=f.top;draw();}});
}
export function mountCamp({doc,open,act=()=>{},readFire=null,time}){
 const root=doc.getElementById("camp");
 if(!root)return null;
 root.replaceChildren();
 const make=(tag,cls,to)=>{const n=doc.createElement(tag);if(cls)n.className=cls;to.append(n);return n;};
 const track=make("div","camp-track",root),back=make("div","camp-back",track),eye=followView({doc,root,time,stage:()=>place,home:()=>dwelling,turn}),sides=mountSides({doc,track,back,view:eye.view}),under=make("div","camp-pitground",track),pit=make("div","camp-pit",track);
 const sheet=(cls,width,height)=>{const n=make("canvas",cls,track);n.width=width;n.height=height;n.setAttribute("aria-hidden","true");return n;};
 const still=make("div","camp-pitflame",track),fires=new Map();let flame=null,fire=null;burn();
 // The flame is cut out of its own painting: the day has one sheet, the night another.
 function burn(){
  const own=eye.view.fire,known=fires.get(own.sheet);if(known&&known.n===flame)return;
  // Only one canvas lies there: a hidden one would bring out the still flame of a bought pit.
  fire?.hide();flame?.remove();flame=known?.n??sheet("camp-flame",384,448);still.before(flame);
  fire=known?.fire??mountFire({canvas:flame,doc,fire:own});fires.set(own.sheet,{n:flame,fire});
 }
 // Each painting has a wind of its own; only that of the painting on the screen blows.
 const winds=new Map();let wind=blow();
 function blow(){
  const {id,wind:own}=eye.view;
  if(!winds.has(id)){const n=doc.createElement("canvas"),[l,top,r,b]=own.box;n.className="camp-wind";[n.width,n.height]=windSize(eye.view,doc.defaultView);n.setAttribute("aria-hidden","true");pit.after(n);put(n,own.box);winds.set(id,mountWind({canvas:n,doc,wind:own}));}
  return winds.get(id);
 }
 const moonSpot=make("button","camp-spot",track),moonCard=make("section","world-card camp-card",root),moon=mountMoon({doc,track,card:moonCard,spot:moonSpot,sky:eye.view.sky});
 moonSpot.type="button";moonSpot.dataset.spot="moon";
 // The tent or the hut of a young lair, between the air over the clearing and everything nearer.
 const home=make("div","camp-home",track);home.setAttribute("aria-hidden","true");
 const guestSpot=make("button","camp-spot",track),guestMark=make("span","home-badge camp-mark",track),guestCard=make("section","world-card camp-card",root),guest=mountGuest({doc,track,card:guestCard,spot:guestSpot,mark:guestMark,act});
 guestSpot.type="button";guestSpot.dataset.spot="guest";guestMark.textContent="!";guestMark.setAttribute("aria-hidden","true");
 const warmth=make("span","camp-fire",track);warmth.setAttribute("aria-hidden","true");
 const wish=make("span","camp-wish",track);wish.setAttribute("aria-hidden","true");wish.onanimationend=()=>wish.classList.remove("camp-lit");
 const offers=mountFlame({act,flash:()=>wish.classList.add("camp-lit"),redraw:()=>hearth.draw(),readFire,go:id=>open(id)});
 const hearth=mountHearth({doc,card:make("section","world-card camp-card",root),offers});
 const glows=new Map([...SPOTS.map(s=>s.id),"eyes"].map(id=>[id,make("div",id==="eyes"?"camp-eyes":"camp-glow",track)]));
 const seat=make("div","camp-seat",track),figure=make("div","camp-wolf",track),guard=make("div","camp-shield",track),pack=make("div","camp-pack",track);
 const lining=make("div","",figure),worn=new Map(campLayers().map(({slot})=>[slot,make("div","",figure)])),hat=make("div","",figure);
 // Numbers of a view are pixels of its painting.
 function pct(n,of){return n/of*100+"%";}
 function pin(n,[x,y]){n.style.left=pct(x,eye.view.width);n.style.top=pct(y,eye.view.height);}
 function put(n,[l,top,r,bottom]){pin(n,[l,top]);n.style.width=pct(r-l,eye.view.width);n.style.height=pct(bottom-top,eye.view.height);}
 // The old picture stays until the new one is ready, then they cross-fade.
 // at: where on the sheet it lies, for a picture that is smaller than the sheet.
 function picture(to,path,done,seen,at){
  const key=path&&at?path+" "+Object.values(at).join(" "):path;
  if((to.dataset.path??null)===key)return;
  if(!path){delete to.dataset.path;to.replaceChildren();return;}
  to.dataset.path=key;
  const img=doc.createElement("img");img.alt="";img.draggable=false;if(at)Object.assign(img.style,at);
  // The loading screen waits for what lies in the camp: the painting and the tent or the hut on it are there, unseen, from the start.
  if((to===back||to===home)&&!to.firstChild){img.style.visibility="hidden";to.append(img);}
  img.onload=()=>{if(to.dataset.path!==key)return;const old=[...to.querySelectorAll("img")].filter(n=>n!==img);img.style.visibility="";to.append(img);seen?.();if(old.length)img.className="camp-new";setTimeout(()=>{for(const n of old)n.remove();if(to.dataset.path===key)done?.(img);},900);};
  img.onerror=()=>{img.remove();if(to.dataset.path===key)delete to.dataset.path;};
  img.src=new URL(path,import.meta.url).href;
 }
 // The pit under the fire. The painted one stays until both pictures of a
 // bought pit are here; the flame goes on above it.
 let pitOn="common",asked=null;
 for(const n of [under,pit,still])n.setAttribute("aria-hidden","true");
 function lay(id){
  pitOn=id;const {pits,raise,fire:{box,sheet:cells}}=eye.view,art=pits[id],own=!!art,[l,top,r,bottom]=box;
  track.classList.toggle("camp-ownpit",own);fire.alone(own);if(own)put(pit,art);else pit.replaceChildren();
  for(const n of [flame,still])put(n,own?[l,top-raise,r,bottom-raise]:box);
  put(under,box);
  if(own)for(const n of [under,still])n.style.backgroundImage='url("'+new URL(scenePath(cells),import.meta.url).href+'")';
 }
 function choosePit(id){
  if(asked===id)return;
  asked=id;
  if(!PITS[id]?.art){lay("common");shine();return;}
  const parts=[id,id+"-lit"].map((name,i)=>{const img=doc.createElement("img");img.alt="";img.draggable=false;if(i)img.className="camp-pit-lit";return {img,src:new URL("./assets/scenes/pit/"+name+".webp",import.meta.url).href};});
  let left=2;
  for(const {img,src} of parts){img.onload=()=>{if(asked!==id||--left)return;pit.replaceChildren(...parts.map(x=>x.img));lay(id);shine();};img.onerror=()=>{if(asked===id)asked=null;};img.src=src;}
 }
 function shine(){const n=glows.get("fire"),{pits,glows:lit,glow}=eye.view,art=pits[pitOn];put(n,art??lit.fire);picture(n,scenePath(glow(art?"pit-"+pitOn:"fire")));}
 const spots=new Map(),hint=make("p","camp-hint",root);hint.hidden=true;hint.setAttribute("role","status");
 let t=words.ru,clans=false,world=false,badges={},place=0,level=0,dwelling=null,laid=0,timer=0,greeted=false;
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
  const b=make("button","camp-spot",track);b.type="button";b.dataset.spot=s.id;
  const badge=s.at?make("span","home-badge camp-mark",track):null;
  if(badge){badge.hidden=true;badge.setAttribute("aria-hidden","true");}
  b.onclick=()=>tap(s);b.onfocus=()=>{if(b.matches(":focus-visible"))light(s.id,true);};b.onblur=()=>{if(!timer)light(s.id,false);};
  spots.set(s.id,{s,b,badge,sign:""});
 }
 // On low screens the moon hangs close to the lair, so it is tapped first.
 track.append(moonSpot,guestSpot,guestMark);
 // Everything takes its place in the painting of the view that is on.
 function settle(){
  const {view}=eye,{day,wolf,bag,sky,trail,light,fire:flames}=view;
  track.classList.toggle("camp-day",day);sides.look(view);moon.over(sky);
  for(const n of [seat,figure,guard])put(n,wolf);
  put(pack,bag);put(home,view.home.box);for(const n of moon.sheets)put(n,sky.box);
  put(guest.trail,trail.art);put(guestSpot,trail.box);pin(guestMark,trail.at);
  for(const n of [warmth,wish])pin(n,light);
  for(const n of [under,still])n.style.backgroundSize=flames.cells*100+"% 100%";
  lay(pitOn);
  spread();
 }
 function spread(){laid=place;for(const [id,{b,badge}] of spots){const s=spotOf(eye.view,id,place);cut(b,s);if(badge)pin(badge,s.at);}}
 // The screen was turned or resized and the painting for its new shape is here:
 // img takes the place of the old one at once, together with all that lies in it.
 let shownLast=null,drawn=null,tent=null;
 function turn(img,stage,house){
  wind.picture("s",null);wind.hide();wind=blow();burn();for(const n of [back,home]){delete n.dataset.path;n.replaceChildren();}
  drawn=img?scenePath(eye.view.scene(stage)):null;
  if(house){home.dataset.path=house.path;home.append(house.img);}
  settle();
  if(img){back.dataset.path=scenePath(eye.view.scene(stage));back.append(img);wind.picture("s",img);moon.picture(stage);sides.at(stage);}
  if(shownLast&&!root.hidden)paint(...shownLast);
  if(img)layout();
 }
 settle();
 const shown=()=>!root.hidden&&root.clientWidth>0;
 function layout(){
  if(!shown())return;
  eye.look();
  const {view}=eye,f=view.frame(root.clientWidth,root.clientHeight,campPads(root)),px=n=>n.toFixed(1)+"px";
  track.style.width=px(view.width*f.scale);track.style.height=px(view.height*f.scale);track.style.left=px(f.left);track.style.top=px(f.top);
  sides.frame(f);moon.frame(f);
  for(const [id,{b}] of spots){const s=spotOf(view,id,place);if(s.wide)cut(b,f.left>=96?s.wide:s);}
 }
 const watch=doc.defaultView.ResizeObserver?new doc.defaultView.ResizeObserver(layout):null;
 let watching=false;
 // Day and night change in the settings, while the camp is out of sight: the other painting is fetched at once.
 let deaf=null;const turnTime=()=>{if(shownLast)eye.look();};
 // The top panel is emptied and refilled during a render, so the free height is
 // only true once the render is over; this still runs before the next paint.
 let frame=0;
 const arrange=()=>{frame||=doc.defaultView.requestAnimationFrame(()=>{frame=0;layout();});};
 function mark(value=badges){
  badges=value;
  for(const [id,v] of spots){
   const sign=badges[id]??"",word=id==="lair"&&!level?t.found:t[id];
   if(v.badge&&v.sign!==sign){v.sign=sign;v.badge.hidden=!sign;v.badge.classList.toggle("home-gift",sign==="🎁");if(sign==="🎁")v.badge.replaceChildren(iconNode(doc,"gift"));else v.badge.textContent=sign;}
   v.b.setAttribute("aria-label",word+(later(v.s)?", "+t.soon:sign==="🎁"?", "+t.gift:sign?", "+t.news:""));
  }
  for(const {s,b} of spots.values())if(later(s))b.setAttribute("aria-disabled","true");else b.removeAttribute("aria-disabled");
  const {b,badge}=spots.get("map");b.hidden=!world;if(!world)badge.hidden=true;
  arrange();
 }
 function locate({lair}){level=denLevel(lair);place=stageOf(level);dwelling=homeOf(level);}
 // The painting, the wolf and everything that lives in the camp.
 function paint(language,snapshot,now,state){
  const {view}=eye;
  locate(snapshot);if(laid!==place)spread();
  const scene=scenePath(view.scene(place)),house=dwelling&&scenePath(view.home.picture(dwelling));
  // The hut stays until the painting of the hall is here, then it fades with the clearing.
  if(house||drawn===scene)picture(home,house);
  home.classList.toggle("camp-gone",!house&&drawn===scene);
  // A new wolf has its tent at hand before the lair is founded, so it stands there at once.
  if(!level){const path=new URL(scenePath(view.home.picture(homeOf(1))),import.meta.url).href;if(tent?.src!==path){tent=doc.createElement("img");tent.src=path;}}
  if(back.dataset.path!==scene){const stage=place,air=wind;air.picture("s",null);picture(back,scene,img=>{air.picture("s",img);if(!dwelling)picture(home,null);},()=>{drawn=scene;if(!dwelling)home.classList.add("camp-gone");moon.picture(stage);sides.at(stage);});}
  moon.show(now,language);guest.show(snapshot.wilds?.guest,state,language);picture(pack,campBag);
  for(const n of [under,still])n.style.backgroundPosition=(n===under?view.cell(place)/(view.fire.cells-1)*100:0)+"% 0";
  choosePit(snapshot.wilds?.pits?.on??"common");fire.show(view.cell(place));
  offers.show(snapshot.wilds?.flame,now,state,language,{fire:snapshot.wilds?.fire===true,meat:snapshot.materials?.meat,gold:snapshot.wallet?.gold,room:snapshot.character.maxEnergy-snapshot.character.energy});hearth.show(language);wind.show(airOf(dwelling,place));
  for(const [id,n] of glows){
   if(id==="fire"){shine();continue;}
   const own=id==="lair"&&dwelling,name=glowName(view,id,place),at=own?view.home.box:view.glows[name]??(id==="eyes"?view.eyes:null);
   if(at){put(n,at);picture(n,scenePath(own?"home/"+own+"-lit":view.glow(name)));}
  }
  const {form}=snapshot.character,items=campVisibleGear(snapshot.inventory?.items),crest=campCrest(form,items);
  // By day the log is part of the painting.
  picture(seat,view.seat?campSeat(form,items):null);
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
 }
 return Object.freeze({mark,
  show(on,language,snapshot,now=0,state={}){
   t=words[language]??words.ru;root.hidden=!on;
   if(!on){calm();plain();fire.hide();wind.hide();moon.hide();guest.hide();hearth.hide();return;}
   // close() stops the observer, and the same camp can be shown again later.
   deaf??=onCampTime(turnTime);
   if(watch&&!watching){watching=true;watch.observe(root);}
   clans=snapshot.lair?.clans===true;world=!!snapshot.lair?.map;
   if(!shownLast){locate(snapshot);eye.look(true);}
   shownLast=[language,snapshot,now,state];paint(...shownLast);
   // Once per visit everything that can be tapped shimmers, one after another.
   if(!greeted){greeted=true;[...spots.keys(),"moon"].forEach((id,i)=>{for(const n of lights[id]??[glows.get(id)]){n.style.animationDelay=.9+i*.12+"s";n.classList.add("camp-hello");n.addEventListener("animationend",e=>{if(e.animationName.startsWith("camp-hello"))n.classList.remove("camp-hello");});}});}
  },
  close(){calm();hearth.hide();fire.hide();wind.hide();moon.hide();guest.hide();watch?.disconnect();watching=false;root.hidden=true;deaf?.();deaf=null;}
 });
}
