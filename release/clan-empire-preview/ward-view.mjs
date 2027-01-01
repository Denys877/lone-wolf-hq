import {FEATHERS,stockedSizes,hasteMs,HASTE_SIGN} from "./dust-world.mjs";
import {serviceWords,openSpeed} from "./services.mjs";
import {duration} from "./lair-view.mjs";
import {unitNames} from "./army-view.mjs";
// The infirmary: how many warriors are healing and when each group gets up.
const words={
 ru:{title:"Лазарет",all:"Лечатся",last:"Все будут здоровы через",up:"Встанут через",ready:"Уже здоровы. Обнови игру",empty:"Лазарет пуст: все воины здоровы.",hint:"Раненые выздоравливают сами. Быстрее лечат командир Седая в вылазках и навык «Травник» на волчьих тропах."},
 uk:{title:"Лазарет",all:"Лікуються",last:"Усі будуть здорові через",up:"Встануть через",ready:"Уже здорові. Онови гру",empty:"Лазарет порожній: усі воїни здорові.",hint:"Поранені одужують самі. Швидше лікують командирка Сива у вилазках і навичка «Травник» на вовчих стежках."},
 en:{title:"Infirmary",all:"Healing",last:"Everybody is well in",up:"Back on their feet in",ready:"Already well. Refresh the game",empty:"The infirmary is empty: every warrior is well.",hint:"The wounded recover on their own. The commander Sage on raids and the skill Herbalist on the wolf trails make it faster."},
 ar:{title:"المشفى",all:"قيد العلاج",last:"يتعافى الجميع بعد",up:"الشفاء بعد",ready:"شُفي. حدّث اللعبة",empty:"المشفى خالٍ: كل المحاربين أصحاء.",hint:"يتعافى الجرحى وحدهم. الشيباء على رأس الحملة ودرب «العشّاب» يسرّعان الشفاء."},
 zh:{title:"医馆",all:"治疗中",last:"全员康复还需",up:"康复还需",ready:"已经痊愈。请刷新游戏",empty:"医馆是空的：所有战士都很健康。",hint:"伤员会自己恢复。带队远征的苍鬃和狼径上的“草药师”会让恢复更快。"},
 fr:{title:"Infirmerie",all:"Guérison",last:"Tout le monde va bien dans",up:"Sur pied dans",ready:"Déjà guéris. Actualise le jeu",empty:"L’infirmerie est vide : tous les guerriers vont bien.",hint:"Les blessés se remettent tout seuls. Grise en expédition et l’Herboriste des sentiers du loup accélèrent la guérison."}
};
export const wardWords=language=>words[language]??words.ru;
export function renderWard(kit,{ward,language,now,snapshot,doc,onBuy,onError}){
 const w=wardWords(language),{t,add,bar}=kit,names=Object.values(unitNames(language)),sum=u=>u.reduce((a,b)=>a+b,0),card=add("article",undefined,"lair-card");
 add("h3","🩹 "+w.title,"",card);
 if(!ward.length)add("p",w.empty,"",card);
 else{
  const last=Math.max(...ward.map(h=>h.until));
  add("p",w.all+": "+ward.reduce((n,h)=>n+sum(h.units),0)+(last>now?" · "+w.last+" "+duration(last-now,t):""),"",card);
  if(last>now){
   const {haste,prices}=snapshot.lair,price=prices?.speed?.feather;
   for(const id of stockedSizes(FEATHERS,haste)){
    const label=HASTE_SIGN.feather+" "+serviceWords(language).feather+" −"+duration(hasteMs(id),t)+" · ";
    if(haste?.[id])kit.button(label+"×"+haste[id],"haste:"+id+":"+last,false,card);
    else if(price&&onBuy){
     const button=kit.button(label+price[1]+" 💎","buy-feather",false,card);
     button.onclick=()=>{if(!button.disabled)openSpeed(doc,id,{snapshot,language,run:onBuy,onError});};
    }
   }
  }
  for(const h of ward){
   const row=kit.into(add("div",undefined,"ward-row",card)),left=h.until-now;
   row.add("p",h.units.map((n,i)=>n?names[i]+" ×"+n:"").filter(Boolean).join(" · "));
   row.add("p","⏳ "+(left>0?w.up+" "+duration(left,t):w.ready));
   bar(w.up,now-h.from,h.until-h.from,"wild-rank");
  }
 }
 add("p",w.hint,"",card);
}
