// The camp fire always burns, by day and by night. This is the card it opens:
// a line about the flames and the offers of the fire (camp-flame.mjs).
const words={
 ru:{title:"У костра",fire:"Зажги лунное пламя. На 2 часа скорость восстановления энергии вырастет на 20%, даже если ты выйдешь из игры.",close:"Закрыть"},
 uk:{title:"Біля багаття",fire:"Запали місячне полум’я. На 2 години енергія відновлюватиметься на 20% швидше, навіть поза грою.",close:"Закрити"},
 en:{title:"By the fire",fire:"Light the moon flame to recover energy 20% faster for 2 hours, even offline.",close:"Close"},
 ar:{title:"عند النار",fire:"لهب القمر يسرّع استعادة الطاقة بنسبة 20% لمدة ساعتين. يعمل حتى خارج اللعبة.",close:"إغلاق"},
 zh:{title:"营火旁",fire:"点燃月之火焰，2小时内体力恢复加快20%，离线也有效。",close:"关闭"},
 fr:{title:"Au coin du feu",fire:"Allume la flamme lunaire pour récupérer l’énergie 20% plus vite pendant 2 heures, même hors ligne.",close:"Fermer"}
};
const TICK=60000;
export const hearthWords=language=>words[language]??words.ru;
export function mountHearth({doc,card,offers=null}){
 let on=false,opened=false,language="ru",timer=0,drawn="";
 card.hidden=true;
 function close(){opened=false;offers?.reset();drawn="";card.hidden=true;card.replaceChildren();}
 function draw(){
  if(!opened)return;
  const t=hearthWords(language),extra=offers?.key(),key=[language,extra].join();
  // A redraw never takes a button from under a finger.
  if(extra===null||key===drawn)return;
  drawn=key;
  const add=(tag,text,cls,to=card)=>{const n=doc.createElement(tag);n.textContent=text;if(cls)n.className=cls;to.append(n);return n;};
  card.replaceChildren();
  const shut=add("button","✕","world-close");shut.type="button";shut.setAttribute("aria-label",t.close);shut.onclick=close;
  card.scrollTop=0;card.hidden=false;
  if(offers?.inside()){offers.draw(add);return;}
  add("h2",t.title);add("p",t.fire);
  offers?.list(add);
 }
 // The offers count minutes, so an open card is looked at once a minute.
 function plan(){clearTimeout(timer);if(on)timer=setTimeout(()=>{draw();plan();},TICK);}
 const wake=()=>{if(on&&!doc.hidden){draw();plan();}};
 return Object.freeze({close,draw,
  open(){opened=true;draw();},
  show(lang){
   if(!on){on=true;doc.addEventListener("visibilitychange",wake);}
   language=lang;draw();plan();
  },
  hide(){if(!on)return;on=false;doc.removeEventListener("visibilitychange",wake);clearTimeout(timer);close();}
 });
}
