import {startIsolatedAlpha} from "./alpha-entry.mjs";
import {showView} from "./home-scene.mjs";
// Static assets never carry the bot token, allowlist or a fallback endpoint.
// The actual isolated server must deliberately provide a no-store config.
const initialStages=new Map([["/v1/session/login","LOGIN"],["/v1/character/read","CHARACTER"],["/v1/snapshot/read-v2","SNAPSHOT"]]);
const stateErrors=new Map([["authentication_required","AUTH"],["rate_limited","RATE"],["invalid_response","INVALID"],["invalid_request","REQUEST"],["service_unavailable","SERVICE"]]);
function entryErrorMessage(doc){
 const lang=doc.getElementById("lang")?.value;
 return ({ru:"Вход не завершён. Открой игру заново из тестового бота. Код: ",uk:"Вхід не завершено. Відкрий гру знову з тестового бота. Код: ",en:"Sign-in incomplete. Reopen the game from the test bot. Code: "})[lang]??"Вход не завершён. Открой игру заново из тестового бота. Код: ";
}
function showFailure(doc,status,code,hint,telegram){
 const messages={
  INVITE:{ru:"В игру пускают по приглашению. Попроси у друга ссылку: в игре есть кнопка «Пригласить волка». Твой номер Telegram:",uk:"До гри пускають за запрошенням. Попроси в друга посилання: у грі є кнопка «Запросити вовка». Твій номер Telegram:",en:"You need an invitation to play. Ask a friend for a link: the game has an \"Invite a wolf\" button. Your Telegram number:"},
  FULL:{ru:"Мест в тесте пока нет. Попробуй зайти по этой ссылке позже.",uk:"Місць у тесті поки немає. Спробуй зайти за цим посиланням пізніше.",en:"The test is full right now. Try this link again later."},
  REPLAY:{ru:"Открой игру через Telegram ещё раз. Если игра не откроется, закрой её и нажми Play в боте.",uk:"Цей вхід уже використано. Закрий гру й відкрий її з бота.",en:"This sign-in was already used. Close the game and reopen it from the bot."},
  ACTIVE:{ru:"Игра уже открыта на нескольких устройствах.",uk:"Гра вже відкрита на кількох пристроях.",en:"The game is already open on several devices."},
  WINDOW:{ru:"Слишком много входов за 10 минут.",uk:"Забагато входів за 10 хвилин.",en:"Too many sign-ins in 10 minutes."}
 };
 const selector=doc.getElementById("lang");
 function render(){
  const unavailable={ru:"Закрытая альфа недоступна. Открой игру через тестового бота Telegram.",uk:"Закрита альфа недоступна. Відкрий гру через тестового бота Telegram.",en:"Closed alpha unavailable. Open the game from the Telegram test bot."};
  if(hint){
   const lang=["ru","uk","en"].includes(selector?.value)?selector.value:"ru";
   const wait={ru:"Открой игру из бота через",uk:"Відкрий гру з бота через",en:"Reopen from the bot in"};
   const unit={ru:"мин.",uk:"хв.",en:"min."};
   status.textContent=messages[hint.reason][lang]+(hint.minutes?" "+wait[lang]+" "+hint.minutes+" "+unit[lang]:"")+" "+code+"-"+hint.reason;
   const id=telegram?.initDataUnsafe?.user?.id;
   if(hint.reason==="INVITE"&&Number.isSafeInteger(id)&&id>0&&doc.createElement&&status.append){
    status.textContent=messages.INVITE[lang]+" "+id;
    const copy=doc.createElement("button");
    copy.type="button";
    copy.textContent={ru:"Скопировать номер",uk:"Скопіювати номер",en:"Copy number"}[lang];
    copy.onclick=()=>doc.defaultView?.navigator?.clipboard?.writeText(String(id)).then(()=>{copy.textContent="✓ "+id;},()=>{});
    status.append(copy);
    return;
   }
   if(hint.reason==="REPLAY"&&doc.createElement&&status.append){
    const launch=gameLink;
    const reopen=doc.createElement("button");
    reopen.type="button";
    reopen.textContent={ru:"Открыть игру заново",uk:"Відкрити гру знову",en:"Reopen game"}[lang];
    reopen.onclick=()=>{
     if(typeof telegram?.openTelegramLink==="function"){
      try{telegram.openTelegramLink(launch);return;}catch{/* Use the HTTPS link on older clients. */}
     }
     doc.location.assign(launch);
    };
    status.append(reopen);
    if(typeof telegram?.close==="function"){
     const close=doc.createElement("button");
     close.type="button";
     close.textContent={ru:"Закрыть игру",uk:"Закрити гру",en:"Close game"}[lang];
     close.onclick=()=>telegram.close();
     status.append(close);
    }
   }
   return;
  }
  status.textContent=code?entryErrorMessage(doc)+code:(unavailable[selector?.value]??unavailable.ru);
 }
 render();
 selector?.addEventListener?.("change",render);
}
// Use Telegram's native window controls. An unavailable bridge must not block login.
export function configureGameWindow(doc,app){
 if(!app)return;
 const call=(name,...args)=>{try{app[name]?.(...args);}catch{}};
 const dark="#0e0e0e";
 const colors=()=>{
  call("setBackgroundColor",dark);
  if(app.isVersionAtLeast?.("6.9"))call("setHeaderColor",dark);
  if(app.isVersionAtLeast?.("7.10"))call("setBottomBarColor",dark);
 };
 colors();
 call("onEvent","themeChanged",colors);
 call("ready");
 if(!app.isFullscreen)call("expand");
 if(!app.isVersionAtLeast?.("8.0")||typeof app.requestFullscreen!=="function")return;
 const control=doc.getElementById("game-fullscreen");
 const language=doc.getElementById("lang");
 const sync=()=>{
  doc.documentElement?.classList.toggle("game-fullscreen",!!app.isFullscreen);
  if(control){
   control.hidden=!!app.isFullscreen;
   control.textContent=({ru:"На весь экран",uk:"На весь екран",en:"Full screen"})[language?.value]??"Full screen";
  }
 };
 const request=()=>call("requestFullscreen");
 if(control)control.onclick=request;
 language?.addEventListener?.("change",sync);
 call("onEvent","fullscreenChanged",sync);
 call("onEvent","fullscreenFailed",()=>{sync();if(!app.isFullscreen)call("expand");});
 sync();
 if(!app.isFullscreen)request();
}
// Telegram itself asks which chat to send to; the game learns nothing about it.
const gameLink="https://t.me/LoneWolfClanEmpireTestBot?startapp";
const invites={
 ru:["🐺 Пригласить волка","Вступай в мою стаю в LONE WOLF: CLAN EMPIRE! 🐺 Открой ссылку и создай своего волка."],
 uk:["🐺 Запросити вовка","Вступай до моєї зграї в LONE WOLF: CLAN EMPIRE! 🐺 Відкрий посилання та створи свого вовка."],
 en:["🐺 Invite a wolf","Join my pack in LONE WOLF: CLAN EMPIRE! 🐺 Open the link and create your wolf."]
};
export function setupInvite(doc,telegram){
 const button=doc.getElementById("invite"),selector=doc.getElementById("lang");
 if(!button)return;
 const words=()=>invites[selector?.value]??invites.ru;
 const draw=()=>{button.textContent=words()[0];};
 button.onclick=()=>{
  // The personal link tells the game who invited; the common one only opens it.
  const code=button.dataset?.personal||button.dataset?.code;
  const url="https://t.me/share/url?url="+encodeURIComponent(gameLink+(code?"="+code:""))+"&text="+encodeURIComponent(words()[1]);
  if(typeof telegram?.openTelegramLink==="function"){
   try{telegram.openTelegramLink(url);return;}catch{/* Older clients open the link themselves. */}
  }
  doc.defaultView?.open?.(url,"_blank","noopener");
 };
 selector?.addEventListener?.("change",draw);
 draw();button.hidden=false;
}
export async function bootClosedAlpha({doc,telegram,fetchImpl=fetch,start=startIsolatedAlpha}){
 const status=doc.getElementById("alpha-status"),loc=doc.location;
 try{
  if(loc?.protocol!=="https:"||loc.pathname!=="/clan-empire-test/"||loc.hostname==="supabase.co"||loc.hostname?.endsWith(".supabase.co"))throw Error("alpha_disabled");
  const proof=telegram?.initData;
  if(typeof proof!=="string"||!proof||proof.length>16384||!/^[a-f0-9]{64}$/.test(new URLSearchParams(proof).get("hash")??""))throw Error("telegram_required");
  if(typeof fetchImpl!=="function")throw Error("alpha_disabled");
  configureGameWindow(doc,telegram);
  const response=await fetchImpl(loc.origin+"/clan-empire-test/config.json",{cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(10000)});
  if(!response.ok||!response.headers.get("content-type")?.startsWith("application/json")||response.url!==loc.origin+"/clan-empire-test/config.json")throw Error("alpha_disabled");
  const config=await response.json();
  if(!config||typeof config!=="object"||Object.keys(config).length!==2||config.enabled!==true||config.apiOrigin!==loc.origin)throw Error("alpha_disabled");
  // Forward API calls only to this origin, never to an arbitrary host.
  let diagnosing=true,lastCode="ENTRY",hint;
  const sameOriginFetch=(url,options)=>{
   if(typeof url!=="string"||new URL(url).origin!==loc.origin||!new URL(url).pathname.startsWith("/v1/"))throw Error("alpha_disabled");
   const stage=diagnosing?initialStages.get(new URL(url).pathname):null;
   const call=async()=>{
    try{
     const response=await fetchImpl(url,{...options,keepalive:new URL(url).pathname==="/v1/session/logout",credentials:"omit",redirect:"error",cache:"no-store"});
     if(stage&&diagnosing)lastCode=stage+"-"+(Number.isInteger(response.status)&&response.status>=100&&response.status<=599?response.status:"UNKNOWN");
     if(stage==="LOGIN"&&[401,409].includes(response.status)){
      try{
       const {reason,minutes}=await response.clone().json();
       if(response.status===401){if(["INVITE","FULL"].includes(reason))hint={reason};return response;}
       if(reason==="REPLAY")hint={reason};
       if(["ACTIVE","WINDOW"].includes(reason)&&Number.isInteger(minutes)&&minutes>0&&minutes<=480)hint={reason,minutes};
      }catch{/* Old gateway or invalid JSON: retain the bounded HTTP code. */}
     }
     return response;
    }catch(error){if(stage&&diagnosing)lastCode=stage+"-NETWORK";throw error;}
   };
   return call();
  };

  // Keep native scrolling inside the game. Telegram still handles header swipes.
  try{
   if(telegram.isVersionAtLeast?.("7.7"))telegram.disableVerticalSwipes?.();
  }catch{/* A missing native swipe bridge must not block login. */}
  try{if(telegram.isVersionAtLeast?.("8.0")&&telegram.isOrientationLocked)telegram.unlockOrientation?.();}catch{/* Older clients can still resize the viewport. */}
  let handle;
  try{handle=await start({doc,enabled:true,apiOrigin:loc.origin,getTelegramProof:()=>proof,fetchImpl:sameOriginFetch});}
  finally{diagnosing=false;}
  const entryState=handle.getState();
  if(entryState.phase==="error"){
   const suffix=stateErrors.get(entryState.error)??"UNKNOWN";
   showFailure(doc,status,lastCode+"-"+suffix,hint,telegram);
  }else setupInvite(doc,telegram);
  return handle;
 }catch{
  showFailure(doc,status);
  return null;
 }
}
// Remember the choice before entry reads it for the first render.
export function restoreLanguage(select,storage=()=>localStorage){
 const key="clan-empire.language";
 try{const saved=storage().getItem(key);if(["ru","uk","en"].includes(saved))select.value=saved;}catch{}
 select.addEventListener("change",()=>{try{storage().setItem(key,select.value);}catch{}});
}
// Back returns from a window to the home scene. Before that screen exists it folds open sections. With none open, Telegram closes as usual.
export function setupBackButton(doc,app){
 const back=app?.BackButton;
 if(!back||!app.isVersionAtLeast?.("6.1"))return;
 const open=()=>[...doc.querySelectorAll("details.section-disclosure[open]")];
 const view=()=>doc.body?.dataset?.view;
 const sync=()=>{try{if(view()?view()!=="home":open().length)back.show();else back.hide();}catch{}};
 doc.addEventListener("toggle",sync,true);
 doc.addEventListener("clan-view",sync);
 try{back.onClick(()=>{if(view()){showView(doc,"home");return;}for(const section of open())section.open=false;sync();});}catch{}
}
if(typeof document!=="undefined"&&document.getElementById("lang"))restoreLanguage(document.getElementById("lang"));
if(typeof document!=="undefined")setupBackButton(document,globalThis.Telegram?.WebApp);
if(typeof document!=="undefined")void bootClosedAlpha({doc:document,telegram:globalThis.Telegram?.WebApp});

