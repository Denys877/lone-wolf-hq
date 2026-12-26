import {campLayers,campWolf,campBag} from "./wolf-gear.mjs";
import {iconNode,signNode} from "./camp-art.mjs";
// The camp: a painting per stage of the lair, the player's own wolf by the fire
// and one button per object. Numbers are pixels of the 1024 x 1536 paintings, in
// which every object keeps its place: box = [left, top, right, bottom], at = the
// centre of its sign, always on the 32-pixel grid (see SIZES.md).
export const SCENE=Object.freeze({width:1024,height:1536,top:285,visible:1110});
// The wolf sits on a log between the board and the fire, behind its own backpack.
const WOLF={left:16,top:664,width:480,height:640},BAG={left:0,top:1040,width:288,height:272};
export const SPOTS=[
 {id:"lair",look:"wood",box:[345,300,790,720],at:[608,736]},
 {id:"hunt",look:"wood",box:[240,600,405,700],at:[320,640]},
 {id:"guide",look:"cloth",box:[5,320,300,580],at:[192,352]},
 {id:"quests",look:"parchment",soon:true,box:[35,575,232,900],at:[160,544]},
 {id:"clan",look:"banner",soon:true,box:[790,390,970,665],at:[864,352]},
 {id:"shop",look:"wood",box:[790,540,1024,950],at:[896,672]},
 {id:"daily",look:"wood",box:[530,855,862,980],at:[736,832]},
 {id:"rest",look:"wood",box:[425,850,640,1130],at:[576,1152]},
 {id:"craft",look:"iron",box:[620,975,925,1240],at:[832,1216]},
 {id:"bag",look:"leather",box:[22,1062,262,1295],at:[128,1312]},
 {id:"hero",look:"iron",box:[85,725,425,1285],at:[384,1312]}
];
const words={
 ru:{lair:"Ратуша",found:"Построить",hunt:"Охота",guide:"Как играть",quests:"Задания",clan:"Клан",shop:"Магазин",daily:"Награда",rest:"Отдых",craft:"Крафт",bag:"Рюкзак",hero:"Герой",soon:"скоро",gift:"есть подарок",news:"есть новое"},
 uk:{lair:"Ратуша",found:"Збудувати",hunt:"Полювання",guide:"Як грати",quests:"Завдання",clan:"Клан",shop:"Магазин",daily:"Нагорода",rest:"Відпочинок",craft:"Крафт",bag:"Рюкзак",hero:"Герой",soon:"скоро",gift:"є подарунок",news:"є нове"},
 en:{lair:"Hall",found:"Build",hunt:"Hunt",guide:"How to play",quests:"Quests",clan:"Clan",shop:"Shop",daily:"Reward",rest:"Rest",craft:"Craft",bag:"Backpack",hero:"Hero",soon:"soon",gift:"a gift is waiting",news:"something new"}
};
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
export function mountCamp({doc,open}){
 const root=doc.getElementById("camp");
 if(!root)return null;
 root.replaceChildren();
 const make=(tag,cls,to)=>{const n=doc.createElement(tag);if(cls)n.className=cls;to.append(n);return n;};
 const track=make("div","camp-track",root),back=make("div","camp-back",track);
 make("span","camp-fire",track).setAttribute("aria-hidden","true");
 const figure=make("div","camp-wolf",track),pack=make("div","camp-pack",track),sword=make("div","camp-pack",track);
 const worn=new Map(campLayers().map(({slot})=>[slot,slot==="weapon"?sword:make("div","",figure)]));
 const pct=(n,of)=>n/of*100+"%",W=SCENE.width,H=SCENE.height;
 for(const [n,at] of [[figure,WOLF],[pack,BAG],[sword,WOLF]]){n.style.left=pct(at.left,W);n.style.top=pct(at.top,H);n.style.width=pct(at.width,W);n.style.height=pct(at.height,H);}
 // The old picture stays until the new one is ready, then they cross-fade.
 function picture(to,path){
  if((to.dataset.path??null)===path)return;
  if(!path){delete to.dataset.path;to.replaceChildren();return;}
  to.dataset.path=path;
  const img=doc.createElement("img");img.alt="";img.draggable=false;
  img.onload=()=>{if(to.dataset.path!==path)return;const old=[...to.querySelectorAll("img")];to.append(img);if(old.length)img.className="camp-new";setTimeout(()=>{for(const n of old)n.remove();},900);};
  img.onerror=()=>{if(to.dataset.path===path)delete to.dataset.path;};
  img.src=new URL(path,import.meta.url).href;
 }
 const spots=new Map();let t=words.ru,badges={},place=0;
 for(const s of SPOTS){
  const b=make("button","camp-spot",track),[l,top,r,bottom]=s.box;b.type="button";b.dataset.spot=s.id;
  b.style.left=pct(l,W);b.style.top=pct(top,H);b.style.width=pct(r-l,W);b.style.height=pct(bottom-top,H);
  const plate=make("span","camp-plate camp-"+s.look,b),icon=make("i","",plate),name=make("b","",plate),note=s.soon?make("small","",plate):null,badge=make("span","home-badge",plate);
  icon.hidden=true;badge.hidden=true;badge.textContent="!";
  if(s.id==="daily")icon.append(iconNode(doc,"gift"));
  if(s.soon)b.setAttribute("aria-disabled","true");else b.onclick=()=>open(s.id);
  spots.set(s.id,{s,b,plate,icon,name,note,badge,sign:null,size:""});
 }
 const shown=()=>!root.hidden&&root.clientWidth>0;
 function layout(){
  if(!shown())return;
  const width=root.clientWidth,f=campFrame(width,root.clientHeight),px=n=>n.toFixed(1)+"px";
  track.style.width=px(W*f.scale);track.style.height=px(H*f.scale);track.style.left=px(f.left);track.style.top=px(f.top);
  track.classList.toggle("camp-narrow",f.left>1);
  for(const v of spots.values()){
   // Widths go in steps of 8, so signs of a similar word come out equal.
   v.plate.style.width="";
   const w=Math.ceil(v.plate.offsetWidth/8)*8,h=v.plate.offsetHeight,size=w+"x"+h;
   if(!w||!h)continue;
   v.plate.style.width=w+"px";
   // The sign is cut to the length of its word, so nails and corners stay round.
   if(v.size!==size){v.size=size;v.sign?.remove();v.sign=signNode(doc,v.s.id,v.s.look,Math.round(w/h*56),56);v.plate.prepend(v.sign);}
   const x=Math.min(width-w/2-9,Math.max(w/2+9,v.s.at[0]*f.scale+f.left));
   v.plate.style.left=px(x-f.left-v.s.box[0]*f.scale-w/2);v.plate.style.top=px((v.s.at[1]-v.s.box[1])*f.scale-h/2);
  }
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
   v.name.textContent=word;if(v.note)v.note.textContent=t.soon;
   v.icon.hidden=sign!=="🎁";v.badge.hidden=sign!=="!";
   v.b.classList.toggle("camp-gift",sign==="🎁");
   v.b.setAttribute("aria-label",word+(v.note?", "+t.soon:sign==="🎁"?", "+t.gift:sign?", "+t.news:""));
  }
  arrange();
 }
 return Object.freeze({mark,
  show(on,language,snapshot){
   t=words[language]??words.ru;root.hidden=!on;
   if(!on)return;
   // close() stops the observer, and the same camp can be shown again later.
   if(watch&&!watching){watching=true;watch.observe(root);}
   place=campStage(snapshot.lair);picture(back,"./assets/scenes/camp-"+place+".webp");picture(pack,campBag(place));
   for(const {slot,name} of campLayers(snapshot.inventory?.items))picture(worn.get(slot),name&&campWolf(snapshot.character.form,name));
  },
  close(){watch?.disconnect();watching=false;root.hidden=true;}
 });
}
