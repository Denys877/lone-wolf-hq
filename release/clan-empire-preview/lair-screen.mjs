import {DUST_IDS,dustDuration} from "./dust-world.mjs";
import {all,words,icons,lairKit,duration,woodRate} from "./lair-view.mjs";
import {renderArmy,armyMessage} from "./army-view.mjs";
import {renderWard,wardWords} from "./ward-view.mjs";
import {boughtText,rainOffer,restoreOffers,serviceWords} from "./services.mjs";
import {marketMessage,renderMarket} from "./market-view.mjs";
import {sceneNode} from "./lair-scene.mjs";
// The lair screen: a drawn scene with one button per building, and the card
// of the chosen building below it. Rules and prices come from the server.
const chosen=new WeakMap(),places=new WeakMap(),holds=new WeakMap(),seen=new WeakMap();
const turns={ru:["Двор левее","Двор правее"],uk:["Двір лівіше","Двір правіше"],en:["Yard to the left","Yard to the right"],ar:["الساحة اليسرى","الساحة اليمنى"],zh:["左边的院子","右边的院子"],fr:["Cour de gauche","Cour de droite"]};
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
 const put=()=>{if(room()>0){pan.scrollLeft=room()*(places.get(root)??.5);set=pan.scrollLeft;}mark();};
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
 const ready=a?a.units.reduce((n,u)=>n+u.ready,0):0;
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
 // Buttons keep their places in the middle, whatever lies beside it.
 const land=add("div",undefined,"lair-land",pan),scene=add("div",undefined,"lair-heart",land);
 land.prepend(sceneNode(root,levels,ready,(a?.leaders??[]).filter(x=>x.hired&&a.raid?.lead!==x.id).map(x=>x.id),ward));
 add("span",undefined,"lair-fire",scene).setAttribute("aria-hidden","true");
 if(!l.founded){add("p",t.intro);button(t.found,"found",false);done();return;}
 const buildings=[...l.buildings,...(a?[a.barracks]:[]),...(l.wall?[l.wall]:[]),...(l.market?[l.market]:[])];
 let open=buildings.some(b=>b.id===chosen.get(root))||ward&&chosen.get(root)==="ward"?chosen.get(root):null;
 const press=id=>{
  chosen.set(root,open===id?null:id);renderLair(root,options);
  root.querySelector(".lair-detail")?.scrollIntoView?.({block:"nearest",behavior:"smooth"});
 };
 for(const b of buildings){
  const i=all.indexOf(b.id),spot=add("button",undefined,"lair-spot lair-spot-"+b.id,scene);
  spot.type="button";spot.dataset.key="spot:"+b.id;spot.setAttribute("aria-expanded",String(open===b.id));
  const timer=(label,start,end)=>{
   const box=add("span",undefined,"lair-timer",spot),left=end-now;
   add("span",label+" "+(left>0?duration(left,t):"✓"),"",box);
   if(left>0){const p=add("progress",undefined,"",box);p.max=Math.max(1,end-start);p.value=Math.max(0,now-start);p.setAttribute("aria-hidden","true");}
  };
  const work=[l.build,l.second].find(x=>x?.id===b.id);
  if(work)timer("🔨",work.start,work.end);
  else if(b.id==="wall"&&b.traps)add("span","🪤 "+b.traps+" / "+b.room,"lair-timer",spot);
  else if(b.id==="market"&&b.due)add("span","📦 "+b.due,"lair-timer lair-home",spot);
  else if(b.id==="barracks"&&a.raid&&a.raid.end<=now)add("span","🐾 "+t.home,"lair-timer lair-home",spot);
  else if(b.id==="barracks"&&a.raid)timer("🐾 "+t.away,a.raid.start,a.raid.end);
  else if(b.id==="barracks"&&a.train)timer("⚔️ "+t.training,a.train.start,a.train.end);
  const label=add("span",undefined,"lair-label",spot);
  if(b.next&&!b.block&&kit.affordable(b.next))add("span","⬆","lair-up",label);
  add("span",b.level||work||b.id==="wall"?t.names[i]:t.plot+": "+t.names[i],"",label);
  if(b.level)add("b",String(b.level),"",label);
  spot.onclick=()=>press(b.id);
 }
 // The infirmary is no building to pay for: it stands beside the barracks.
 if(ward){
  const spot=add("button",undefined,"lair-spot lair-spot-ward",scene),hurt=a.ward.reduce((n,h)=>n+h.units.reduce((x,y)=>x+y,0),0),last=Math.max(0,...a.ward.map(h=>h.until));
  spot.type="button";spot.dataset.key="spot:ward";spot.setAttribute("aria-expanded",String(open==="ward"));
  if(hurt)add("span","🩹 "+hurt+" · "+(last>now?duration(last-now,t):"✓"),"lair-timer",spot);
  add("span",wardWords(language).title,"",add("span",undefined,"lair-label",spot));
  spot.onclick=()=>press("ward");
 }
 if(!open){if(l.buildings.every(b=>b.level<2))add("p",t.tap,"lair-hint");done();return;}
 const detail=add("div",undefined,"lair-detail"),b=buildings.find(x=>x.id===open),inner=kit.into(detail);
 detail.dataset.of=open;
 const shut=add("button","✕","lair-close",detail);shut.type="button";shut.dataset.key="close";shut.setAttribute("aria-label",t.close);
 shut.onclick=()=>{chosen.set(root,null);renderLair(root,options);};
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
