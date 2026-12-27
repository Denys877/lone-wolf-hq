import {GIFTS,PICKS} from "./guest.mjs";
import {guestText} from "./guest-text.mjs";
import {materialName} from "./materials.mjs";
// The tracks by the fire and the story they lead to. Numbers are pixels of the
// 1024 x 1536 painting: a tap counts in box, the prints may leave it below.
export const TRAIL=Object.freeze({box:Object.freeze([504,1248,888,1392]),art:Object.freeze([504,1136,952,1520]),at:Object.freeze([704,1248]),
 // x, y of the pad, size and turn: small by the fire, larger towards the viewer.
 prints:Object.freeze([[572,1172,26,-32],[628,1190,28,-26],[640,1236,32,-36],[704,1254,34,-30],[716,1306,39,-40],[788,1326,42,-34],[804,1386,48,-42],[882,1410,52,-38]])});
export function guestGift(gift,language){
 const [[id,n]]=Object.entries(gift),t=guestText(language).ui;
 return {name:id==="gold"?t.gold:id==="xp"?t.xp:materialName(id,language),amount:n};
}
export const guestStart=(view,text)=>typeof text.start==="string"?text.start:text.start[view.after];
export function mountGuest({doc,track,card,spot,mark,act}){
 const NS="http://www.w3.org/2000/svg",[L,T,R,B]=TRAIL.art,node=(tag,attrs,to)=>{const n=doc.createElementNS(NS,tag);for(const k in attrs)n.setAttribute(k,attrs[k]);to?.append(n);return n;};
 const trail=node("svg",{class:"camp-trail",viewBox:`${L} ${T} ${R-L} ${B-T}`,"aria-hidden":"true",focusable:"false"},track);
 for(const [i,[x,y,size,turn]] of TRAIL.prints.entries()){
  const g=node("g",{transform:`translate(${x} ${y}) scale(${size/20} ${size/20*.66}) rotate(${turn})`},trail);
  g.style.animationDelay=(TRAIL.prints.length-i)*.16+"s";
  node("path",{d:"M0-1C5-1 8 4 7 7.500 6 11 2.500 9 0 9S-6 11-7 7.500C-8 4-5-1 0-1Z"},g);
  for(const [cx,cy,a] of [[-7.500,-3,-24],[-3,-7.500,-8],[3,-7.500,8],[7.500,-3,24]])node("ellipse",{cx,cy,rx:2.300,ry:3.600,transform:`rotate(${a} ${cx} ${cy})`},g);
 }
 let view=null,state={},language="ru",on=false,told=null,before=null,opened=false,drawn="";
 for(const n of [trail,spot,mark])n.toggleAttribute("hidden",true);
 card.hidden=true;
 function close(){opened=false;told=null;drawn="";card.hidden=true;card.replaceChildren();}
 function draw(){
  const t=guestText(language),result=told&&state.result===told?told:null;
  // Fresh data arrive a moment before the answer itself: wait for the ending.
  if(opened&&!result&&!view?.story&&state.busy)return;
  if(!opened||!result&&!view?.story){close();return;}
  const busy=!!(state.busy||state.pending||state.refreshRequired),key=JSON.stringify([language,busy,!!state.reconnecting,result?.guest,view]);
  if(key===drawn)return;
  drawn=key;
  const add=(tag,text,cls,to=card)=>{const n=doc.createElement(tag);n.textContent=text;if(cls)n.className=cls;to.append(n);return n;};
  card.replaceChildren();
  const shut=add("button","✕","world-close");shut.type="button";shut.setAttribute("aria-label",t.ui.close);shut.onclick=close;
  if(result){
   const story=t.stories[result.guest-1],gift=guestGift(result.gift,language);
   add("h2",story.title);add("p",story.picks[PICKS.indexOf(result.pick)][1]).setAttribute("role","status");
   add("p",t.ui.got+": "+gift.name+" +"+gift.amount,"guest-gift");
   add("p",view?.next===null?t.ui.end:t.ui.tomorrow,"world-facts");
   return;
  }
  const story=t.stories[view.story-1];
  add("h2",story.title);add("p",guestStart(view,story));
  story.picks.forEach(([label],i)=>{
   const b=add("button","","guest-pick");b.type="button";b.disabled=busy;
   add("span",label,"",b);add("small",t.ui.gift+": "+guestGift(GIFTS[view.story-1][i],language).name.toLowerCase(),"",b);
   b.onclick=()=>{for(const x of card.querySelectorAll(".guest-pick"))x.disabled=true;act("wild:guest:"+view.story+PICKS[i]);};
  });
  if(state.reconnecting){const p=add("p",t.ui.reconnect,"world-facts");p.setAttribute("role","status");}
 }
 return Object.freeze({trail,close,
  open(){opened=true;told=null;before=state.result;drawn="";card.hidden=false;draw();},
  show(guest,next,lang){
   on=true;view=guest??null;state=next??{};language=lang;
   if(opened&&state.result?.guest&&state.result!==before)told=state.result;
   for(const n of [trail,spot,mark])n.toggleAttribute("hidden",!view?.story);
   spot.setAttribute("aria-label",guestText(language).ui.tracks);
   if(opened)draw();
  },
  hide(){if(!on)return;on=false;view=null;close();for(const n of [trail,spot,mark])n.toggleAttribute("hidden",true);}
 });
}
