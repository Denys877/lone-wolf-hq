// Day or night over the camp and the yard of the hall: the player's own choice, kept on
// this device. There is no clock behind it, and nothing in the rules of the game asks for it.
const KEY="clan-empire.camp-time",heard=new Set();let time=null;
export const TIMES=Object.freeze(["day","night"]);
export const words=Object.freeze({ru:["Время суток","День","Ночь"],uk:["Час доби","День","Ніч"],en:["Time of day","Day","Night"],ar:["وقت اليوم","نهار","ليل"],zh:["昼夜","白天","夜晚"],fr:["Moment du jour","Jour","Nuit"]});
export function campTime(){
 if(!time){try{time=globalThis.localStorage?.getItem(KEY);}catch{/* A private window begins with the day. */}if(!TIMES.includes(time))time="day";}
 return time;
}
export function setCampTime(value){
 if(!TIMES.includes(value)||value===campTime())return;
 time=value;try{globalThis.localStorage?.setItem(KEY,value);}catch{/* It holds until the game is closed. */}
 for(const run of [...heard])run(value);
}
export function onCampTime(run){heard.add(run);return ()=>{heard.delete(run);};}
// The two keys in the settings, under the language.
export function mountCampTime({doc}){
 const lang=doc.getElementById("lang");if(!lang)return null;
 const row=doc.createElement("div"),name=doc.createElement("span"),keys=TIMES.map(id=>{const b=doc.createElement("button");b.type="button";b.dataset.time=id;b.onclick=()=>setCampTime(id);return b;});
 row.className="camp-time";row.setAttribute("role","group");row.append(name,...keys);
 const speak=()=>{const t=words[lang.value]??words.ru;name.textContent=t[0];row.setAttribute("aria-label",t[0]);keys.forEach((b,i)=>{b.textContent=(i?"🌙 ":"☀️ ")+t[i+1];});};
 const mark=()=>keys.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.time===campTime())));
 speak();mark();lang.addEventListener("change",speak);onCampTime(mark);lang.after(row);
 return row;
}
