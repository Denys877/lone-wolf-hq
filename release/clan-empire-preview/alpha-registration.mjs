import {FREE_FORMS,labels,renderAppearance} from "./appearance.mjs";
const words={ru:["Создание персонажа","Имя","Создать","Не удалось создать персонажа"],uk:["Створення персонажа","Ім’я","Створити","Не вдалося створити персонажа"],en:["Create character","Name","Create","Could not create character"],ar:["إنشاء شخصية","الاسم","إنشاء","تعذر إنشاء الشخصية"],zh:["创建角色","名字","创建","无法创建角色"],fr:["Créer le personnage","Nom","Créer","Impossible de créer le personnage"]};
export function renderAlphaRegistration(root,{session,language="ru",onReady=()=>{}}){
 root.replaceChildren();
 if(session.getState().phase!=="new"){root.hidden=true;return;}
 root.hidden=false;
 const t=words[language]??words.ru,looks=labels(language),doc=root.ownerDocument;
 const el=(tag,label)=>{const n=doc.createElement(tag);if(label)n.textContent=label;return n;};
 const form=el("form"),name=el("input"),label=el("label",t[1]),select=el("select"),preview=el("div"),submit=el("button",t[2]),status=el("p");
 name.required=true;name.minLength=2;name.maxLength=32;label.append(name);
 for(const [value,title] of FREE_FORMS.map(id=>[id,looks[id]])){const option=el("option",title);option.value=value;select.append(option);}
 const draw=()=>renderAppearance(doc,preview,select.value,1,language,{gear:[]});
 select.addEventListener("change",draw);draw();
 status.setAttribute("role","status");submit.type="submit";
 let busy=false;
 form.addEventListener("submit",async e=>{
  e.preventDefault();if(busy)return;busy=true;submit.disabled=name.disabled=select.disabled=true;status.textContent="";
  try{const state=await session.register(name.value,select.value);if(state.phase==="ready"){root.hidden=true;root.replaceChildren();onReady(state);}else status.textContent=state.error==="invalid_nickname"?({ru:"Это имя нельзя использовать. Выбери другое.",uk:"Це ім’я не можна використати. Обери інше.",en:"This name is not allowed. Pick another.",ar:"هذا الاسم غير مناسب. اختر اسمًا آخر.",zh:"这个名字不能用，请换一个。",fr:"Ce nom n’est pas autorisé. Choisis-en un autre."})[language]??t[3]:t[3];}
  catch{status.textContent=t[3];}
  finally{busy=false;submit.disabled=name.disabled=select.disabled=false;}
 });
 const visualNote=el("p",({ru:"Характеристики и возможности у всех обликов одинаковы. Вид меняется от надетых вещей.",uk:"Характеристики та можливості в усіх виглядів однакові. Вигляд змінюється від одягнених речей.",en:"Every look has the same stats and abilities. The clothes you wear change how it looks.",ar:"كل المظاهر متساوية في الصفات والقدرات. الملابس التي ترتديها تغيّر الشكل.",zh:"所有外形的属性和能力都一样。穿戴的衣装会改变模样。",fr:"Toutes les apparences ont les mêmes statistiques et capacités. Les vêtements portés changent l’allure."})[language]??"Every look has the same stats and abilities. The clothes you wear change how it looks.");
 form.append(label,select,visualNote,preview,submit,status);root.append(el("h2",t[0]),form);
}
