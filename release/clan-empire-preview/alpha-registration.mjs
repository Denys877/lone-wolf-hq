import {renderAppearance} from "./appearance.mjs";
const words={ru:["Создание персонажа","Имя","Чёрный волк","Серебряная волчица","Создать","Не удалось создать персонажа"],uk:["Створення персонажа","Ім’я","Чорний вовк","Срібна вовчиця","Створити","Не вдалося створити персонажа"],en:["Create character","Name","Black wolf","Silver she-wolf","Create","Could not create character"]};
export function renderAlphaRegistration(root,{session,language="ru",onReady=()=>{}}){
 root.replaceChildren();
 if(session.getState().phase!=="new"){root.hidden=true;return;}
 root.hidden=false;
 const t=words[language]??words.ru,doc=root.ownerDocument;
 const el=(tag,label)=>{const n=doc.createElement(tag);if(label)n.textContent=label;return n;};
 const form=el("form"),name=el("input"),label=el("label",t[1]),select=el("select"),preview=el("div"),submit=el("button",t[4]),status=el("p");
 name.required=true;name.minLength=2;name.maxLength=32;label.append(name);
 for(const [value,title] of [["black",t[2]],["silver",t[3]]]){const option=el("option",title);option.value=value;select.append(option);}
 const draw=()=>renderAppearance(doc,preview,select.value,1,language,{gear:[]});
 select.addEventListener("change",draw);draw();
 status.setAttribute("role","status");submit.type="submit";
 let busy=false;
 form.addEventListener("submit",async e=>{
  e.preventDefault();if(busy)return;busy=true;submit.disabled=name.disabled=select.disabled=true;status.textContent="";
  try{const state=await session.register(name.value,select.value);if(state.phase==="ready"){root.hidden=true;root.replaceChildren();onReady(state);}else status.textContent=state.error==="invalid_nickname"?({ru:"Это имя нельзя использовать. Выбери другое.",uk:"Це ім’я не можна використати. Обери інше.",en:"This name is not allowed. Pick another."})[language]??t[5]:t[5];}
  catch{status.textContent=t[5];}
  finally{busy=false;submit.disabled=name.disabled=select.disabled=false;}
 });
 const visualNote=el("p",({ru:"У каждой формы 11 собственных обликов. Характеристики и возможности одинаковы.",uk:"Кожна форма має 11 власних виглядів. Характеристики та можливості однакові.",en:"Each form has 11 unique appearances with identical stats and abilities."})[language]??"Each form has 11 unique appearances with identical stats and abilities.");
 form.append(label,select,visualNote,preview,submit,status);root.append(el("h2",t[0]),form);
}
