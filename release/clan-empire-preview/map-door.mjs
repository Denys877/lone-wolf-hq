import {wolfName} from "./map-world.mjs";
import {duration} from "./lair-view.mjs";
import {words as splash} from "./splash.mjs";
// The door to the world map. The camp needs only its news, so the map itself, fourteen files and
// all its pictures, is fetched after the camp stands and before the player gets to the road.
const raid={
 ru:{coming:"К твоему логову идёт отряд",at:"будет через",d:"д",h:"ч",m:"мин"},
 uk:{coming:"До твого лігва йде загін",at:"буде через",d:"д",h:"год",m:"хв"},
 en:{coming:"A squad is marching on your lair",at:"arrives in",d:"d",h:"h",m:"min"},
 ar:{coming:"فرقة تزحف إلى عرينك",at:"الوصول بعد",d:"ي",h:"س",m:"د"},
 zh:{coming:"有小队正向你的巢穴进军",at:"到达还需",d:"天",h:"小时",m:"分钟"},
 fr:{coming:"Une troupe marche sur ton repaire",at:"arrive dans",d:"j",h:"h",m:"min"}
};
export const threatText=(threat,now,language)=>{const v=raid[language]??raid.ru;return "⚔️ "+v.coming+": "+wolfName(threat.name)+", "+v.at+" "+duration(Math.max(1000,threat.there-now),v)+".";};
// Which report of a raid was read is only a convenience of this device.
export function createReports(win){
 const key="clan-empire:raids-read";let at=0;
 const until=()=>{try{return Math.max(at,Number(win.localStorage.getItem(key))||0);}catch{return at;}};
 return {until,mark(time){if(time<=until())return;at=time;try{win.localStorage.setItem(key,String(time));}catch{/* This visit still remembers. */}}};
}
export const parts="squads march alarm tags fight weather forest water peaks places homes relief rules baker battle land palace ground guide".split(" ").map(n=>"./map-"+n+".mjs").concat("./fort-view.mjs","./guard-view.mjs","./battle-watch.mjs","./palace-news.mjs","./battle-sound.mjs","./district-world.mjs");
// Asked for together: a file that waits until another one names it costs one more trip to the server.
const bring=()=>{for(const f of parts)import(f).catch(()=>{});return import("./map-view.mjs");};
export function mountWorld({doc,fetch=bring,early=300,again=5000,...options}){
 const root=doc.getElementById("world"),win=doc.defaultView,reports=createReports(win);
 if(!root||typeof options.read!=="function")return null;
 let map=null,last=null,coming=null,failed=false,closed=false,timer=0;const wishes=[];
 const wanted=()=>doc.body?.dataset?.view==="map";
 // Until the map is here its place says so; after a failure it tries again by itself.
 function wait(){
  if(map||closed)return;
  root.hidden=!wanted();if(root.hidden)return;
  const t=splash[last?.language]??splash.ru,note=doc.createElement("p");note.className="world-news";note.setAttribute("role","status");note.textContent=failed?t.files:t.load+"…";root.replaceChildren(note);
  if(failed){const b=doc.createElement("button");b.type="button";b.className="world-march";b.textContent=t.again;b.onclick=()=>win.location.reload();root.append(b);}
 }
 function load(){
  if(map||coming||closed)return;
  win.clearTimeout(timer);timer=0;
  coming=fetch().then(m=>{
   if(closed)return;
   failed=false;map=m.mountMap({doc,reports,...options});
   if(last)map?.render(last);for(const [what,...rest] of wishes.splice(0))map?.[what](...rest);
  }).catch(()=>{failed=true;if(!closed)timer=win.setTimeout(load,again);}).finally(()=>{coming=null;wait();});
 }
 const enter=()=>{if(!map&&wanted()){load();wait();}};
 const ask=(what,...rest)=>{if(map)map[what](...rest);else{wishes.push([what,...rest]);load();}};
 doc.addEventListener("clan-view",enter);
 return Object.freeze({
  render(next){last=next;if(map){map.render(next);return;}enter();if(!timer&&!coming)timer=win.setTimeout(load,early);},
  choose:()=>ask("choose"),look:p=>ask("look",p),
  // For the camp: an attack on its way and a report nobody has opened yet.
  news(lair,now,language){
   const m=lair?.map,threat=m?.threats?.filter(x=>x.there>now).sort((a,b)=>a.there-b.there)[0];
   return {threat:threat?threatText(threat,now,language):null,raided:!!threat||(m?.log??[]).some(e=>e.in&&e.at>reports.until())};
  },
  close(){closed=true;win.clearTimeout(timer);doc.removeEventListener("clan-view",enter);if(map)map.close();else{root.hidden=true;root.replaceChildren();}}
 });
}
