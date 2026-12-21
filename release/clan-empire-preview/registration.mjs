import {labels,renderAppearance} from "./appearance.mjs";
import {createCharacterClient} from "./character-client.mjs";
import {createRegistrationController} from "./registration-controller.mjs";
import {renderCharacter} from "./character.mjs";
import {registrationConfig} from "./registration-config.mjs";
const messages={
 ru:{disabled:"Регистрация пока не подключена к серверу.",idle:"Войти в игру",loading:"Загрузка…",new:"Создай своего персонажа",ready:"Персонаж загружен",error:"Не удалось загрузить персонажа",authentication_required:"Необходимо заново войти в игру.",rate_limited:"Слишком много запросов. Попробуй позже.",invalid_nickname:"Имя должно содержать от 2 до 32 символов.",invalid_request:"Проверь введённые данные.",invalid_response:"Некорректный ответ сервера.",service_unavailable:"Сервер временно недоступен.",nickname:"Имя персонажа",create:"Создать персонажа",refresh:"Обновить / повторить вход",preview:"Демонстрация профиля"},
 uk:{disabled:"Реєстрація ще не підключена до сервера.",idle:"Увійти в гру",loading:"Завантаження…",new:"Створи свого персонажа",ready:"Персонаж завантажено",error:"Не вдалося завантажити персонажа",authentication_required:"Потрібно знову увійти в гру.",rate_limited:"Забагато запитів. Спробуй пізніше.",invalid_nickname:"Ім’я має містити від 2 до 32 символів.",invalid_request:"Перевір введені дані.",invalid_response:"Некоректна відповідь сервера.",service_unavailable:"Сервер тимчасово недоступний.",nickname:"Ім’я персонажа",create:"Створити персонажа",refresh:"Оновити / повторити вхід",preview:"Демонстрація профілю"},
 en:{disabled:"Registration is not connected to a server yet.",idle:"Enter game",loading:"Loading…",new:"Create your character",ready:"Character loaded",error:"Could not load character",authentication_required:"Sign in again.",rate_limited:"Too many requests. Try later.",invalid_nickname:"Name must contain 2–32 characters.",invalid_request:"Check your input.",invalid_response:"Invalid server response.",service_unavailable:"Server temporarily unavailable.",nickname:"Character name",create:"Create character",refresh:"Refresh / retry sign-in",preview:"Profile demonstration"}
};
const el=id=>document.getElementById(id);
let controller=null,state={phase:"disabled",character:null,error:null};
function draw(){
 const lang=el("lang").value,t=messages[lang]??messages.ru,a=labels(lang);
 const form=document.querySelector("input[name=form]:checked")?.value;
 el("form-label").textContent=a.choose;el("black-label").textContent=a.black;el("silver-label").textContent=a.silver;
 if(state.phase==="new")renderAppearance(document,el("form-preview"),form,1,lang);else el("form-preview").replaceChildren();
 document.documentElement.lang=lang;
 el("status").textContent=state.error?(state.error==="invalid_form"?a.choose:t[state.error]):t[state.phase];
 el("signup").hidden=state.phase!=="new";
 el("profile").hidden=state.phase!=="ready";
 el("refresh").hidden=!controller||state.phase==="loading"||state.phase==="new";
 el("signup-title").textContent=t.new;el("nickname-label").textContent=t.nickname;el("create").textContent=t.create;el("refresh").textContent=t.refresh;el("preview-link").textContent=t.preview;
 if(state.phase==="ready"){renderCharacter(document,state.character,lang,{demo:false});el("nickname").value="";}
 else{el("appearance").replaceChildren();el("name").textContent="";el("level").textContent="";el("bars").replaceChildren();el("stats").replaceChildren();el("gameid").textContent="";}
}
el("lang").addEventListener("change",draw);
el("signup-form").addEventListener("change",e=>{if(e.target.name==="form")draw();});
el("signup-form").addEventListener("submit",e=>{e.preventDefault();controller?.register(el("nickname").value,document.querySelector("input[name=form]:checked")?.value);});
el("refresh").addEventListener("click",()=>controller?.load());
if(registrationConfig){
 try{controller=createRegistrationController({client:createCharacterClient(registrationConfig),onState:s=>{state=s;draw();}});controller.load();}
 catch{state={phase:"error",character:null,error:"service_unavailable"};}
}
draw();
