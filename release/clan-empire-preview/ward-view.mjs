import {duration} from "./lair-view.mjs";
import {unitNames} from "./army-view.mjs";
// The infirmary: how many warriors are healing and when each group gets up.
const words={
 ru:{title:"Лазарет",all:"Лечатся",last:"Все будут здоровы через",up:"Встанут через",ready:"Уже здоровы. Обнови игру",empty:"Лазарет пуст: все воины здоровы.",hint:"Раненые выздоравливают сами, никто не погибает. Быстрее лечат командир Седая в вылазках и навык «Травник» на волчьих тропах."},
 uk:{title:"Лазарет",all:"Лікуються",last:"Усі будуть здорові через",up:"Встануть через",ready:"Уже здорові. Онови гру",empty:"Лазарет порожній: усі воїни здорові.",hint:"Поранені одужують самі, ніхто не гине. Швидше лікують командирка Сива у вилазках і навичка «Травник» на вовчих стежках."},
 en:{title:"Infirmary",all:"Healing",last:"Everybody is well in",up:"Back on their feet in",ready:"Already well. Refresh the game",empty:"The infirmary is empty: every warrior is well.",hint:"The wounded recover on their own, nobody dies. The commander Sage on raids and the skill Herbalist on the wolf trails make it faster."}
};
export const wardWords=language=>words[language]??words.ru;
export function renderWard(kit,{ward,language,now}){
 const w=wardWords(language),{t,add,bar}=kit,names=Object.values(unitNames(language)),sum=u=>u.reduce((a,b)=>a+b,0),card=add("article",undefined,"lair-card");
 add("h3","🩹 "+w.title,"",card);
 if(!ward.length)add("p",w.empty,"",card);
 else{
  const last=Math.max(...ward.map(h=>h.until));
  add("p",w.all+": "+ward.reduce((n,h)=>n+sum(h.units),0)+(last>now?" · "+w.last+" "+duration(last-now,t):""),"",card);
  if(last>now)kit.dust("heal",card);
  for(const h of ward){
   const row=kit.into(add("div",undefined,"ward-row",card)),left=h.until-now;
   row.add("p",h.units.map((n,i)=>n?names[i]+" ×"+n:"").filter(Boolean).join(" · "));
   row.add("p","⏳ "+(left>0?w.up+" "+duration(left,t):w.ready));
   bar(w.up,now-h.from,h.until-h.from,"wild-rank");
  }
 }
 add("p",w.hint,"",card);
}