function setupMusic(toggle){
 const lang=document.getElementById("lang");
 const label=document.getElementById("music-label"),speech=document.querySelector("label[for=lang]");
 const translate=()=>{speech.textContent=({ru:"Язык",uk:"Мова",en:"Language"})[lang.value]||"Language";label.textContent=({ru:"Музыка",uk:"Музика",en:"Music"})[lang.value]||"Music";};
 translate();
 lang.addEventListener("change",translate);
 const track=new Audio();
 track.preload="none";
 track.loop=true;
 track.volume=0.32;
 track.src=new URL("./night-district.mp3",import.meta.url).href;
 const key="clan-empire.music";
 let enabled=false;
 try{enabled=localStorage.getItem(key)==="on";}catch{}
 toggle.checked=enabled;
 function sync(){
  if(!enabled||document.hidden){track.pause();return;}
  track.play().catch(error=>{
   if(error.name!=="AbortError")toggle.checked=false;
  });
 }
 toggle.addEventListener("change",()=>{
  enabled=toggle.checked;
  try{localStorage.setItem(key,enabled?"on":"off");}catch{}
  sync();
 });
 document.addEventListener("visibilitychange",sync);
 if(enabled)document.addEventListener("click",event=>{
  if(!toggle.parentElement.contains(event.target)&&enabled){
   toggle.checked=true;
   sync();
  }
 },{once:true});
}
if(typeof document!=="undefined"&&document.getElementById("music"))setupMusic(document.getElementById("music"));

