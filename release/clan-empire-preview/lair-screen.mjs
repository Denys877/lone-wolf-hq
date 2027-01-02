import {DUST_IDS,dustDuration} from "./dust-world.mjs";
import {all,words,icons,lairKit,duration,woodRate} from "./lair-view.mjs";
import {renderArmy,renderRange,armyMessage} from "./army-view.mjs";
import {renderWard,wardWords} from "./ward-view.mjs";
import {boughtText,rainOffer,restoreOffers,serviceWords} from "./services.mjs";
import {marketMessage,renderMarket} from "./market-view.mjs";
import {campTime} from "./camp-time.mjs";
import {sceneNode,lights,archers,OPEN,HITS,PLOTS,WORLD} from "./lair-scene.mjs";
import {COUNTER} from "./map-world.mjs";
// The lair screen: a drawn scene with one button per building, and the card
// of the chosen building below it. Rules and prices come from the server.
const chosen=new WeakMap(),places=new WeakMap(),holds=new WeakMap(),seen=new WeakMap();
const turns={ru:["Двор левее","Двор правее"],uk:["Двір лівіше","Двір правіше"],en:["Yard to the left","Yard to the right"],ar:["الساحة اليسرى","الساحة اليمنى"],zh:["左边的院子","右边的院子"],fr:["Cour de gauche","Cour de droite"]};
// The clan house, the range and the free plots: no building of the player, so they have names of their own.
const grounds={ru:["Клуб клана","Стрельбище","Участок","Свободный участок","Место для будущей постройки."],uk:["Клуб клану","Стрільбище","Ділянка","Вільна ділянка","Місце для майбутньої споруди."],en:["Clan club","Archery range","Plot","Free plot","Room for a future building."],ar:["نادي العشيرة","ميدان الرماية","أرض","قطعة أرض خالية","مكان لمبنى قادم."],zh:["氏族会馆","靶场","空地","空地","留给以后的建筑。"],fr:["Club du clan","Champ de tir","Terrain","Terrain libre","Place pour un futur bâtiment."]};
// Percent of the whole painting, so a button stays on its building at any size.
const lay=(n,[x,y,w,h])=>{for(const [k,v,of] of [["left",x,WORLD.width],["top",y,WORLD.height],["width",w,WORLD.width],["height",h,WORLD.height]])n.style[k]=v/of*100+"%";return n;};
// As long as the pulse in character.css: five beats of 1.2 s.
const GREET=6000;
// The yard is wider than the screen and slides under the finger. A redraw would tear the
// picture out of a moving hand, so it waits until the yard stands still.
function slide(root,pan,arrows){
 const hold={pan,down:false,busy:false,next:null,timer:0};holds.set(root,hold);
 let set=-1;
 const room=()=>pan.scrollWidth-pan.clientWidth;
 const mark=()=>{
  arrows.forEach((b,i)=>{b.disabled=i?pan.scrollLeft>=room()-2:pan.scrollLeft<=2;});
  // A name that the edge of the scene would cut waits until it fits whole.
  const view=pan.getBoundingClientRect?.();if(view?.width)for(const n of pan.querySelectorAll(".lair-label")){const r=n.getBoundingClientRect();n.classList.toggle("lair-cut",r.left<view.left+4||r.right>view.right-4);}
 };
 const put=()=>{if(room()>0){const at=places.get(root);pan.scrollLeft=at===undefined?pan.scrollWidth*OPEN/WORLD.width-pan.clientWidth/2:room()*at;set=pan.scrollLeft;}mark();};
 const settle=()=>{clearTimeout(hold.timer);hold.timer=setTimeout(()=>{if(hold.down)return;hold.busy=false;const next=hold.next;hold.next=null;if(next&&holds.get(root)===hold)renderLair(root,next);},200);};
 pan.addEventListener("touchstart",()=>{hold.down=hold.busy=true;},{passive:true});
 for(const end of ["touchend","touchcancel"])pan.addEventListener(end,e=>{hold.down=e.touches.length>0;settle();},{passive:true});
 pan.addEventListener("scroll",()=>{
  if(Math.abs(pan.scrollLeft-set)<1||room()<=0)return;
  set=-1;places.set(root,pan.scrollLeft/room());mark();hold.busy=true;settle();
 },{passive:true});
 arrows.forEach((b,i)=>{b.onclick=()=>pan.scrollBy({left:(i?1:-1)*pan.clientWidth*.67,behavior:"smooth"});});
 // Entering the hall, the arrows pulse for a moment; a redraw neither repeats nor cuts it.
 const greet=()=>{
  if(!pan.isConnected)return;
  const was=seen.get(root),wide=pan.clientWidth>0,at=wide?was?.wide?was.at:Date.now():0,left=GREET-(Date.now()-at);seen.set(root,{wide,at});
  if(wide&&left>0)for(const b of arrows){b.style.animationDelay=left-GREET+"ms";b.classList.add("lair-lit");}
 };
 put();
 // A window opened later, or a turned phone, gets its width only then.
 const Watch=root.ownerDocument.defaultView?.ResizeObserver;if(Watch)new Watch(()=>{put();greet();}).observe(pan);
}
export function renderLair(root,options){
 if(!root)return;
 const {snapshot,state,now,language}=options,l=snapshot?.lair;
 root.hidden=!l;
 if(!l){root.replaceChildren();return;}
 const hold=holds.get(root);
 if(hold?.busy&&hold.pan.isConnected){hold.next=options;return;}
 const doc=root.ownerDocument,focused=root.contains(doc.activeElement)?doc.activeElement.dataset?.key:undefined;
 const kit=lairKit(root,options),{t,c,wood,add,button,status,bar}=kit,a=l.army,r=state.result;
 const scrolled=root.querySelector?.(".lair-detail"),at=scrolled?.dataset.of===chosen.get(root)?scrolled?.scrollTop:0;
 let pan,arrows;const done=()=>{kit.finish();slide(root,pan,arrows);const sheet=root.querySelector?.(".lair-detail");if(sheet&&at)sheet.scrollTop=at;if(focused)[...root.querySelectorAll("[data-key]")].find(n=>n.dataset.key===focused)?.focus({preventScroll:true});};
 const text=boughtText(r,language)||marketMessage(r,language,t)||(r?.command==="found"?t.founded+(r.welcome?" 🎁 +"+r.welcome+" 💰":""):r?.command==="rest"?t.healed+(r.healed?" ❤️ +"+r.healed:"")+(r.energy?" ⚡ +"+r.energy:""):r?.command?.startsWith?.("speed:")?t.hurried+" "+r.crystals:armyMessage(r,language)||(r?.command==="dust-day"?t.got:r?.command?.startsWith?.("dust:")?t.sped:r?.command?.startsWith?.("traps:")?t.trapSet:r?.command?.startsWith?.("build:")?t.started:""));
 if(kit.error||text)status(kit.error||text);
 const levels=l.founded?{...Object.fromEntries(l.buildings.map(b=>[b.id,b.level])),barracks:a?.barracks.level??0,...(l.wall?{wall:l.wall.level}:{}),...(l.market?{market:l.market.level}:{})}:{den:0,sawmill:0,store:0,barracks:0};
 const raiders=a?.units.find(u=>u.id===COUNTER.by)?.ready??0,ready=a?a.units.reduce((n,u)=>n+u.ready,0)-raiders:0;
 if(l.founded){
  const top=add("p",undefined,"lair-stock");
  add("span","💰 "+snapshot.wallet.gold,"lair-gold",top);
  add("span","🪵 "+wood+" / "+l.cap+(wood>=l.cap?"":" · +"+woodRate(l)+"/"+t.h),wood>=l.cap?"lair-full":"",top);
  if(levels.barracks)add("span","👥 "+a.used+" / "+a.capacity,"",top);
 }
 const ward=levels.barracks>0&&Array.isArray(a?.ward);
 if(l.founded&&l.dust){
  const row=add("div",undefined,"lair-dust");add("span","🌙 "+t.dust+": "+DUST_IDS.map(id=>dustDuration(id,t)+" ×"+(l.dust[id]??0)).join(" · "),"",row);
  if(l.dust.day)button(t.take+" · +2","dust-day",false,row);
 }
 const frame=add("div",undefined,"lair-scene");pan=add("div",undefined,"lair-pan",frame);
 arrows=(turns[language]??turns.ru).map((name,i)=>{const b=add("button",undefined,"pl-arrow lair-turn"+(i?" pl-next":""),frame);b.type="button";b.dataset.key="turn:"+i;b.setAttribute("aria-label",name);return b;});
 const land=add("div",undefined,campTime()==="night"?"lair-land lair-night":"lair-land",pan),names=grounds[language]??grounds.ru;
 const place=(id,cls=id)=>{const b=lay(add("button",undefined,"lair-spot lair-spot-"+cls,land),HITS[id]);b.type="button";b.dataset.key="spot:"+id;return b;};
 land.prepend(sceneNode(root,levels,ready,(a?.leaders??[]).filter(x=>x.hired&&a.raid?.lead!==x.id).map(x=>x.id),ward,campTime()));
 for(const [x,y,w] of lights(levels)){const n=lay(add("span",undefined,"lair-fire",land),[x-w/2,y-w/2,w,w]);n.setAttribute("aria-hidden","true");}
 // Raiders at home practise on the range. The clock sets the moment of the shot: a redraw does not start it anew.
 if(levels.barracks)for(const [i,{at,to,k,flip}] of archers(raiders).entries()){
  const n=lay(add("span",undefined,"lair-archer"+(k?" lair-knee":"")+(flip?" lair-flip":""),land),at);n.setAttribute("aria-hidden","true");n.style.setProperty("--wait",-((Date.now()+i*2300)%5000)+"ms");
  n.style.setProperty("--x",to[0]+"%");n.style.setProperty("--y",to[1]+"%");for(const c of ["aim","shot","fly"])add("i",undefined,c,n);
 }
 if(!l.founded){add("p",t.intro);button(t.found,"found",false);done();return;}
 const buildings=[...l.buildings,...(a?[a.barracks]:[]),...(l.wall?[l.wall]:[]),...(l.market?[l.market]:[])];
 let open=buildings.some(b=>b.id===chosen.get(root))||ward&&chosen.get(root)==="ward"||levels.barracks>0&&chosen.get(root)==="range"||PLOTS.includes(chosen.get(root))?chosen.get(root):null;
 const press=id=>{
  chosen.set(root,open===id?null:id);renderLair(root,options);
  root.querySelector(".lair-detail")?.scrollIntoView?.({block:"nearest",behavior:"smooth"});
 };
 // Free ground comes first, so every building lies above it.
 for(const id of PLOTS){
  const spot=place(id,"plot");spot.setAttribute("aria-expanded",String(open===id));spot.setAttribute("aria-label",names[3]);
  add("span",names[2],"",add("span",undefined,"lair-label",spot));spot.onclick=()=>press(id);
 }
 if(options.onClan){const spot=place("club");add("span",names[0],"",add("span",undefined,"lair-label",spot));spot.onclick=options.onClan;}
 const clock=(spot,label,start,end)=>{
  const box=add("span",undefined,"lair-timer",spot),left=end-now;
  add("span",label+" "+(left>0?duration(left,t):"✓"),"",box);
  if(left>0){const p=add("progress",undefined,"",box);p.max=Math.max(1,end-start);p.value=Math.max(0,now-start);p.setAttribute("aria-hidden","true");}
 };
 // The range trains the wolf raiders. Before the barracks it is only an outline and leads to them.
 const archery=a?.train?.unit===COUNTER.by;
 if(a){
  const spot=place("range"),on=levels.barracks>0;spot.setAttribute("aria-expanded",String(open==="range"));
  if(archery)clock(spot,"🏹 "+t.training,a.train.start,a.train.end);
  add("span",names[1],"",add("span",undefined,"lair-label",spot));spot.onclick=()=>press(on?"range":"barracks");
 }
 for(const b of buildings){
  const i=all.indexOf(b.id),spot=place(b.id);
  spot.setAttribute("aria-expanded",String(open===b.id));
  const timer=(...p)=>clock(spot,...p);
  const work=[l.build,l.second].find(x=>x?.id===b.id);
  if(work)timer("🔨",work.start,work.end);
  else if(b.id==="wall"&&b.traps)add("span","🪤 "+b.traps+" / "+b.room,"lair-timer",spot);
  else if(b.id==="market"&&b.due)add("span","📦 "+b.due,"lair-timer lair-home",spot);
  else if(b.id==="barracks"&&a.raid&&a.raid.end<=now)add("span","🐾 "+t.home,"lair-timer lair-home",spot);
  else if(b.id==="barracks"&&a.raid)timer("🐾 "+t.away,a.raid.start,a.raid.end);
  else if(b.id==="barracks"&&a.train&&!archery)timer("⚔️ "+t.training,a.train.start,a.train.end);
  const label=add("span",undefined,"lair-label",spot);
  if(b.next&&!b.block&&kit.affordable(b.next))add("span","⬆","lair-up",label);
  add("span",b.level||work||b.id==="wall"?t.names[i]:t.plot+": "+t.names[i],"",label);
  if(b.level)add("b",String(b.level),"",label);
  spot.onclick=()=>press(b.id);
 }
 // The infirmary is no building to pay for: it comes with the barracks.
 if(ward){
  const spot=place("ward"),hurt=a.ward.reduce((n,h)=>n+h.units.reduce((x,y)=>x+y,0),0),last=Math.max(0,...a.ward.map(h=>h.until));
  spot.setAttribute("aria-expanded",String(open==="ward"));
  if(hurt)add("span","🩹 "+hurt+" · "+(last>now?duration(last-now,t):"✓"),"lair-timer",spot);
  add("span",wardWords(language).title,"",add("span",undefined,"lair-label",spot));
  spot.onclick=()=>press("ward");
 }
 if(!open){if(l.buildings.every(b=>b.level<2))add("p",t.tap,"lair-hint");done();return;}
 const detail=add("div",undefined,"lair-detail"),b=buildings.find(x=>x.id===open),inner=kit.into(detail);
 detail.dataset.of=open;
 const shut=add("button","✕","lair-close",detail);shut.type="button";shut.dataset.key="close";shut.setAttribute("aria-label",t.close);
 shut.onclick=()=>{chosen.set(root,null);renderLair(root,options);};
 if(PLOTS.includes(open)){const card=inner.add("article",undefined,"lair-card");inner.add("h3","🧱 "+names[3],"",card);inner.add("p",names[4],"",card);done();return;}
 if(open==="range"){renderRange(inner,options);done();return;}
 if(open==="ward"){renderWard(kit,{...options,ward:a.ward,doc});done();return;}
 if(open==="barracks"&&[l.build,l.second].some(x=>x?.id==="barracks"))inner.construction();
 if(open==="barracks")renderArmy(inner,root,options,()=>renderLair(root,options));
 else{
  if(l.build)inner.construction();
  const card=inner.building(b);
  if(open==="wall")inner.traps();
  if(open==="market")renderMarket(inner,root,options,()=>renderLair(root,options));
  if(open==="den"){
   const hunting=!!(r?.ongoing||snapshot.wilds?.run),wait=l.rest.readyAt-now;
   const why=hunting?t.hunting:wait>0?t.restIn+" "+duration(wait,t):c.health>=c.maxHealth&&(!l.rest.energy||c.energy>=c.maxEnergy)?t.healthy:"";
   inner.button("🔥 "+(why||t.rest+" · +"+l.rest.percent+"% ❤️"+(l.rest.energy?" · +"+l.rest.energy+" ⚡":"")),"rest",!!why,card);
   if(options.onBuy&&l.map?.fire>now){const o=rainOffer(doc,l.map.fire,{snapshot,language,run:options.onBuy,onError:options.onError});if(o){inner.add("p","🔥 "+serviceWords(language).burns+" "+duration(l.map.fire-now,t),"",card);const x=inner.button(o.label,"rain",false,card);x.onclick=()=>{if(!x.disabled)o.go();};}}
   if(options.onBuy)for(const o of restoreOffers(doc,{snapshot,state,language,run:options.onBuy,onError:options.onError})){const x=inner.button(o.label,"buy-"+o.id,o.off,card);x.onclick=()=>{if(!x.disabled)o.go();};}
  }
 }
 done();
}
