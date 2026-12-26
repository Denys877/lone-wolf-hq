import {iconNode,signNode} from "./camp-art.mjs";
// The camp picture with one button per object. Positions are in pixels of the
// 1280 x 720 drawing: [left, top, right, bottom] of the object and of its plate.
// Plates cover the names painted in the picture, so they follow the language.
const W=1280,H=720,START=430;
export const SPOTS=[
 {id:"lair",look:"wood",box:[440,20,900,385],plate:[807,75,984,129]},
 {id:"guide",look:"cloth",box:[118,28,285,212],plate:[282,92,447,148]},
 {id:"quests",look:"parchment",soon:true,box:[30,240,208,475],plate:[33,184,209,240]},
 {id:"clan",look:"banner",soon:true,box:[1062,25,1250,340],plate:[1036,217,1228,272]},
 {id:"shop",look:"wood",box:[1060,290,1280,690],plate:[1086,384,1266,438]},
 {id:"daily",look:"wood",box:[710,385,1048,500],plate:[824,319,1038,374]},
 {id:"hunt",look:"wood",box:[520,370,720,610],plate:[571,608,763,663]},
 {id:"hero",look:"iron",box:[195,218,518,680],plate:[434,276,654,331]},
 {id:"craft",look:"iron",box:[768,488,955,690],plate:[907,570,1129,626]},
 {id:"bag",look:"leather",box:[0,478,165,680],plate:[94,601,298,657]}
];
const words={
 ru:{lair:["Ратуша","Логово и казармы"],guide:["Как играть","Обучение"],quests:["Задания","Скоро"],clan:["Клан","Скоро"],shop:["Магазин","Вещи · Зелья"],daily:["Ежедневный вход","Награда за 7 дней"],hunt:["Охота","Бои · Боссы"],hero:["Герой","Снаряжение · Сила"],craft:["Крафт","Создание вещей"],bag:["Рюкзак","Вещи · Зелья"],camp:"Лагерь",prev:"Левее",next:"Правее",gift:"есть подарок",news:"есть новое"},
 uk:{lair:["Ратуша","Лігво й казарми"],guide:["Як грати","Навчання"],quests:["Завдання","Скоро"],clan:["Клан","Скоро"],shop:["Магазин","Речі · Зілля"],daily:["Щоденний вхід","Нагорода за 7 днів"],hunt:["Полювання","Бої · Боси"],hero:["Герой","Спорядження · Сила"],craft:["Крафт","Створення речей"],bag:["Рюкзак","Речі · Зілля"],camp:"Табір",prev:"Ліворуч",next:"Праворуч",gift:"є подарунок",news:"є нове"},
 en:{lair:["Hall","Lair and barracks"],guide:["How to play","First steps"],quests:["Quests","Soon"],clan:["Clan","Soon"],shop:["Shop","Gear · Potions"],daily:["Daily check-in","7-day reward"],hunt:["Hunt","Fights · Bosses"],hero:["Hero","Gear · Strength"],craft:["Craft","Make items"],bag:["Backpack","Items · Potions"],camp:"Camp",prev:"Left",next:"Right",gift:"a gift is waiting",news:"something new"}
};
export function mountCamp({doc,open}){
 const root=doc.getElementById("camp");
 if(!root)return null;
 root.querySelector(".camp-view")?.remove();for(const n of root.querySelectorAll(".camp-arrow"))n.remove();
 const make=(tag,cls,to)=>{const n=doc.createElement(tag);if(cls)n.className=cls;to.append(n);return n;};
 const view=make("div","camp-view",root),track=make("div","camp-track",view),art=make("img","",track);
 art.src=new URL("./assets/scenes/camp.webp",import.meta.url).href;art.alt="";art.draggable=false;
 make("span","camp-fire",track).setAttribute("aria-hidden","true");
 const place=(n,[l,t,r,b],[x,y,w,h])=>{n.style.left=(l-x)/w*100+"%";n.style.top=(t-y)/h*100+"%";n.style.width=(r-l)/w*100+"%";n.style.height=(b-t)/h*100+"%";};
 const spots=new Map();let t=words.ru,at=null,badges={};
 for(const s of SPOTS){
  const b=make("button","camp-spot",track);b.type="button";b.dataset.spot=s.id;place(b,s.box,[0,0,W,H]);
  const plate=make("span","camp-plate camp-"+s.look,b),[l,top,r,bottom]=s.box;place(plate,s.plate,[l,top,r-l,bottom-top]);
  plate.append(signNode(doc,s.id,s.look,s.plate[2]-s.plate[0],s.plate[3]-s.plate[1]));
  const icon=make("i","",plate);icon.append(iconNode(doc,s.id));
  const text=make("span","",plate),name=make("b","",text),note=make("small","",text),badge=make("span","home-badge",plate);badge.hidden=true;
  if(s.soon)b.setAttribute("aria-disabled","true");else b.onclick=()=>open(s.id);
  spots.set(s.id,{b,name,note,badge,icon});
 }
 const arrows=[["prev","‹",-1],["next","›",1]].map(([id,sign,dir])=>{
  const b=make("button","camp-arrow camp-"+id,root);b.type="button";b.textContent=sign;
  b.onclick=()=>view.scrollBy({left:dir*view.clientWidth*.8,behavior:"smooth"});
  return {id,b,dir};
 });
 const shown=()=>view.clientWidth>0&&!root.hidden;
 // A scroll reported for another size is the browser adjusting, not the player.
 let size="";const measure=()=>view.clientWidth+"x"+view.clientHeight;
 function edges(){
  if(!shown())return;
  const rest=view.scrollWidth-view.clientWidth;
  for(const {b,dir} of arrows)b.hidden=dir<0?view.scrollLeft<8:view.scrollLeft>rest-8;
 }
 // The place is kept as a share of the picture: windows hide it, phones rotate.
 function restore(){
  if(!shown())return;
  size=measure();view.scrollLeft=(at??START/W)*view.scrollWidth-view.clientWidth/2;edges();
 }
 view.addEventListener("scroll",()=>{if(shown()&&view.scrollWidth&&size===measure()){at=(view.scrollLeft+view.clientWidth/2)/view.scrollWidth;edges();}},{passive:true});
 const watch=doc.defaultView.ResizeObserver?new doc.defaultView.ResizeObserver(()=>{if(shown()&&measure()!==size)restore();}):null;
 watch?.observe(view);
 function mark(value=badges){
  badges=value;
  for(const [id,{b,name,note,badge,icon}] of spots){
   const sign=badges[id]??"";
   [name.textContent,note.textContent]=t[id];
   // The log shows a gift only while one is waiting.
   if(id==="daily"){const want=sign?"gift":"daily";if(icon.dataset.icon!==want){icon.dataset.icon=want;icon.replaceChildren(iconNode(doc,want));}}
   badge.textContent=sign;badge.hidden=sign!=="!";
   b.classList.toggle("camp-gift",sign==="🎁");
   b.setAttribute("aria-label",t[id].join(", ")+(sign==="🎁"?", "+t.gift:sign?", "+t.news:""));
  }
 }
 return Object.freeze({mark,
  // Redraws leave the picture where the player moved it.
  restore(){if(measure()!==size||view.scrollLeft===0&&at!==null)restore();},
  show(on,language){t=words[language]??words.ru;root.hidden=!on;view.setAttribute("aria-label",t.camp);for(const {id,b} of arrows)b.setAttribute("aria-label",t[id]);},
  close(){watch?.disconnect();root.hidden=true;}
 });
}
