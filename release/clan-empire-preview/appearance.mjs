export const FORMS=Object.freeze(["black","silver"]);
export const STAGES=Object.freeze([1,10,25,50,100]);
export const isForm=f=>FORMS.includes(f);
export function stage(level){if(!Number.isSafeInteger(level)||level<1)throw Error("invalid_level");return STAGES.filter(n=>level>=n).length;}
export function imagePath(form,level){if(!isForm(form))throw Error("invalid_form");return "./assets/werewolves/"+form+"/stage-"+stage(level)+".webp";}
const names={
ru:{black:"Чёрный оборотень",silver:"Серебряная волчица",choose:"Выбери форму",missing:"Изображение ещё не добавлено",stage:"Стадия",blackStages:["Пробуждённый","Ночной охотник","Кровавый клык","Владыка ночи","Первородный"],silverStages:["Пробуждённая","Ночная охотница","Серебряный клык","Владычица ночи","Первородная"]},
uk:{black:"Чорний перевертень",silver:"Срібна вовчиця",choose:"Обери форму",missing:"Зображення ще не додано",stage:"Стадія",blackStages:["Пробуджений","Нічний мисливець","Криваве ікло","Володар ночі","Первородний"],silverStages:["Пробуджена","Нічна мисливиця","Срібне ікло","Володарка ночі","Первородна"]},
en:{black:"Black werewolf",silver:"Silver she-wolf",choose:"Choose a form",missing:"Artwork not yet added",stage:"Stage",blackStages:["Awakened","Night Hunter","Blood Fang","Lord of Night","Primordial"],silverStages:["Awakened","Night Huntress","Silver Fang","Lady of Night","Primordial"]}};
export const labels=lang=>names[lang]??names.ru;
const rendered=new WeakMap();
export function renderAppearance(doc,container,form,level,lang){
 if(!container)return;if(!isForm(form)){rendered.delete(container);container.replaceChildren();return;}const key=form+':'+stage(level)+':'+lang;if(rendered.get(container)===key&&container.childNodes.length===2)return;container.replaceChildren();rendered.set(container,key);
 const t=labels(lang),n=stage(level),title=doc.createElement("p"),frame=doc.createElement("div"),placeholder=doc.createElement("span"),img=doc.createElement("img");
 title.textContent=t[form+"Stages"][n-1]+" · "+t.stage+" "+n;frame.className="appearance-frame";placeholder.textContent=t.missing;img.alt=t[form];img.hidden=true;
 img.addEventListener("load",()=>{img.hidden=false;placeholder.hidden=true;},{once:true});img.addEventListener("error",()=>{img.hidden=true;placeholder.hidden=false;},{once:true});
 frame.append(placeholder,img);container.append(title,frame);img.src=imagePath(form,level);
}
