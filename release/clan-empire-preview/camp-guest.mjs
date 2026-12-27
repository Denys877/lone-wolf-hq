import {GIFTS,PICKS} from "./guest.mjs";
import {guestText} from "./guest-text.mjs";
import {materialName} from "./materials.mjs";
// The tracks by the fire and the story they lead to. Numbers are pixels of the
// 1024 x 1536 painting: a tap counts in box, the prints may leave it below.
export const TRAIL=Object.freeze({box:Object.freeze([504,1224,888,1392]),art:Object.freeze([496,1136,960,1456]),at:Object.freeze([704,1248]),
 // The five prints of scenes/tracks.webp: x, y, width and height in the sheet, then x, y in the trail.
 sheet:Object.freeze([752,592]),scale:.416,prints:Object.freeze([[0,0,185,139,44,9],[0,144,218,172,162,97],[224,0,248,196,248,229],[0,336,306,251,457,298],[312,208,436,371,674,421]])});
export function guestGift(gift,language){
 const [[id,n]]=Object.entries(gift),t=guestText(language).ui;
 return {name:id==="gold"?t.gold:id==="xp"?t.xp:materialName(id,language),amount:n};
}
export const guestStart=(view,text)=>typeof text.start==="string"?text.start:text.start[view.after];
export function mountGuest({doc,track,card,spot,mark,act}){
 const NS="http://www.w3.org/2000/svg",[L,T,R,B]=TRAIL.art,node=(tag,attrs,to)=>{const n=doc.createElementNS(NS,tag);for(const k in attrs)n.setAttribute(k,attrs[k]);to?.append(n);return n;};
 const trail=node("svg",{class:"camp-trail",viewBox:`${L} ${T} ${R-L} ${B-T}`,"aria-hidden":"true",focusable:"false"},track);
 const [sheetW,sheetH]=TRAIL.sheet,k=TRAIL.scale;
 for(const [i,[sx,sy,w,h,x,y]] of TRAIL.prints.entries()){
  const print=node("svg",{x:L+x*k,y:T+y*k,width:w*k,height:h*k,viewBox:`${sx} ${sy} ${w} ${h}`},trail);
  print.style.animationDelay=(TRAIL.prints.length-i)*.24+"s";
  node("image",{href:"./assets/scenes/tracks.webp",width:sheetW,height:sheetH},print);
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
