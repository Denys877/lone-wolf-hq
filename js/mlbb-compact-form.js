window.lwMountHistoryForm=function(root,config){
const form=document.createElement("form");
const title=document.createElement("h3");title.className="gold";title.textContent="MLBB · 5 матчей";form.append(title);
function field(parent,label,type,attrs={}){const l=document.createElement("label");l.textContent=label;const el=document.createElement("input");el.type=type;Object.assign(el,attrs);l.append(el);parent.append(l);return el;}
const file=field(form,"Скриншот пяти игр","file",{accept:"image/png,image/jpeg,image/webp",required:true});
const wins=field(form,"Количество побед","number",{required:true,min:"0",max:"5",step:"1"});
const losses=document.createElement("p"),points=document.createElement("p");
const mvp=field(form,"Количество MVP","number",{required:true,min:"0",max:"5",step:"1"});
form.append(losses,points);
function preview(){losses.textContent=wins.value===""?"Поражения: —":"Поражения: "+(5-Number(wins.value));points.textContent=wins.value===""||mvp.value===""?"Предварительные PTS: —":"Предварительные PTS: "+(Number(wins.value)*10+Number(mvp.value)*5);}
wins.oninput=mvp.oninput=preview;preview();
const btn=document.createElement("button");btn.type="submit";btn.textContent="Отправить на подтверждение";const status=document.createElement("p");status.setAttribute("role","status");form.append(btn,status);
form.addEventListener("submit",async e=>{e.preventDefault();if(btn.disabled)return;btn.disabled=true;try{const f=file.files[0];if(!f||f.size>5242880||!["image/png","image/jpeg","image/webp"].includes(f.type))throw Error("Выберите изображение до 5 МБ");const data={wins:Number(wins.value),mvp:Number(mvp.value)};if(![data.wins,data.mvp].every(n=>Number.isInteger(n)&&n>=0&&n<=5))throw Error("Укажите число от 0 до 5");const res=await fetch(config.endpoint,{method:"POST",headers:{authorization:"Bearer "+config.publicJwt,apikey:config.publicJwt,"x-telegram-init-data":config.initData,"x-match-data":encodeURIComponent(JSON.stringify(data)),"content-type":f.type},body:f});const result=await res.json();if(!res.ok||!result.ok)throw Error("Заявка не принята. Проверьте данные или обратитесь к командованию.");status.textContent="Заявка зарегистрирована: "+(result.status||result.review_status||"pending");form.reset();preview();}catch(err){status.textContent=err.message;}finally{btn.disabled=false;}});
root.replaceChildren(form);
};