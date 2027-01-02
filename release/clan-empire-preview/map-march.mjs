import {hornOrder,HORNS,stockedSizes} from "./dust-world.mjs";
import {hornLabel,unitNames} from "./army-view.mjs";
import {duration} from "./lair-view.mjs";
import {openSpeed,confirmPay} from "./services.mjs";
import {FORMS} from "./appearance.mjs";
import {portrait} from "./players-world.mjs";
import {point as spell} from "./map-guide.mjs";
// The roads of the squads in the colour of their purpose, and the card of an own squad.
// Nothing here moves anybody: the times come from the server, a recall goes through the old commands.
export const ROADS=Object.freeze({take:"#ffc94a",raid:"#ff5a48",boss:"#ff5a48",aid:"#5aa9ff",fort:"#b98aff",back:"#5fe08a"});
const words={
 ru:{take:"Поход за добычей",raid:"Нападение",boss:"Охота на босса",aid:"Подкрепление",fort:"Поход на дворец",back:"Возвращение",leader:"Командир",squad:"Отряд",goal:"Цель",going:"в пути ещё",there:"на месте ещё",coming:"дома через",watch:"Следить",again:"Следить снова",stop:"Не следить",call:"Отозвать",ask:"Отозвать отряд?",about:"Воины развернутся и пойдут домой.",no:"Пусть идёт",stay:"Этот поход отозвать нельзя: отряд вернётся сам.",home:"Дом"},
 uk:{take:"Похід за здобиччю",raid:"Напад",boss:"Полювання на боса",aid:"Підкріплення",fort:"Похід на палац",back:"Повернення",leader:"Командир",squad:"Загін",goal:"Ціль",going:"у дорозі ще",there:"на місці ще",coming:"вдома через",watch:"Стежити",again:"Стежити знову",stop:"Не стежити",call:"Відкликати",ask:"Відкликати загін?",about:"Воїни розвернуться й підуть додому.",no:"Хай іде",stay:"Цей похід відкликати не можна: загін повернеться сам.",home:"Дім"},
 en:{take:"Gathering",raid:"Attack",boss:"Boss hunt",aid:"Reinforcement",fort:"March on the palace",back:"Return",leader:"Commander",squad:"Squad",goal:"Target",going:"arrives in",there:"on site for",coming:"home in",watch:"Follow",again:"Follow again",stop:"Stop following",call:"Recall",ask:"Recall the squad?",about:"The warriors turn round and walk home.",no:"Let them go",stay:"This march cannot be recalled: the squad returns by itself.",home:"Home"},
 fr:{take:"Collecte",raid:"Attaque",boss:"Chasse au boss",aid:"Renfort",fort:"Marche sur le palais",back:"Retour",leader:"Commandant",squad:"Troupe",goal:"Cible",going:"arrive dans",there:"sur place encore",coming:"au repaire dans",watch:"Suivre",again:"Suivre à nouveau",stop:"Ne plus suivre",call:"Rappeler",ask:"Rappeler la troupe ?",about:"Les guerriers font demi-tour et rentrent.",no:"Continuer",stay:"Cette marche ne peut pas être rappelée : la troupe reviendra seule.",home:"Repaire"},
 zh:{take:"采集",raid:"进攻",boss:"猎杀首领",aid:"增援",fort:"进军宫殿",back:"返回",leader:"指挥官",squad:"小队",goal:"目标",going:"到达还需",there:"停留还剩",coming:"到家还需",watch:"跟随",again:"重新跟随",stop:"停止跟随",call:"召回",ask:"召回小队？",about:"战士们会掉头回家。",no:"继续前进",stay:"这次行军无法召回：小队会自己回来。",home:"家"},
 ar:{take:"جمع الغنائم",raid:"هجوم",boss:"صيد الزعيم",aid:"تعزيزات",fort:"زحف إلى القصر",back:"عودة",leader:"القائد",squad:"الفرقة",goal:"الهدف",going:"الوصول بعد",there:"باقٍ في المكان",coming:"العودة بعد",watch:"متابعة",again:"متابعة مجددًا",stop:"إيقاف المتابعة",call:"استدعاء",ask:"استدعاء الفرقة؟",about:"يستدير المحاربون ويعودون إلى البيت.",no:"دعهم يكملون",stay:"لا يمكن استدعاء هذه الفرقة: ستعود وحدها.",home:"البيت"}
};
export const marchWords=language=>words[language]??words.ru;
// The way of a reinforcement in the same form as every other trip. Called home on the road, it turns round on the spot.
export function aidTrip(g){
 if(g.end===undefined)return {start:g.start,there:g.there,leave:Infinity,end:Infinity};
 const leave=g.gone??g.end-(g.there-g.start);return {start:g.start,there:Math.min(g.there,leave),leave,end:g.end};
}
const STEP=150;
// The line and its arrows are laid out once for a road; from there every frame only strokes them.
function lay(r,from,to,den,view){
 const p=[[from.x,from.y],...r.p.filter(v=>Math.hypot(v[0]-from.x,v[1]-from.y-80)>170&&(!den||Math.hypot(v[0]-to.x,v[1]-to.y)>170)),[to.x,den?to.y-80:to.y]];
 const line=new view.Path2D(),legs=[];let run=0;
 p.forEach(([x,y],i)=>{
  if(!i){line.moveTo(x,y);return;}line.lineTo(x,y);
  const [a,b]=p[i-1],L=Math.hypot(x-a,y-b)||1;legs.push({a,b,u:(x-a)/L,v:(y-b)/L,from:run,to:run+L});run+=L;
 });
 return {line,legs,run,key:den};
}
// The arrows walk along the road the way the squad does; only those on the screen are drawn.
function arrows(w,shift,back,area,view){
 const o=new view.Path2D(),s=back?-1:1;let i=0;
 for(let d=((shift%STEP)+STEP)%STEP;d<w.run-24;d+=STEP){
  while(w.legs[i].to<d)i++;
  const {a,b,u,v,from}=w.legs[i],X=a+u*(d-from),Y=b+v*(d-from),U=u*s,V=v*s;if(d<24||X<area.x0||X>area.x1||Y<area.y0||Y>area.y1)continue;
  o.moveTo(X-U*6-V*7,Y-V*6+U*7);o.lineTo(X+U*5,Y+V*5);o.lineTo(X-U*6+V*7,Y-V*6-U*7);
 }
 return o;
}
// A dark edge keeps the line clear on snow, sand and water; the light runs the way the squad walks.
export function drawRoad(c,r,{from,to,den,color,back,z,stamp,mine,calm,few,view,area}){
 if(!view.Path2D)return;
 const w=laid(r),wide=Math.max(1,.62/z),strong=mine?1:.6;
 c.save();c.lineCap=c.lineJoin="round";
 // A soft light of the same colour lies on the ground around the line.
 c.strokeStyle=color;if(!few)for(const [size,light] of mine?[[34,.09],[24,.13],[15,.2]]:[[18,.13]]){c.globalAlpha=light;c.lineWidth=size*wide;c.stroke(w.line);}
 c.globalAlpha=.5*strong;c.strokeStyle="#0a0810";c.lineWidth=9*wide;c.stroke(w.line);
 c.globalAlpha=.88*strong;c.strokeStyle=color;c.lineWidth=(mine?4.2:3.2)*wide;c.stroke(w.line);
 if(z>.35){const move=calm||few?STEP*.7:stamp*.026,a=arrows(w,back?-move:move,back,area,view);c.globalAlpha=.8*strong;c.strokeStyle="#0a0810";c.lineWidth=7.5;c.stroke(a);c.globalAlpha=strong;c.strokeStyle=color;c.lineWidth=3.6;c.stroke(a);}
 if(!calm&&!few){
  const T=190*wide,run=stamp/9%T;c.lineDashOffset=back?run:-run;c.setLineDash([30*wide,T-30*wide]);
  if(mine){c.globalAlpha=.3;c.strokeStyle=color;c.lineWidth=13*wide;c.stroke(w.line);}
  c.globalAlpha=.9*strong;c.strokeStyle="#fffbe8";c.lineWidth=2.6*wide;c.stroke(w.line);c.setLineDash([]);
 }
 c.restore();
 function laid(r){if(!r.laid||r.laid.key!==den)r.laid=lay(r,from,to,den,view);return r.laid;}
}
// The card of an own squad on the road. Returns what must follow the clock.
export function marchCard({doc,add,button,language,t,busy,trip,place,cell,snapshot,progress,watched,watch,run}){
 const w=marchWords(language),names=unitNames(language),body=snapshot.character,gear=snapshot.inventory?.items?.find(i=>i.equipped&&i.templateId.startsWith("armor_"));
 const title=add("h2","","march-title"),head=add("div",undefined,"march-head"),face=add("span",undefined,"pl-face",head),img=add("span",undefined,"pl-wolf",face),text=add("div",undefined,"",head);
 const [x,y]=portrait({form:body.form,...(gear?{armor:gear.templateId.split("_")[1]}:{})});img.style.backgroundPosition=x*20+"% "+y*100/(FORMS.length-1)+"%";
 add("b",body.nickname+" · "+w.leader,"",text);
 add("span","🐺 "+w.squad+": "+trip.n+(trip.units?" · "+trip.units.map((n,i)=>n?names[["scout","guard","fang","raider"][i]]+" "+n:"").filter(Boolean).join(" · "):""),"world-facts",text);
 add("p","🎯 "+w.goal+": "+place+" · 📍 "+spell(cell),"world-facts");
 const bar=add("progress",undefined,"world-health march-bar"),time=add("p","","world-facts");bar.max=1000;
 const two=add("div",undefined,trip.recall?"world-two":""),see=button(watched()?w.stop:w.watch,()=>{see.disabled=false;watch();},false),end=trip.recall?button(w.call,()=>{end.disabled=false;confirmPay(doc,{title:w.ask,lines:[w.about],price:0,crystals:0,language,labels:{no:w.no},freeAction:w.call,run:()=>run(trip.recall)});},busy):null;
 const h=snapshot.lair?.haste;
 let command=null;
 const horns=h?stockedSizes(HORNS,h).map(id=>{
  const horn=button(hornLabel(snapshot,language,t,id),()=>{
   if(!command)return;
   if(h[id])run(command.replace(":horn:",":"+id+":"));
   else{horn.disabled=false;openSpeed(doc,id,{snapshot,language,run});}
  },busy||!h.left||!h[id]&&!snapshot.lair.prices?.speed?.[id]);
  return horn;
 }):[];
 two.append(see);if(end)two.append(end);else add("p",w.stay,"march-note");
 return now=>{
  command=hornOrder(trip.key,trip.m,now);
  for(const horn of horns)horn.hidden=!command;
  const {k,back,busy:at}=progress(trip.m,now),until=back?trip.m.end:at?trip.m.leave:trip.m.there,name=back?w.back:w[trip.kind];
  title.dataset.trip=back?"back":trip.kind;if(title.textContent!==name)title.textContent=name;
  bar.dataset.trip=title.dataset.trip;bar.value=Math.round(1000*(back?1-k:k));bar.setAttribute("aria-label",name);
  time.textContent="⏳ "+(back?w.coming:at?w.there:w.going)+" "+duration(Math.max(1000,until-now),t);
  const word=watched()?w.stop:w.watch;if(see.textContent!==word)see.textContent=word;
 };
}
