import {bossCell,bossRound,GREEN,HALF,RED,SIZE,at} from "./map-world.mjs";
import {crestColor} from "./clan-view.mjs";
// Finding the way in a big district: the small map, a jump to coordinates and
// places to remember. Bookmarks and the zoom are only a convenience of this device.
const words={
 ru:{hide:"Свернуть уведомления",show:"Показать уведомления",small:"Мини-карта",fold:"Свернуть мини-карту",open:"Показать мини-карту",where:"Координаты",title:"Куда идём?",here:"Ты смотришь на",go:"Перейти",own:"К моей цитадели",heart:"В центр",share:"Поделиться координатами",keep:"Запомнить это место",kept:"Запомненные места",none:"Пока пусто. Наведи карту на нужное место и запомни его.",full:"Можно запомнить не больше 12 мест.",drop:"Забыть",bad:"Введи числа от 0 до 199.",copied:"Скопировано",
  zones:["Зелёные земли: здесь живут стаи.","Жёлтый пояс: добыча богаче, враги сильнее.","Красный центр: дворец и мировой босс."]},
 uk:{hide:"Згорнути сповіщення",show:"Показати сповіщення",small:"Мінімапа",fold:"Згорнути мінімапу",open:"Показати мінімапу",where:"Координати",title:"Куди йдемо?",here:"Ти дивишся на",go:"Перейти",own:"До моєї цитаделі",heart:"До центру",share:"Поділитися координатами",keep:"Запам’ятати це місце",kept:"Запам’ятовані місця",none:"Поки порожньо. Наведи мапу на потрібне місце й запам’ятай його.",full:"Можна запам’ятати не більше 12 місць.",drop:"Забути",bad:"Введи числа від 0 до 199.",copied:"Скопійовано",
  zones:["Зелені землі: тут живуть зграї.","Жовтий пояс: здобич багатша, вороги сильніші.","Червоний центр: палац та світовий бос."]},
 en:{hide:"Fold the messages",show:"Show the messages",small:"Small map",fold:"Fold the small map",open:"Show the small map",where:"Coordinates",title:"Where to?",here:"You are looking at",go:"Go",own:"To my citadel",heart:"To the centre",share:"Share the coordinates",keep:"Remember this place",kept:"Remembered places",none:"Nothing yet. Bring the map to a place and remember it.",full:"No more than 12 places can be remembered.",drop:"Forget",bad:"Enter numbers from 0 to 199.",copied:"Copied",
  zones:["Green lands: packs live here.","Yellow belt: richer loot, stronger enemies.","Red centre: the palace and the world boss."]},
 ar:{hide:"إخفاء الإشعارات",show:"إظهار الإشعارات",small:"الخريطة الصغيرة",fold:"إخفاء الخريطة الصغيرة",open:"إظهار الخريطة الصغيرة",where:"الإحداثيات",title:"إلى أين؟",here:"أنت تنظر إلى",go:"اذهب",own:"إلى حصني",heart:"إلى الوسط",share:"مشاركة الإحداثيات",keep:"حفظ المكان",kept:"الأماكن المحفوظة",none:"لا يوجد شيء بعد. حرّك الخريطة إلى مكان واحفظه.",full:"يمكن حفظ 12 مكانًا كحد أعلى.",drop:"نسيان",bad:"اكتب أرقامًا من 0 إلى 199.",copied:"تم النسخ",
  zones:["الأرض الخضراء: هنا تعيش القطعان.","الحزام الأصفر: غنائم أكثر وأعداء أقوى.","الوسط الأحمر: القصر وزعيم العالم."]},
 zh:{hide:"收起通知",show:"显示通知",small:"小地图",fold:"收起小地图",open:"显示小地图",where:"坐标",title:"去哪里？",here:"你正在看",go:"前往",own:"回我的堡垒",heart:"去中央",share:"分享坐标",keep:"记住这个地点",kept:"记住的地点",none:"还没有。把地图移到一个地点，然后记住它。",full:"最多记住12个地点。",drop:"忘掉",bad:"请输入0到199的数字。",copied:"已复制",
  zones:["绿色土地：狼群住在这里。","黄色地带：战利品更多，敌人更强。","红色中央：宫殿和世界首领。"]},
 fr:{hide:"Replier les messages",show:"Montrer les messages",small:"Petite carte",fold:"Replier la petite carte",open:"Montrer la petite carte",where:"Coordonnées",title:"Où aller ?",here:"Tu regardes",go:"Aller",own:"Vers ma citadelle",heart:"Vers le centre",share:"Partager les coordonnées",keep:"Retenir ce lieu",kept:"Lieux retenus",none:"Rien encore. Amène la carte sur un lieu et retiens-le.",full:"On ne peut pas retenir plus de 12 lieux.",drop:"Oublier",bad:"Écris des nombres de 0 à 199.",copied:"Copié",
  zones:["Terres vertes : les meutes vivent ici.","Ceinture jaune : meilleur butin, ennemis plus forts.","Centre rouge : le palais et le boss mondial."]}
};
export const guideWords=language=>words[language]??words.ru;
export const point=cell=>{const {x,y}=at(cell);return "X "+x+" · Y "+y;};
const MOST=12,key="clan-empire:map-";
export function createMarks(win){
 const get=(name,other)=>{try{return JSON.parse(win.localStorage.getItem(key+name))??other;}catch{return other;}};
 const set=(name,value)=>{try{win.localStorage.setItem(key+name,JSON.stringify(value));}catch{}};
 const list=()=>{const l=get("marks",[]);return Array.isArray(l)?l.filter(c=>Number.isInteger(c)&&c>=0&&c<SIZE*SIZE).slice(0,MOST):[];};
 return {list,add(cell){const l=list();if(l.includes(cell))return true;if(l.length>=MOST)return false;set("marks",[...l,cell]);return true;},drop:cell=>set("marks",list().filter(c=>c!==cell)),
  zoom:()=>{const z=Number(get("zoom",0));return z>0?z:null;},keepZoom:z=>set("zoom",Math.round(z*100)/100),folded:()=>get("folded",false)===true,fold:on=>set("folded",on),render:()=>get("render",""),quiet:()=>get("quiet",false)===true,hush:on=>set("quiet",on)};
}
// The card with the jump, the buttons and the remembered places.
export function guideCard({add,button,language,cell,marks,go,home,heart,share,redraw}){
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
 add("p",g.kept,"world-facts");
 const list=marks.list();if(!list.length)add("p",g.none,"world-facts");
 for(const c of list){
  const line=add("div",undefined,"world-two"),to=add("button","⭐ "+point(c),"",line),no=add("button",g.drop,"",line);to.type=no.type="button";
  to.onclick=()=>go(c);no.onclick=()=>{marks.drop(c);redraw();};
 }
 g.zones.forEach((text,i)=>add("p",["🟢 ","🟡 ","🔴 "][i]+text,"world-facts"));
}
const PIX=200;
// A picture of 200 by 200 dots, one for every cell; the frame shows the screen.
export function createSmallMap({doc,canvas,jump}){
 canvas.width=canvas.height=PIX;
 const c=canvas.getContext("2d"),base=doc.createElement("canvas");base.width=base.height=PIX;const b=base.getContext("2d");
 const spot=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)/r.width*SIZE,(e.clientY-r.top)/r.height*SIZE];};
 let held=false;
 canvas.onpointerdown=e=>{held=true;try{canvas.setPointerCapture(e.pointerId);}catch{}jump(...spot(e));};
 canvas.onpointermove=e=>{if(held)jump(...spot(e));};canvas.onpointerup=canvas.onpointercancel=()=>{held=false;};
 const dot=(cell,color,s)=>{const p=at(cell);b.fillStyle=color;b.fillRect(p.x-s/2+.5,p.y-s/2+.5,s,s);};
 return {
  // Drawn again only when the answer of the server has changed.
  base({homes=[],mates=[],own,forts}){
   for(const [edge,color] of [[0,"#23412c"],[GREEN,"#5b4d22"],[RED,"#58251f"]]){b.fillStyle=color;b.fillRect(edge,edge,SIZE-2*edge,SIZE-2*edge);}
   const o=forts?.[0]?.owner;if(o){b.globalAlpha=.4;b.fillStyle=crestColor(o.crest);b.fillRect(GREEN,GREEN,SIZE-2*GREEN,SIZE-2*GREEN);b.globalAlpha=1;}
   b.fillStyle="#e0d3b4";b.fillRect(HALF-8,HALF-5,16,11);dot(bossCell(bossRound(Date.now()).n),"#ff7a5c",9);
   for(const h of homes)dot(h,"#a9c3b2",2);
   for(const m of mates)dot(m.home,"#ffd36b",5);
   if(Number.isInteger(own)){dot(own,"#14110c",10);dot(own,"#ffffff",7);}
  },
  draw(x0,y0,x1,y1){
   c.clearRect(0,0,PIX,PIX);c.drawImage(base,0,0);c.strokeStyle="#fff0c9";c.lineWidth=3;c.strokeRect(x0+1.5,y0+1.5,Math.max(6,x1-x0-3),Math.max(6,y1-y0-3));
  }
 };
}
