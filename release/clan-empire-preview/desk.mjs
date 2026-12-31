// The game on a wide window and with a keyboard: how large the interface is, the full
// screen, the keys and the menus beside long windows. The looks are in desk.css.
import {ROOMY} from "./fold.mjs";
import {iconNode} from "./camp-art.mjs";
import {showView} from "./home-scene.mjs";
export const SCALE_KEY="clan-empire.scale",SIDE_KEY="clan-empire.sides",SCALES=Object.freeze([80,90,100,110,125,150]);
export const words={
 ru:{scale:"Масштаб интерфейса",auto:"Автоматический",reset:"Вернуть обычный масштаб",full:"На весь экран",leave:"Выйти из полного экрана",refused:"Полный экран здесь недоступен",narrow:"Свернуть боковые панели",wide:"Развернуть боковые панели",keys:"Разделы окна"},
 uk:{scale:"Масштаб інтерфейсу",auto:"Автоматичний",reset:"Повернути звичайний масштаб",full:"На весь екран",leave:"Вийти з повного екрана",refused:"Повний екран тут недоступний",narrow:"Згорнути бічні панелі",wide:"Розгорнути бічні панелі",keys:"Розділи вікна"},
 en:{scale:"Interface size",auto:"Automatic",reset:"Back to the usual size",full:"Full screen",leave:"Leave the full screen",refused:"Full screen is not available here",narrow:"Fold the side panels",wide:"Unfold the side panels",keys:"Parts of the window"},
 ar:{scale:"حجم الواجهة",auto:"تلقائي",reset:"العودة إلى الحجم المعتاد",full:"ملء الشاشة",leave:"الخروج من ملء الشاشة",refused:"ملء الشاشة غير متاح هنا",narrow:"طي اللوحات الجانبية",wide:"فتح اللوحات الجانبية",keys:"أقسام النافذة"},
 zh:{scale:"界面大小",auto:"自动",reset:"恢复默认大小",full:"全屏",leave:"退出全屏",refused:"此处无法全屏",narrow:"收起侧边栏",wide:"展开侧边栏",keys:"窗口分区"},
 fr:{scale:"Taille de l’interface",auto:"Automatique",reset:"Revenir à la taille habituelle",full:"Plein écran",leave:"Quitter le plein écran",refused:"Le plein écran n’est pas disponible ici",narrow:"Replier les panneaux",wide:"Déplier les panneaux",keys:"Parties de la fenêtre"}
};
const round=n=>Math.round(n*20)/20;
// Automatic: 1 on a phone, a tablet and an ordinary monitor, larger on a big one, a little smaller on a small laptop.
export function autoScale(width,height){return width<1200?1:round(Math.min(1.75,Math.max(.9,1+(Math.min(width/1920,height/1080)-1)*.75)));}
// The chosen size gives way only where the buttons would leave the window.
export function scaleOf(choice,width,height){
 const n=SCALES.includes(Number(choice))?Number(choice)/100:null;
 return n===null?autoScale(width,height):Math.min(n,Math.max(1,Math.min(width/300,height/360)));
}
// A key that types, or that a control uses itself, is never taken.
export const typing=n=>!!n?.closest?.('input:not([type=checkbox],[type=button]),textarea,select,[contenteditable=""],[contenteditable=true]');
const moves={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]};
export function mountDesk({doc,app}){
 const win=doc.defaultView,page=doc.documentElement,body=doc.body,wide=win.matchMedia(ROOMY),big=win.matchMedia("(min-width:1200px)"),lang=doc.getElementById("lang"),off=[];
 const t=()=>words[lang?.value]??words.ru,on=(who,what,run,how)=>{who?.addEventListener?.(what,run,how);off.push(()=>who?.removeEventListener?.(what,run,how));};
 const read=key=>{try{return win.localStorage.getItem(key);}catch{return null;}},keep=(key,value)=>{try{value===null?win.localStorage.removeItem(key):win.localStorage.setItem(key,value);}catch{/* It holds until the game is closed. */}};
 const make=(tag,cls,to)=>{const n=doc.createElement(tag);if(cls)n.className=cls;to?.append(n);return n;};
 // --- The size of the interface.
 let choice=read(SCALE_KEY)??"auto",sides=read(SIDE_KEY);
 const zooms=win.CSS?.supports?.("zoom","1.1")===true;
 function fit(){
  const w=win.innerWidth,h=win.innerHeight,ui=zooms?scaleOf(choice,w,h):1,slim=sides?sides==="slim":w/ui<1500;
  page.style.setProperty("--ui",String(ui));
  // Room for the middle of the window, in the pixels of the interface.
  const room=(big.matches?w-2*(slim?72:184)*ui:w)/ui;
  page.dataset.room=room<760?"s":room<1120?"m":room<1600?"l":"xl";page.dataset.sides=slim?"slim":"full";
  if(fold){fold.title=slim?t().wide:t().narrow;fold.setAttribute("aria-label",fold.title);fold.setAttribute("aria-expanded",String(!slim));}
 }
 let asked=0;const soon=()=>{asked||=win.requestAnimationFrame(()=>{asked=0;fit();});};
 // --- The setting.
 const row=make("div","ui-size"),label=make("label","",row),select=make("select","",row),reset=make("button","",row);
 label.htmlFor=select.id="ui-scale";reset.type="button";reset.textContent="↺";
 for(const n of ["auto",...SCALES]){const o=make("option","",select);o.value=String(n);if(n!=="auto")o.textContent=n+"%";}
 const choose=value=>{choice=value;keep(SCALE_KEY,value==="auto"?null:value);select.value=value;reset.disabled=value==="auto";fit();win.dispatchEvent(new win.Event("resize"));};
 select.onchange=()=>choose(select.value);reset.onclick=()=>choose("auto");
 // --- The keys of the top bar and the sides.
 const rail=doc.getElementById("home-rail"),left=doc.getElementById("desk-left"),full=make("button","desk-full",rail),fold=make("button","desk-fold");
 full.type=fold.type="button";full.append(iconNode(doc,"full"));fold.append(iconNode(doc,"fold"));
 fold.onclick=()=>{sides=page.dataset.sides==="slim"?"full":"slim";keep(SIDE_KEY,sides);fit();win.dispatchEvent(new win.Event("resize"));};
 const mount=()=>{if(full.parentElement!==rail||rail?.lastElementChild!==full)rail?.append(full);const to=doc.querySelector("main>header");if(to&&row.parentElement!==to)to.append(row);};
 // --- The full screen: Telegram first, the browser where Telegram cannot.
 const own=!!app?.initData&&app.isVersionAtLeast?.("8.0")&&typeof app.requestFullscreen==="function";
 const isFull=()=>own&&!!app.isFullscreen||!!(doc.fullscreenElement??doc.webkitFullscreenElement);
 const enter=()=>page.requestFullscreen??page.webkitRequestFullscreen,leave=()=>doc.exitFullscreen??doc.webkitExitFullscreen;
 let refused=false;
 function sync(){
  const now=isFull(),name=refused?t().refused:now?t().leave:t().full;
  full.hidden=!own&&!enter();full.title=name;full.setAttribute("aria-label",name);full.setAttribute("aria-pressed",String(now));soon();
 }
 const fail=()=>{refused=true;sync();win.setTimeout(()=>{refused=false;sync();},4000);};
 const browser=async()=>{try{const run=isFull()?leave():enter();if(!run)return fail();await run.call(isFull()?doc:page);sync();}catch{fail();}};
 full.onclick=()=>{
  if(!own)return void browser();
  try{if(app.isFullscreen)app.exitFullscreen();else if(doc.fullscreenElement)void browser();else app.requestFullscreen();}catch{void browser();}
 };
 // A client that knows the word but refuses leaves the browser as the second way.
 const failed=e=>{if(e?.error==="ALREADY_FULLSCREEN")return sync();if(enter()&&!isFull())void browser();else fail();};
 if(app?.initData)for(const [what,run] of [["fullscreenChanged",sync],["fullscreenFailed",failed],["viewportChanged",soon],["safeAreaChanged",soon],["contentSafeAreaChanged",soon]])try{app.onEvent?.(what,run);off.push(()=>app.offEvent?.(what,run));}catch{/* An older client has no such event. */}
 on(doc,"fullscreenchange",sync);on(doc,"webkitfullscreenchange",sync);
 // --- Menus beside the windows that have several parts.
 const menus=[["shop","shop-panel",":scope>.section-disclosure",".section-disclosure-heading"],["hunt","action-panel",":scope>.section-disclosure:not([data-section=craft])",".section-disclosure-heading"],["settings","npc-panel",":scope>[data-fold]",".fold-key span"]].map(([view,id,parts,title])=>{
  const panel=doc.getElementById(id);if(!panel)return null;
  const menu=make("nav","desk-tabs");menu.hidden=true;panel.before(menu);let picked=null,shown="";
  function draw(){
   if(!wide.matches||body.dataset.view!==view){menu.hidden=true;return;}
   const list=[...panel.querySelectorAll(parts)],name=n=>n.dataset.section??n.dataset.fold;
   menu.hidden=list.length<2;panel.classList.toggle("desk-parted",!menu.hidden);
   if(menu.hidden)return;
   if(!list.some(n=>name(n)===picked))picked=name(list.find(n=>n.open)??list[0]);
   for(const n of list){const mine=name(n)===picked;n.classList.toggle("desk-away",!mine);if(mine&&n.tagName==="DETAILS")n.open=true;}
   const texts=list.map(n=>[name(n),n.querySelector(title)?.textContent??""]),key=JSON.stringify([texts,picked]);
   if(key===shown)return;shown=key;menu.setAttribute("aria-label",t().keys);
   menu.replaceChildren(...texts.map(([id,text])=>{const b=make("button");b.type="button";b.textContent=text;b.dataset.part=id;b.setAttribute("aria-pressed",String(id===picked));b.onclick=()=>{picked=id;draw();menu.querySelector('[data-part="'+id+'"]')?.focus({preventScroll:true});};return b;}));
  }
  const eye=new win.MutationObserver(draw);eye.observe(panel,{childList:true,attributes:true,attributeFilter:["hidden"]});off.push(()=>{eye.disconnect();menu.remove();});
  return draw;
 }).filter(Boolean);
 const views=()=>{mount();for(const draw of menus)draw();};
 on(doc,"clan-view",views);
 // --- The keyboard.
 const visible=n=>n?.checkVisibility?.({visibilityProperty:true})??!!n?.offsetParent;
 const dialogs=()=>[...doc.querySelectorAll("dialog[open]")];
 // Whatever lies on top closes first; the last step leads back to the camp.
 function close(){
  const docked=dialogs().at(-1);
  if(docked){docked.close();return true;}
  const key=[...doc.querySelectorAll(".world-triumph button,.world-card .world-close,.lair-detail .lair-close,.pl-home")].find(visible);
  if(key){key.click();return true;}
  if(body.dataset.view&&body.dataset.view!=="home"){showView(doc,"home");return true;}
  return false;
 }
 // In a question nothing is confirmed by a key pressed before the player has looked around with Tab.
 let looked=null;
 const modal=()=>{const d=dialogs().at(-1);return d&&d.matches(":modal")?d:null;};
 on(doc,"pointerdown",()=>{looked=modal();},true);
 const held=new Set();let frame=0,last=0;
 function roll(now){
  frame=0;if(!held.size)return;
  const step=Math.min(50,now-last);last=now;let x=0,y=0;
  for(const code of held){x+=moves[code][0];y+=moves[code][1];}
  if(x||y)doc.getElementById("world")?.dispatchEvent(new win.CustomEvent("map-move",{detail:{x:x*step*.9,y:y*step*.9}}));
  frame=win.requestAnimationFrame(roll);
 }
 const stop=()=>{held.clear();};
 on(doc,"keydown",e=>{
  const d=modal();
  if(e.key==="Tab"){looked=d;return;}
  if(d){
   if((e.key==="Enter"||e.key===" ")&&!typing(e.target)){
    const b=e.target.closest?.("button"),quiet=b?.dataset.act==="close"||b?.classList.contains("card-close")||d.querySelectorAll("button").length===1;
    if(e.repeat||looked!==d&&!quiet)e.preventDefault();
   }
   return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
  if(e.key==="Escape"){if(typing(e.target)){e.target.blur();return;}if(close())e.preventDefault();return;}
  if(typing(e.target)||body.dataset.view!=="map")return;
  if(moves[e.code]){e.preventDefault();if(!held.has(e.code)){held.add(e.code);if(!frame){last=win.performance.now();frame=win.requestAnimationFrame(roll);}}return;}
  const zoom={Equal:1.2,NumpadAdd:1.2,Minus:1/1.2,NumpadSubtract:1/1.2}[e.code];
  if(zoom){e.preventDefault();doc.getElementById("world")?.dispatchEvent(new win.CustomEvent("map-move",{detail:{zoom}}));}
 });
 on(doc,"keyup",e=>{held.delete(e.code);});on(win,"blur",stop);on(doc,"clan-view",stop);
 on(win,"resize",soon);on(wide,"change",()=>{fit();views();});on(big,"change",soon);
 function speak(){label.textContent=t().scale;select.options[0].textContent=t().auto;reset.title=t().reset;reset.setAttribute("aria-label",reset.title);sync();fit();views();}
 on(lang,"change",speak);
 left?.append(fold);select.value=SCALES.includes(Number(choice))?String(choice):choice="auto";reset.disabled=choice==="auto";mount();speak();
 return Object.freeze({close(){stop();win.cancelAnimationFrame(frame);win.cancelAnimationFrame(asked);for(const run of off)run();for(const n of [row,full,fold])n.remove();page.style.removeProperty("--ui");delete page.dataset.room;delete page.dataset.sides;}});
}
