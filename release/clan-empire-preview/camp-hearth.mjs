// The camp fire by day and by night. One fire with three looks: by night it
// burns, by day only coals are left, and a player may light it for a while.
// It is a look and nothing else: the clock of the phone decides, no request is
// sent and no reward depends on it. The offers of the fire are in camp-flame.mjs.
export const HEARTH=Object.freeze({box:Object.freeze([0,640,1024,1424]),coals:Object.freeze([432,976,672,1136]),from:7,to:20,burn:300000,rise:2600,fall:3200});
const KEY="clan-empire-fire";
export const isDay=now=>{const h=new Date(now).getHours();return h>=HEARTH.from&&h<HEARTH.to;};
// A damaged or far-off note never keeps the fire burning.
const burning=(now,until)=>Number.isFinite(until)&&until>now&&until-now<=HEARTH.burn;
export const fireState=(now,until)=>!isDay(now)?"night":burning(now,until)?"lit":"coals";
export function nextChange(now,until){
 const d=new Date(now),h=d.getHours(),day=isDay(now);
 d.setHours(day?HEARTH.to:HEARTH.from,0,0,0);if(!day&&h>=HEARTH.to)d.setDate(d.getDate()+1);
 return day&&burning(now,until)?Math.min(until,d.getTime()):d.getTime();
}
const words={
 ru:{title:"У костра",coals:"Под пеплом ещё живёт тепло. Достаточно одной искры.",fire:"Пламя освещает лагерь. Лес хранит свои тайны.",light:"Разжечь огонь",free:"Бесплатно, на 5 минут",left:"Огонь погаснет через",m:"мин",soon:"Скоро здесь: еда на костре.",close:"Закрыть"},
 uk:{title:"Біля багаття",coals:"Під попелом ще живе тепло. Досить однієї іскри.",fire:"Полум’я освітлює табір. Ліс береже свої таємниці.",light:"Розпалити вогонь",free:"Безкоштовно, на 5 хвилин",left:"Вогонь згасне через",m:"хв",soon:"Незабаром тут: їжа на багатті.",close:"Закрити"},
 en:{title:"By the fire",coals:"Warmth still lives under the ash. One spark is enough.",fire:"The flames light the camp. The forest keeps its secrets.",light:"Light the fire",free:"Free, for 5 minutes",left:"The fire will fade in",m:"min",soon:"Coming soon: food cooked on the fire.",close:"Close"}
};
export const hearthWords=language=>words[language]??words.ru;
export function mountHearth({doc,track,cold,card,flame,offers=null,clock=Date.now}){
 const win=doc.defaultView,still=win.matchMedia?.("(prefers-reduced-motion: reduce)");
 const store=()=>{try{return win.localStorage;}catch{return null;}};
 let until=0,on=false,opened=false,language="ru",stage=null,ready=false,heat=1,goal=1,frame=0,last=0,timer=0,drawn="";
 try{until=Number(store()?.getItem(KEY));}catch{/* A closed storage only means the fire was not lit. */}
 card.hidden=true;
 function look(value){
  heat=value;flame.warm(value);
  track.style.setProperty("--fire",value.toFixed(3));
  // While the fire is catching, the coals flare up first.
  track.style.setProperty("--coals",Math.max(0,Math.min(1,.55+value*3)-Math.max(0,value-.35)/.65).toFixed(3));
  track.classList.toggle("camp-cold",value<.5);
 }
 function step(now){
  frame=0;const spent=last?Math.min(100,now-last):16;last=now;
  const next=goal>heat?Math.min(goal,heat+spent/HEARTH.rise):Math.max(goal,heat-spent/HEARTH.fall);
  look(next);
  if(next!==goal)frame=win.requestAnimationFrame(step);else last=0;
 }
 const halt=()=>{if(frame)win.cancelAnimationFrame(frame);frame=0;last=0;};
 function turn(quick){
  // Until the cold ground has arrived, the painted fire goes on burning.
  goal=!ready||fireState(clock(),until)!=="coals"?1:0;
  if(quick||still?.matches){halt();look(goal);}
  else if(goal!==heat){if(!frame)frame=win.requestAnimationFrame(step);}
 }
 function plan(){
  clearTimeout(timer);if(!on)return;
  const now=clock();timer=setTimeout(()=>{turn();draw();plan();},Math.min(nextChange(now,until)-now+200,60000));
 }
 function close(){opened=false;offers?.reset();drawn="";card.hidden=true;card.replaceChildren();}
 function light(){
  until=clock()+HEARTH.burn;
  try{store()?.setItem(KEY,String(until));}catch{/* It burns all the same. */}
  close();turn();plan();
 }
 function draw(){
  if(!opened)return;
  const t=hearthWords(language),now=clock(),state=fireState(now,until),minutes=state==="lit"?Math.max(1,Math.ceil((until-now)/60000)):0,extra=offers?.key(),key=[language,offers?.inside()?"":[state,minutes],extra].join();
  if(extra===null||key===drawn)return;
  drawn=key;
  const add=(tag,text,cls,to=card)=>{const n=doc.createElement(tag);n.textContent=text;if(cls)n.className=cls;to.append(n);return n;};
  card.replaceChildren();
  const shut=add("button","✕","world-close");shut.type="button";shut.setAttribute("aria-label",t.close);shut.onclick=close;
  card.scrollTop=0;card.hidden=false;
  if(offers?.inside()){offers.draw(add);return;}
  add("h2",t.title);add("p",state==="coals"?t.coals:t.fire);
  if(state==="coals"){const b=add("button",t.light,"clan-main");b.type="button";b.onclick=light;add("p",t.free,"world-facts");}
  if(state==="lit")add("p",t.left+" "+minutes+" "+t.m,"world-facts");
  offers?.list(add);
  add("p",t.soon,"world-facts");
 }
 function picture(value){
  if(stage===value)return;
  stage=value;ready=false;
  const img=doc.createElement("img");img.alt="";img.draggable=false;
  img.onload=()=>{if(stage!==value)return;cold.replaceChildren(img);ready=true;turn(true);};
  img.onerror=()=>{if(stage===value)stage=null;};
  img.src=new URL("./assets/scenes/ember-"+value+".webp",import.meta.url).href;
 }
 const wake=()=>{if(on&&!doc.hidden){turn(true);draw();plan();}};
 look(1);
 return Object.freeze({close,draw,
  open(){opened=true;draw();},
  show(place,lang){
   if(!on){on=true;doc.addEventListener("visibilitychange",wake);}
   language=lang;picture(place);if(!frame)turn();draw();plan();
  },
  hide(){if(!on)return;on=false;doc.removeEventListener("visibilitychange",wake);clearTimeout(timer);halt();look(goal);close();}
 });
}
