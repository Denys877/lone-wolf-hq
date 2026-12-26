import {sectionDisclosure} from "./inventory-view.mjs";
import {materialName} from "./materials.mjs";
// Shows the lair the server reported. Prices, times and effects come with the
// snapshot; only the countdown and freshly sawn wood are advanced for display.
const ids=["den","sawmill","store"],blocks=["max","busy","hero","den"],stock=["hide","bone","fang","ore","essence"];
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const int=n=>Number.isSafeInteger(n)&&n>=0;
const need=ok=>{if(!ok)throw Error("invalid_response");};
const level=n=>int(n)&&n>=1&&n<=5;
function freeze(v){if(v&&typeof v==="object"){Object.values(v).forEach(freeze);Object.freeze(v);}return v;}
export function validateLair(l){
 need(plain(l)&&typeof l.founded==="boolean");
 if(!l.founded)return freeze(l);
 need([l.wood,l.cap,l.rate,l.rest?.percent,l.rest?.readyAt].every(int)&&l.rate>0&&Array.isArray(l.buildings)&&l.buildings.length===ids.length);
 need(l.build===null||plain(l.build)&&ids.includes(l.build.id)&&level(l.build.to)&&int(l.build.start)&&int(l.build.end)&&l.build.end>=l.build.start);
 for(const [i,b] of l.buildings.entries()){
  need(plain(b)&&b.id===ids[i]&&level(b.level)&&int(b.effect)&&(b.block===null||blocks.includes(b.block)));
  if(b.next===null){need(b.block==="max");continue;}
  need(plain(b.next)&&b.next.to===b.level+1&&level(b.next.to)&&[b.next.gold,b.next.wood,b.next.ms,b.next.hero,b.next.effect].every(int)&&
   plain(b.next.materials)&&Object.entries(b.next.materials).every(([id,n])=>stock.includes(id)&&int(n)));
 }
 return freeze(l);
}
const words={
 ru:{title:"Логово",intro:"Здесь волк отдыхает и копит силы. Построй своё логово: с него начнётся твоя крепость.",found:"Основать логово · бесплатно",
  names:["Логово","Лесопилка","Склад"],hints:["Отдых лечит","Дерево в час","Вмещает дерева"],
  level:"Ур.",wood:"Дерево",perHour:"в час",full:"склад полон",gold:"Золото",upgrade:"Улучшить до ур.",time:"Время",need:"Не хватает",
  hero:"Нужен герой ур.",den:"Сначала улучши логово",busy:"Сначала закончи стройку",max:"Максимальный уровень",building:"Идёт стройка",left:"осталось",ready:"Готово! Обнови данные",
  rest:"Отдохнуть",restIn:"Отдых через",healthy:"Здоровье полное",hunting:"Сначала закончи охоту",
  founded:"Логово основано. На складе уже лежит немного дерева.",started:"Стройка началась. Можно выйти из игры, она продолжится.",healed:"Ты отдохнул у огня. Здоровье",
  d:"д",h:"ч",m:"мин",
  errors:{lair_unavailable:"Сейчас это недоступно. Обнови данные.",insufficient_gold:"Не хватает золота.",insufficient_materials:"Не хватает материалов.",already_full:"Здоровье уже полное."}},
 uk:{title:"Лігво",intro:"Тут вовк відпочиває і набирається сил. Збудуй своє лігво: з нього почнеться твоя фортеця.",found:"Заснувати лігво · безкоштовно",
  names:["Лігво","Лісопилка","Склад"],hints:["Відпочинок лікує","Деревини на годину","Вміщує деревини"],
  level:"Рів.",wood:"Деревина",perHour:"на годину",full:"склад повний",gold:"Золото",upgrade:"Покращити до рів.",time:"Час",need:"Бракує",
  hero:"Потрібен герой рів.",den:"Спершу покращ лігво",busy:"Спершу заверши будівництво",max:"Максимальний рівень",building:"Триває будівництво",left:"залишилось",ready:"Готово! Онови дані",
  rest:"Відпочити",restIn:"Відпочинок через",healthy:"Здоров’я повне",hunting:"Спершу заверши полювання",
  founded:"Лігво засновано. На складі вже є трохи деревини.",started:"Будівництво почалося. Можна вийти з гри, воно триватиме.",healed:"Ти відпочив біля вогню. Здоров’я",
  d:"д",h:"год",m:"хв",
  errors:{lair_unavailable:"Зараз це недоступно. Онови дані.",insufficient_gold:"Бракує золота.",insufficient_materials:"Бракує матеріалів.",already_full:"Здоров’я вже повне."}},
 en:{title:"Lair",intro:"A place where the wolf rests and grows strong. Build your own lair: your fortress starts here.",found:"Found the lair · free",
  names:["Den","Sawmill","Storehouse"],hints:["Rest heals","Wood per hour","Holds wood"],
  level:"Lv.",wood:"Wood",perHour:"per hour",full:"storehouse is full",gold:"Gold",upgrade:"Upgrade to Lv.",time:"Time",need:"Missing",
  hero:"Requires hero Lv.",den:"Upgrade the den first",busy:"Finish the current building first",max:"Maximum level",building:"Under construction",left:"left",ready:"Done! Refresh your data",
  rest:"Rest",restIn:"Rest again in",healthy:"Health is full",hunting:"Finish your hunt first",
  founded:"The lair is founded. A little wood is already in store.",started:"Building has begun. It continues even if you close the game.",healed:"You rested by the fire. Health",
  d:"d",h:"h",m:"min",
  errors:{lair_unavailable:"Not available right now. Refresh your data.",insufficient_gold:"Not enough gold.",insufficient_materials:"Not enough materials.",already_full:"Health is already full."}}
};
const icons=["🐺","🪵","📦"];
export function duration(ms,t){
 const minutes=Math.max(1,Math.ceil(ms/60000)),d=Math.floor(minutes/1440),h=Math.floor(minutes%1440/60),m=minutes%60;
 return [[d,t.d],[h,t.h],[d?0:m,t.m]].filter(([n])=>n).map(([n,u])=>n+" "+u).join(" ");
}
// now: the server clock advanced by the time since the snapshot arrived.
export function renderLair(root,{snapshot,session,state,now=snapshot?.character.serverTime,language="ru",onError=()=>{}}){
 if(!root)return;
 const l=snapshot?.lair;
 root.hidden=!l;
 if(!l){root.replaceChildren();return;}
 const t=words[language]??words.ru,doc=root.ownerDocument,c=snapshot.character;
 const waiting=!!(state.busy||state.pending||state.refreshRequired),hunting=!!(state.result?.ongoing||snapshot.wilds?.run);
 const fragment=doc.createDocumentFragment(),body=sectionDisclosure(root,"lair",t.title,fragment);
 const add=(tag,text,cls,to=body)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;to.append(n);return n;};
 function button(label,command,off,to=body){
  const b=add("button",label,"",to);b.type="button";b.disabled=waiting||off;
  b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await session.execute("lair",command);}catch(e){onError(e);}};
  return b;
 }
 const bar=(label,value,max,cls)=>{const p=add("progress",undefined,"boss-health "+cls);p.max=max;p.value=value;p.setAttribute("aria-label",label);};
 const r=state.result,done=r?.command==="found"?t.founded:r?.command==="rest"?t.healed+" +"+r.healed:typeof r?.command==="string"?t.started:"";
 const message=t.errors[state.error]??done;
 if(message)add("p",message,"trail-event").setAttribute("role","status");
 if(!l.founded){add("p",t.intro);button(t.found,"found",false);root.replaceChildren(fragment);return;}
 const wood=l.wood>=l.cap?l.wood:Math.min(l.cap,l.wood+Math.max(0,Math.floor((now-c.serverTime)*l.rate/3600000)));
 add("p","🪵 "+t.wood+" "+wood+" / "+l.cap+" · "+(wood>=l.cap?t.full:"+"+l.rate+" "+t.perHour));
 bar(t.wood,Math.min(wood,l.cap),l.cap,"wild-rank");
 if(l.build){
  const left=l.build.end-now,name=t.names[ids.indexOf(l.build.id)];
  add("p","🔨 "+name+" · "+t.level+" "+l.build.to+" · "+(left>0?t.left+" "+duration(left,t):t.ready),"trail-event").setAttribute("role","status");
  bar(t.building,Math.min(now-l.build.start,l.build.end-l.build.start),Math.max(1,l.build.end-l.build.start),"wild-you");
 }
 for(const [i,b] of l.buildings.entries()){
  const card=add("article",undefined,"lair-card"),unit=b.id==="den"?"%":"";
  add("h3",icons[i]+" "+t.names[i]+" · "+t.level+" "+b.level,"",card);
  add("p",t.hints[i]+": "+b.effect+unit+(b.next?" → "+b.next.effect+unit:""),"",card);
  if(b.next){
   const price=add("p",undefined,"wild-tags",card);
   const parts=[["🪙 "+t.gold,b.next.gold,snapshot.wallet.gold],["🪵 "+t.wood,b.next.wood,wood],...Object.entries(b.next.materials).map(([id,n])=>[materialName(id,language),n,snapshot.materials[id]??0])];
   const lacks=parts.filter(([,n,have])=>have<n);
   for(const [name,n,have] of parts)add("span",name+" "+(have<n?have+" / ":"")+n,have<n?"lair-short":"",price);
   add("span","⏳ "+duration(b.next.ms,t),"",price);
   const reason=b.block==="hero"?t.hero+" "+b.next.hero:b.block?t[b.block]:lacks.length?t.need+": "+lacks.map(([name])=>name.replace(/^\S*\p{Extended_Pictographic}\S*\s/u,"")).join(", "):"";
   button(reason||t.upgrade+" "+b.next.to,"build:"+b.id+":"+b.next.to,!!reason,card);
  }else add("p",t.max,"",card);
  if(b.id==="den"){
   const wait=l.rest.readyAt-now,why=hunting?t.hunting:wait>0?t.restIn+" "+duration(wait,t):c.health>=c.maxHealth?t.healthy:"";
   button("🔥 "+(why||t.rest+" · +"+l.rest.percent+"% HP"),"rest",!!why,card);
  }
 }
 root.replaceChildren(fragment);
}
