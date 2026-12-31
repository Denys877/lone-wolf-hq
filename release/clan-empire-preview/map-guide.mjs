import {bossCell,bossRound,GREEN,HALF,RED,SIZE,at} from "./map-world.mjs";
import {crestColor} from "./clan-view.mjs";
// Finding the way in a big district: the small map, a jump to coordinates and
// places to remember. Bookmarks and the zoom are only a convenience of this device.
const words={
 ru:{light:["Облегчённая графика","включена","выключена"],hide:"Свернуть уведомления",show:"Показать уведомления",small:"Мини-карта",fold:"Свернуть мини-карту",open:"Показать мини-карту",where:"Координаты",title:"Куда идём?",here:"Ты смотришь на",go:"Перейти",own:"К моей цитадели",heart:"В центр",share:"Поделиться координатами",keep:"Запомнить это место",kept:"Запомненные места",none:"Пока пусто. Наведи карту на нужное место и запомни его.",full:"Можно запомнить не больше 12 мест.",drop:"Забыть",bad:"Введи числа от 0 до 199.",copied:"Скопировано",
  zones:["Зелёные земли: здесь живут стаи.","Жёлтый пояс: добыча богаче, враги сильнее.","Красный центр: дворец и мировой босс."]},
 uk:{light:["Полегшена графіка","увімкнена","вимкнена"],hide:"Згорнути сповіщення",show:"Показати сповіщення",small:"Мінімапа",fold:"Згорнути мінімапу",open:"Показати мінімапу",where:"Координати",title:"Куди йдемо?",here:"Ти дивишся на",go:"Перейти",own:"До моєї цитаделі",heart:"До центру",share:"Поділитися координатами",keep:"Запам’ятати це місце",kept:"Запам’ятовані місця",none:"Поки порожньо. Наведи мапу на потрібне місце й запам’ятай його.",full:"Можна запам’ятати не більше 12 місць.",drop:"Забути",bad:"Введи числа від 0 до 199.",copied:"Скопійовано",
  zones:["Зелені землі: тут живуть зграї.","Жовтий пояс: здобич багатша, вороги сильніші.","Червоний центр: палац та світовий бос."]},
 en:{light:["Light graphics","on","off"],hide:"Fold the messages",show:"Show the messages",small:"Small map",fold:"Fold the small map",open:"Show the small map",where:"Coordinates",title:"Where to?",here:"You are looking at",go:"Go",own:"To my citadel",heart:"To the centre",share:"Share the coordinates",keep:"Remember this place",kept:"Remembered places",none:"Nothing yet. Bring the map to a place and remember it.",full:"No more than 12 places can be remembered.",drop:"Forget",bad:"Enter numbers from 0 to 199.",copied:"Copied",
  zones:["Green lands: packs live here.","Yellow belt: richer loot, stronger enemies.","Red centre: the palace and the world boss."]},
 ar:{light:["رسوم خفيفة","مفعّلة","متوقفة"],hide:"إخفاء الإشعارات",show:"إظهار الإشعارات",small:"الخريطة الصغيرة",fold:"إخفاء الخريطة الصغيرة",open:"إظهار الخريطة الصغيرة",where:"الإحداثيات",title:"إلى أين؟",here:"أنت تنظر إلى",go:"اذهب",own:"إلى حصني",heart:"إلى الوسط",share:"مشاركة الإحداثيات",keep:"حفظ المكان",kept:"الأماكن المحفوظة",none:"لا يوجد شيء بعد. حرّك الخريطة إلى مكان واحفظه.",full:"يمكن حفظ 12 مكانًا كحد أعلى.",drop:"نسيان",bad:"اكتب أرقامًا من 0 إلى 199.",copied:"تم النسخ",
  zones:["الأرض الخضراء: هنا تعيش القطعان.","الحزام الأصفر: غنائم أكثر وأعداء أقوى.","الوسط الأحمر: القصر وزعيم العالم."]},
 zh:{light:["精简画面","开","关"],hide:"收起通知",show:"显示通知",small:"小地图",fold:"收起小地图",open:"显示小地图",where:"坐标",title:"去哪里？",here:"你正在看",go:"前往",own:"回我的堡垒",heart:"去中央",share:"分享坐标",keep:"记住这个地点",kept:"记住的地点",none:"还没有。把地图移到一个地点，然后记住它。",full:"最多记住12个地点。",drop:"忘掉",bad:"请输入0到199的数字。",copied:"已复制",
  zones:["绿色土地：狼群住在这里。","黄色地带：战利品更多，敌人更强。","红色中央：宫殿和世界首领。"]},
 fr:{light:["Graphismes allégés","activés","désactivés"],hide:"Replier les messages",show:"Montrer les messages",small:"Petite carte",fold:"Replier la petite carte",open:"Montrer la petite carte",where:"Coordonnées",title:"Où aller ?",here:"Tu regardes",go:"Aller",own:"Vers ma citadelle",heart:"Vers le centre",share:"Partager les coordonnées",keep:"Retenir ce lieu",kept:"Lieux retenus",none:"Rien encore. Amène la carte sur un lieu et retiens-le.",full:"On ne peut pas retenir plus de 12 lieux.",drop:"Oublier",bad:"Écris des nombres de 0 à 199.",copied:"Copié",
  zones:["Terres vertes : les meutes vivent ici.","Ceinture jaune : meilleur butin, ennemis plus forts.","Centre rouge : le palais et le boss mondial."]}
};
export const guideWords=language=>words[language]??words.ru;
export const point=cell=>{const {x,y}=at(cell);return "X\u00a0"+x+" · Y\u00a0"+y;};
const MOST=12,key="clan-empire:map-";
export function createMarks(win){
 const get=(name,other)=>{try{return JSON.parse(win.localStorage.getItem(key+name))??other;}catch{return other;}};
 const set=(name,value)=>{try{win.localStorage.setItem(key+name,JSON.stringify(value));}catch{}};
 const list=()=>{const l=get("marks",[]);return Array.isArray(l)?l.filter(c=>Number.isInteger(c)&&c>=0&&c<SIZE*SIZE).slice(0,MOST):[];};
 return {list,add(cell){const l=list();if(l.includes(cell))return true;if(l.length>=MOST)return false;set("marks",[...l,cell]);return true;},drop:cell=>set("marks",list().filter(c=>c!==cell)),
  zoom:()=>{const z=Number(get("zoom",0));return z>0?z:null;},keepZoom:z=>set("zoom",Math.round(z*100)/100),folded:()=>get("folded",false)===true,fold:on=>set("folded",on),render:()=>get("render",""),quiet:()=>get("quiet",false)===true,hush:on=>set("quiet",on),light:()=>get("light",false)===true,lighten:on=>set("light",on)};
}
// The card with the jump, the buttons and the remembered places.
export function guideCard({add,button,language,cell,marks,go,home,heart,share,redraw,light}){
 const g=guideWords(language);
 add("h2",g.title,"title-face");add("p","📍 "+g.here+": "+point(cell),"world-facts");
 const row=add("div",undefined,"world-jump"),fields=["X","Y"].map((name,i)=>{const label=add("label",name,"",row),input=add("input",undefined,"",label);Object.assign(input,{type:"number",inputMode:"numeric",min:0,max:SIZE-1,value:Object.values(at(cell))[i]});return input;});
 const hint=add("p",g.bad,"world-facts");hint.hidden=true;hint.setAttribute("role","status");
 const jump=button(g.go,()=>{
  jump.disabled=false;const [x,y]=fields.map(f=>f.value.trim()===""?NaN:Number(f.value));
  if(![x,y].every(n=>Number.isInteger(n)&&n>=0&&n<SIZE)){hint.hidden=false;return;}
  fields.forEach(f=>f.blur());go(y*SIZE+x);
 },false,"world-send");
 for(const f of fields)f.onkeydown=e=>{if(e.key==="Enter")jump.click();};
 const two=add("div",undefined,"world-two");
 for(const [text,run] of [[g.own,home],[g.heart,heart]]){const b=add("button",text,"",two);b.type="button";b.disabled=!run;b.onclick=()=>run?.();}
 const tell=button(g.share,()=>{tell.disabled=false;share(point(cell),()=>{tell.textContent="✓ "+g.copied;});});
 const keep=button("⭐ "+g.keep,()=>{if(marks.add(cell))redraw();else keep.textContent=g.full;});
 // For a phone that gets hot or slow: fewer dots, no smoke, no patrols.
 const easy=()=>"🍃 "+g.light[0]+": "+g.light[marks.light()?1:2],calmer=button(easy(),()=>{calmer.disabled=false;marks.lighten(!marks.light());calmer.textContent=easy();light?.();});
 add("p",g.kept,"world-facts");
 const list=marks.list();if(!list.length)add("p",g.none,"world-facts");
 for(const c of list){
  const line=add("div",undefined,"world-two"),to=add("button","⭐ "+point(c),"",line),no=add("button",g.drop,"",line);to.type=no.type="button";
  to.onclick=()=>go(c);no.onclick=()=>{marks.drop(c);redraw();};
 }
 g.zones.forEach((text,i)=>add("p",["🟢 ","🟡 ","🔴 "][i]+text,"world-facts"));
}
const PIX=400,DOT=PIX/SIZE;
// The land as the big map has it: woods, mountains, rivers and lakes (assets/map/small.webp, two dots
// for a cell); over it the belts, the palace, the lairs and the frame of the screen.
export function createSmallMap({doc,canvas,jump}){
 canvas.width=canvas.height=PIX;
 const c=canvas.getContext("2d"),base=doc.createElement("canvas");base.width=base.height=PIX;const b=base.getContext("2d");
 const spot=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)/r.width*SIZE,(e.clientY-r.top)/r.height*SIZE];};
 let held=false,land=null,last=null,frame=null;
 canvas.onpointerdown=e=>{held=true;try{canvas.setPointerCapture(e.pointerId);}catch{}jump(...spot(e));};
 canvas.onpointermove=e=>{if(held)jump(...spot(e));};canvas.onpointerup=canvas.onpointercancel=()=>{held=false;};
 const place=cell=>{const p=at(cell);return [(p.x+.5)*DOT,(p.y+.5)*DOT];};
 // A little house: a roof over a wall, dark around, so it is seen on every ground.
 const house=(cell,color,s)=>{const [x,y]=place(cell);b.beginPath();b.moveTo(x-s,y-s*.05);b.lineTo(x,y-s);b.lineTo(x+s,y-s*.05);b.lineTo(x+s*.7,y-s*.05);b.lineTo(x+s*.7,y+s*.8);b.lineTo(x-s*.7,y+s*.8);b.lineTo(x-s*.7,y-s*.05);b.closePath();b.lineJoin="round";b.strokeStyle="#0c0a0e";b.lineWidth=s*.5;b.stroke();b.fillStyle=color;b.fill();};
 function base0({homes=[],mates=[],own,forts}){
  if(land)b.drawImage(land,0,0,PIX,PIX);else{b.fillStyle="#2c3d28";b.fillRect(0,0,PIX,PIX);}
  for(const [edge,color,line] of [[GREEN,"#d2a02c2e","#e0c060"],[RED,"#c0301e42","#ff7a5c"]]){const p=edge*DOT,s=(SIZE-2*edge)*DOT;b.fillStyle=color;b.fillRect(p,p,s,s);b.strokeStyle=line;b.lineWidth=2.5;b.strokeRect(p,p,s,s);}
  const o=forts?.[0]?.owner;if(o){b.globalAlpha=.28;b.fillStyle=crestColor(o.crest);b.fillRect(GREEN*DOT,GREEN*DOT,(SIZE-2*GREEN)*DOT,(SIZE-2*GREEN)*DOT);b.globalAlpha=1;}
  // The palace: three towers and a gate in the colour of its clan.
  const m=HALF*DOT;b.beginPath();for(const [x,y] of [[-17,13],[-17,-9],[-12,-15],[-7,-9],[-7,-3],[-5,-3],[-5,-17],[0,-24],[5,-17],[5,-3],[7,-3],[7,-9],[12,-15],[17,-9],[17,13]])b.lineTo(m+x,m+y);b.closePath();b.lineJoin="round";b.strokeStyle="#0c0a0e";b.lineWidth=5;b.stroke();b.fillStyle="#f0dfb0";b.fill();b.fillStyle=o?crestColor(o.crest):"#4a3a2a";b.fillRect(m-4,m+2,8,11);
  const [x,y]=place(bossCell(bossRound(Date.now()).n));b.fillStyle="#ff6a4a";b.strokeStyle="#0c0a0e";b.lineWidth=3;b.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,q=i%2?4:10;b.lineTo(x+Math.sin(a)*q,y-Math.cos(a)*q);}b.closePath();b.stroke();b.fill();
  const kin=new Set(mates.map(p=>p.home));
  for(const h of homes)if(h!==own&&!kin.has(h))house(h,"#ff9d86",4);
  for(const p of mates)house(p.home,"#79bdff",6);
  if(Number.isInteger(own))house(own,"#ffd84a",9);
 }
 const draw=(x0,y0,x1,y1)=>{frame=[x0,y0,x1,y1];
  c.clearRect(0,0,PIX,PIX);c.drawImage(base,0,0);const w=Math.max(12,(x1-x0)*DOT-4),h=Math.max(12,(y1-y0)*DOT-4),x=(x0+x1)/2*DOT-w/2,y=(y0+y1)/2*DOT-h/2;for(const [color,s] of [["#0c0a0ecc",7],["#fff0c9",3.5]]){c.strokeStyle=color;c.lineWidth=s;c.strokeRect(x,y,w,h);}
 };
 return {
  land(i){land=i;if(last){base0(last);if(frame)draw(...frame);}},
  // Drawn again only when the answer of the server has changed.
  base(next){last=next;base0(next);},draw
 };
}