function setupFeedback(toggle){
 const lang=document.getElementById("lang");
 const label=document.getElementById("effects-label");
 const translate=()=>{label.textContent=({ru:"Звуки",uk:"Звуки",en:"Sounds"})[lang.value]||"Sounds";};
 translate();
 lang.addEventListener("change",translate);
 const key="clan-empire.effects";
 try{toggle.checked=localStorage.getItem(key)!=="off";}catch{}
 toggle.addEventListener("change",()=>{
  try{localStorage.setItem(key,toggle.checked?"on":"off");}catch{}
 });

 let context;
 function playClick(){
  context??=new AudioContext();
  if(context.state!=="running")context.resume().catch(()=>{});
  const t=context.currentTime;
  const tone=context.createOscillator(),gain=context.createGain();
  tone.type="triangle";
  tone.frequency.setValueAtTime(1150,t);
  tone.frequency.exponentialRampToValueAtTime(260,t+0.035);
  gain.gain.setValueAtTime(0,t);
  gain.gain.linearRampToValueAtTime(0.09,t+0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001,t+0.055);
  tone.connect(gain).connect(context.destination);
  tone.start(t);
  tone.stop(t+0.06);
 }

 // Capture before the action can replace the panel or disable the button.
 document.addEventListener("click",event=>{
  const control=event.target.closest?.('button,summary,[role="button"],input[type="submit"],input[type="button"],input[type="checkbox"],select');
  if(!control||control.matches(':disabled,[aria-disabled="true"]'))return;
  // Objects of the camp light up in their own shape: no frame around their tap area.
  if(!control.matches(".camp-spot,.fold-key"))control.animate?.([{boxShadow:"0 0 12px #d6b66e99, inset 0 0 0 2px #efcc86"},{}],180);
  if(toggle.checked&&globalThis.AudioContext){
   try{playClick();}catch{} // Audio may be unavailable in the embedded browser.
  }
 },true);
}
if(typeof document!=="undefined"&&document.getElementById("effects"))setupFeedback(document.getElementById("effects"));
