import {renderNavigation} from "./game-navigation.mjs";
import {createPendingHuntStorage} from "./hunt-pending.mjs";
import {mountHuntPanel} from "./hunt-panel.mjs";
import {mountShopPanel} from "./shop-panel.mjs";
import {createInventoryController} from "./inventory-controller.mjs";
import {renderInventory} from "./inventory-view.mjs";
import {renderWallet} from "./wallet-view.mjs";
import {createQuestController} from "./quest-controller.mjs";
import {renderQuests} from "./quest-view.mjs";
import {labels,renderAppearance} from "./appearance.mjs";
import {createGameEntry} from "./game-entry.mjs";
import {renderCharacter} from "./character.mjs";
import {registrationConfig} from "./registration-config.mjs";
const messages={
 ru:{disabled:"Регистрация пока не подключена к серверу.",idle:"Войти в игру",loading:"Загрузка…",new:"Создай своего персонажа",ready:"Персонаж загружен",error:"Не удалось загрузить персонажа",authentication_required:"Закрой и заново открой игру через Telegram. Вход из браузера ещё не подключён.",logout_unconfirmed:"Выход выполнен на устройстве, но сервер не подтвердил отзыв сессии.",logout:"Выйти",rate_limited:"Слишком много запросов. Попробуй позже.",invalid_nickname:"Имя должно содержать от 2 до 32 символов.",invalid_request:"Проверь введённые данные.",invalid_response:"Некорректный ответ сервера.",service_unavailable:"Сервер временно недоступен.",nickname:"Имя персонажа",create:"Создать персонажа",refresh:"Обновить / повторить вход",preview:"Демонстрация профиля"},
 uk:{disabled:"Реєстрація ще не підключена до сервера.",idle:"Увійти в гру",loading:"Завантаження…",new:"Створи свого персонажа",ready:"Персонаж завантажено",error:"Не вдалося завантажити персонажа",authentication_required:"Закрий і знову відкрий гру через Telegram. Вхід із браузера ще не підключено.",logout_unconfirmed:"Вихід виконано на пристрої, але сервер не підтвердив відкликання сесії.",logout:"Вийти",rate_limited:"Забагато запитів. Спробуй пізніше.",invalid_nickname:"Ім’я має містити від 2 до 32 символів.",invalid_request:"Перевір введені дані.",invalid_response:"Некоректна відповідь сервера.",service_unavailable:"Сервер тимчасово недоступний.",nickname:"Ім’я персонажа",create:"Створити персонажа",refresh:"Оновити / повторити вхід",preview:"Демонстрація профілю"},
 en:{disabled:"Registration is not connected to a server yet.",idle:"Enter game",loading:"Loading…",new:"Create your character",ready:"Character loaded",error:"Could not load character",authentication_required:"Close and reopen the game in Telegram. Browser sign-in is not connected yet.",logout_unconfirmed:"Signed out locally, but server revocation was not confirmed.",logout:"Sign out",rate_limited:"Too many requests. Try later.",invalid_nickname:"Name must contain 2–32 characters.",invalid_request:"Check your input.",invalid_response:"Invalid server response.",service_unavailable:"Server temporarily unavailable.",nickname:"Character name",create:"Create character",refresh:"Refresh / retry sign-in",preview:"Profile demonstration"}
};
const el=id=>document.getElementById(id);
let activeTab="home";
let entry=null,state={phase:"disabled",character:null,error:null};
let questController=null,questsOpen=false,wallet=null,walletEpoch=0;
let inventoryController=null,inventoryOpen=false;
let shopPanel=null,shopOpen=false;
let huntPanel=null,huntOpen=false;
function closeHunt(){huntPanel?.dispose();huntPanel=null;huntOpen=false;}
function drawHunt(){
 const ready=activeTab==="battles"&&registrationConfig?.enableHunt===true&&state.phase==="ready"&&!!entry;
 const toggle=el("hunt-toggle");
 toggle.hidden=!ready;toggle.textContent=({ru:"Битвы",uk:"Битви",en:"Battles"})[el("lang").value]??"Battles";
 toggle.setAttribute("aria-expanded",String(ready&&huntOpen));
 el("hunt-panel").hidden=!ready||!huntOpen;
 if(ready&&huntOpen)huntPanel?.redraw();
 el("refresh").disabled=!!huntPanel?.hasPending();
}
el("hunt-toggle").addEventListener("click",()=>{
 if(registrationConfig?.enableHunt!==true||state.phase!=="ready"||!entry)return;
 huntOpen=!huntOpen;
 if(huntOpen&&!huntPanel){try{huntPanel=mountHuntPanel({pendingStorage:createPendingHuntStorage(globalThis.localStorage,state.character.gameId),root:el("hunt-panel"),client:entry.hunt,language:()=>el("lang").value,getCharacter:()=>state.phase==="ready"?state.character:null,onPending:pending=>{el("refresh").disabled=pending;},onResolved:()=>{drawHunt();void refreshWallet();void inventoryController?.load();if(questsOpen)void questController?.load();}});}catch{huntOpen=false;el("status").textContent=({ru:"Хранилище боя недоступно. Охота отключена.",uk:"Сховище бою недоступне. Полювання вимкнено.",en:"Battle storage unavailable. Hunting disabled."})[el("lang").value];}}
 drawHunt();
});
function closeShop(){shopPanel?.dispose();shopPanel=null;shopOpen=false;el("shop-status").textContent="";}
function drawShop(){
 const lang=el("lang").value,ready=activeTab==="character"&&state.phase==="ready"&&!!entry;
 const toggle=el("shop-toggle");toggle.hidden=!ready;toggle.textContent=({ru:"Магазин",uk:"Магазин",en:"Shop"})[lang];
 toggle.setAttribute("aria-expanded",String(ready&&shopOpen));el("shop-panel").hidden=!ready||!shopOpen;
}
el("shop-toggle").addEventListener("click",()=>{
 if(state.phase!=="ready"||!entry)return;
 if(shopOpen){el("shop-panel").hidden=true;shopOpen=false;drawShop();return;}
 shopOpen=true;drawShop();
 if(!shopPanel)shopPanel=mountShopPanel({root:el("shop-panel"),entry,language:()=>el("lang").value,onError:error=>{el("shop-status").textContent=error?(messages[el("lang").value][error]??messages[el("lang").value].service_unavailable):"";},onSnapshot:()=>{void refreshWallet();void inventoryController?.load();}});
 void shopPanel.load();
});
function drawProfile(){
 if(state.phase==="ready")renderCharacter(document,state.character,el("lang").value,{demo:false,inventory:inventoryController?.getState().inventory??null});
}
function drawInventory(){
 const language=el("lang").value;
 const ready=activeTab==="character"&&state.phase==="ready"&&!!inventoryController;
 const toggle=el("inventory-toggle"),panel=el("inventory-panel");
 toggle.hidden=!ready;toggle.textContent=({ru:"Инвентарь",uk:"Інвентар",en:"Inventory"})[language]??"Inventory";
 toggle.setAttribute("aria-expanded",String(ready&&inventoryOpen));
 panel.hidden=!ready||!inventoryOpen;
 if(panel.hidden){panel.replaceChildren();return;}
 const current=inventoryController.getState();
 renderInventory(panel,{...current,language,onChange:(id,action)=>inventoryController.change(id,action)});
 if(current.error||current.busy&&!current.inventory){
 const message=document.createElement("p");message.setAttribute("role","status");
 message.textContent=current.error?({ru:"Не удалось загрузить инвентарь",uk:"Не вдалося завантажити інвентар",en:"Could not load inventory"})[language]:messages[language].loading;
 panel.append(message);
 if(current.error){const retry=document.createElement("button");retry.type="button";retry.textContent=messages[language].refresh;retry.addEventListener("click",()=>inventoryController.load());panel.append(retry);}
 }
}
el("inventory-toggle").addEventListener("click",()=>{
 if(state.phase!=="ready"||!inventoryController)return;
 inventoryOpen=!inventoryOpen;drawInventory();if(inventoryOpen)inventoryController.load();
});
function drawWallet(){
 const ready=state.phase==="ready";
 el("resources").hidden=!ready;
 if(ready)renderWallet(el("resources"),{lang:el("lang").value,wallet,character:state.character});
 else el("resources").replaceChildren();
}
async function refreshWallet(){
 const g=++walletEpoch;wallet=null;drawWallet();
 if(state.phase!=="ready"||!entry)return;
 try{const next=await entry.wallet.read();if(g===walletEpoch&&state.phase==="ready"){wallet=next;drawWallet();}}catch{}
}
function drawQuests(){
 const lang=el("lang").value;
 const ready=activeTab==="home"&&state.phase==="ready"&&!!questController;
 el("quests-toggle").hidden=!ready;
 el("quests-toggle").textContent=({ru:"Задания",uk:"Завдання",en:"Quests"})[lang]??"Quests";
 el("quests-toggle").setAttribute("aria-expanded",String(ready&&questsOpen));
 el("quests-panel").hidden=!ready||!questsOpen;
 if(ready&&questsOpen)renderQuests(el("quests-panel"),{...questController.getState(),lang,onClaim:async id=>{await questController.claim(id);await refreshWallet();}});
 else el("quests-panel").replaceChildren();
}
el("quests-toggle").addEventListener("click",()=>{
 if(state.phase!=="ready"||!questController)return;
 questsOpen=!questsOpen;drawQuests();if(questsOpen)questController.load();
});
function drawNavigation(){
 const nav=el("game-nav"),ready=state.phase==="ready";nav.hidden=!ready;if(!ready){nav.replaceChildren();activeTab="home";return;}
 const lang=el("lang").value;nav.setAttribute("aria-label",({ru:"Игровая навигация",uk:"Ігрова навігація",en:"Game navigation"})[lang]);
 renderNavigation(nav,{language:lang,active:activeTab,onSelect:id=>{activeTab=id;drawNavigation();nav.querySelector("[aria-current=page]")?.focus();}});
 el("profile").hidden=activeTab==="battles";
 for(const [key,tab] of [["hunt","battles"],["inventory","character"],["shop","character"],["quests","home"]]){const toggle=el(key+"-toggle"),panel=el(key+"-panel");if(activeTab!==tab){toggle.hidden=true;panel.hidden=true;}else{if(key==="hunt")drawHunt();if(key==="inventory")drawInventory();if(key==="shop")drawShop();if(key==="quests")drawQuests();}}
}
function draw(){
 const lang=el("lang").value,t=messages[lang]??messages.ru,a=labels(lang);
 const form=document.querySelector("input[name=form]:checked")?.value;
 el("form-label").textContent=a.choose;el("black-label").textContent=a.black;el("silver-label").textContent=a.silver;
 if(state.phase==="new")renderAppearance(document,el("form-preview"),form,1,lang);else el("form-preview").replaceChildren();
 document.documentElement.lang=lang;
 drawQuests();drawWallet();drawInventory();drawShop();drawHunt();
 el("status").textContent=state.error?(state.error==="invalid_form"?a.choose:t[state.error]):t[state.phase];
 el("signup").hidden=state.phase!=="new";
 el("profile").hidden=state.phase!=="ready";
 el("refresh").hidden=!entry||state.phase==="loading"||state.phase==="new";
 el("logout").hidden=!entry||!entry.hasSession()&&state.phase!=="loading";
 el("logout").textContent=t.logout;
 el("signup-title").textContent=t.new;el("nickname-label").textContent=t.nickname;el("create").textContent=t.create;el("refresh").textContent=state.phase==="idle"?t.idle:t.refresh;el("preview-link").textContent=t.preview;
 drawNavigation();
 if(state.phase==="ready"){drawProfile();el("nickname").value="";}
 else{el("appearance").replaceChildren();el("name").textContent="";el("level").textContent="";el("bars").replaceChildren();el("stats").replaceChildren();el("gameid").textContent="";}
}
el("lang").addEventListener("change",()=>{draw();if(shopOpen&&shopPanel)shopPanel.redraw();});
el("signup-form").addEventListener("change",e=>{if(e.target.name==="form")draw();});
el("signup-form").addEventListener("submit",e=>{e.preventDefault();entry?.register(el("nickname").value,document.querySelector("input[name=form]:checked")?.value);});
el("refresh").addEventListener("click",()=>{if(!huntPanel?.hasPending())entry?.enter();});
el("logout").addEventListener("click",()=>entry?.logout());
if(registrationConfig){
 try{
  const tg=globalThis.Telegram?.WebApp;
  if(tg?.initData){try{tg.ready();tg.expand();if(tg.isVersionAtLeast?.("8.0")&&!tg.isFullscreen)tg.requestFullscreen?.();}catch{}}
  entry=createGameEntry({apiOrigin:registrationConfig.apiOrigin,getTelegramProof:()=>tg?.initData,onState:s=>{state=s;if(s.phase!=="ready"){closeHunt();closeShop();walletEpoch++;wallet=null;questsOpen=false;questController?.reset();inventoryOpen=false;inventoryController?.reset();}draw();if(s.phase==="ready"){void refreshWallet();void inventoryController?.load();}}});
  questController=createQuestController({client:entry.quests,onState:drawQuests});
  inventoryController=createInventoryController({client:entry.inventory,onState:()=>{drawInventory();drawProfile();}});
  state=entry.getState();
 }
 catch{state={phase:"error",character:null,error:"service_unavailable"};}
}
draw();
