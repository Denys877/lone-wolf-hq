import {mountCoins,mountReading} from "./reading.mjs";
import {startIsolatedAlpha} from "./alpha-entry.mjs";
import {showView} from "./home-scene.mjs";
import {splash as screen} from "./splash.mjs";
// Static assets never carry the bot token, allowlist or a fallback endpoint.
// The actual isolated server must deliberately provide a no-store config.
const initialStages=new Map([["/v1/session/login","LOGIN"],["/v1/character/read","CHARACTER"],["/v1/snapshot/read-v2","SNAPSHOT"]]);
const stateErrors=new Map([["authentication_required","AUTH"],["rate_limited","RATE"],["invalid_response","INVALID"],["invalid_request","REQUEST"],["service_unavailable","SERVICE"]]);
// What failed, told by the last answer of the server. A refused sign-in keeps its old words.
const causes={
 auth:{ru:"Вход не завершён. Открой игру заново из тестового бота.",uk:"Вхід не завершено. Відкрий гру знову з тестового бота.",en:"Sign-in incomplete. Reopen the game from the test bot.",ar:"لم يكتمل الدخول. افتح اللعبة مجددًا من بوت الاختبار.",zh:"登录没有完成。请从测试机器人重新打开游戏。",fr:"Connexion inachevée. Rouvre le jeu depuis le bot de test."},
 offline:{ru:"Нет интернета. Проверь связь.",uk:"Немає інтернету. Перевір зв’язок.",en:"No internet. Check your connection.",ar:"لا يوجد إنترنت. تحقق من الاتصال.",zh:"没有网络。请检查连接。",fr:"Pas d’internet. Vérifie ta connexion."},
 timeout:{ru:"Сервер отвечает слишком долго.",uk:"Сервер відповідає надто довго.",en:"The server takes too long to answer.",ar:"تأخر رد الخادم كثيرًا.",zh:"服务器响应太慢。",fr:"Le serveur met trop de temps à répondre."},
 server:{ru:"Сервер недоступен. Попробуй чуть позже.",uk:"Сервер недоступний. Спробуй трохи пізніше.",en:"The server is unavailable. Try a little later.",ar:"الخادم غير متاح الآن. حاول بعد قليل.",zh:"服务器暂时不可用，请稍后再试。",fr:"Le serveur est indisponible. Réessaie un peu plus tard."},
 rate:{ru:"Слишком быстро. Подожди минуту.",uk:"Зашвидко. Зачекай хвилину.",en:"Too fast. Wait a minute.",ar:"محاولات كثيرة. انتظر دقيقة.",zh:"太快了，请等一分钟。",fr:"Trop vite. Attends une minute."},
 player:{ru:"Сведения об игроке не пришли.",uk:"Відомості про гравця не надійшли.",en:"The player data did not arrive.",ar:"لم تصل بيانات اللاعب.",zh:"没有收到玩家信息。",fr:"Les informations du joueur ne sont pas arrivées."},
 wolf:{ru:"Волк не загрузился.",uk:"Вовк не завантажився.",en:"The wolf did not load.",ar:"لم يُحمّل الذئب.",zh:"狼没有加载出来。",fr:"Le loup ne s’est pas chargé."}
};
const codeWord={ru:"Код",uk:"Код",en:"Code",ar:"الرمز",zh:"代码",fr:"Code"};
export function failureCause(code,{online=true,late=false}={}){
 if(online===false)return "offline";
 if(/-(401|409)-|-AUTH$/.test(code))return "auth";
 if(/-429-|-RATE$/.test(code))return "rate";
 if(/-NETWORK-/.test(code))return late?"timeout":"server";
 return code.startsWith("CHARACTER")?"player":code.startsWith("SNAPSHOT")?"wolf":code.startsWith("LOGIN-5")||code.startsWith("CONFIG")?"server":"auth";
}
let forget=()=>{};
function showFailure(doc,status,code,hint,telegram,cause="auth"){
 forget();
 const messages={
  INVITE:{ru:"В игру пускают по приглашению. Попроси у друга ссылку: в игре есть кнопка «Пригласить волка». Твой номер Telegram:",uk:"До гри пускають за запрошенням. Попроси в друга посилання: у грі є кнопка «Запросити вовка». Твій номер Telegram:",en:"You need an invitation to play. Ask a friend for a link: the game has an \"Invite a wolf\" button. Your Telegram number:",ar:"الدخول بدعوة. اطلب رابطًا من صديق: في اللعبة زر «ادعُ ذئبًا». رقمك في Telegram:",zh:"需要邀请才能玩。请向朋友要链接：游戏里有“邀请一只狼”按钮。你的Telegram编号：",fr:"Il faut une invitation pour jouer. Demande un lien à un ami : le jeu a un bouton « Inviter un loup ». Ton numéro Telegram :"},
  FULL:{ru:"Мест в тесте пока нет. Попробуй зайти по этой ссылке позже.",uk:"Місць у тесті поки немає. Спробуй зайти за цим посиланням пізніше.",en:"The test is full right now. Try this link again later.",ar:"امتلأت أماكن الاختبار الآن. جرّب هذا الرابط لاحقًا.",zh:"测试名额暂时满了。请稍后再试这个链接。",fr:"Le test est complet pour l’instant. Réessaie ce lien plus tard."},
  REPLAY:{ru:"Открой игру через Telegram ещё раз. Если игра не откроется, закрой её и нажми Play в боте.",uk:"Цей вхід уже використано. Закрий гру й відкрий її з бота.",en:"This sign-in was already used. Close the game and reopen it from the bot.",ar:"استُعمل هذا الدخول. أغلق اللعبة وافتحها من البوت مجددًا.",zh:"这次登录已经用过。请关闭游戏，再从机器人打开。",fr:"Cette connexion a déjà servi. Ferme le jeu et rouvre-le depuis le bot."},
  ACTIVE:{ru:"Игра уже открыта на нескольких устройствах.",uk:"Гра вже відкрита на кількох пристроях.",en:"The game is already open on several devices.",ar:"اللعبة مفتوحة على عدة أجهزة.",zh:"游戏已在多台设备上打开。",fr:"Le jeu est déjà ouvert sur plusieurs appareils."},
  WINDOW:{ru:"Слишком много входов за 10 минут.",uk:"Забагато входів за 10 хвилин.",en:"Too many sign-ins in 10 minutes.",ar:"محاولات دخول كثيرة خلال 10 دقائق.",zh:"10分钟内登录次数太多。",fr:"Trop de connexions en 10 minutes."}
 };
 const selector=doc.getElementById("lang");
 function render(){
  const unavailable={ru:"Закрытая альфа недоступна. Открой игру через тестового бота Telegram.",uk:"Закрита альфа недоступна. Відкрий гру через тестового бота Telegram.",en:"Closed alpha unavailable. Open the game from the Telegram test bot.",ar:"الاختبار المغلق غير متاح. افتح اللعبة من بوت الاختبار في Telegram.",zh:"封闭测试暂不可用。请从Telegram测试机器人打开游戏。",fr:"L’alpha fermée est indisponible. Ouvre le jeu depuis le bot de test Telegram."};
  if(hint){
   const lang=["ru","uk","en","fr","zh","ar"].includes(selector?.value)?selector.value:"ru";
   const wait={ru:"Открой игру из бота через",uk:"Відкрий гру з бота через",en:"Reopen from the bot in",ar:"افتح مجددًا من البوت بعد",zh:"请从机器人重新打开，还需等待",fr:"Rouvre depuis le bot dans"};
   const unit={ru:"мин.",uk:"хв.",en:"min.",ar:"د",zh:"分钟",fr:"min."};
   status.textContent=messages[hint.reason][lang]+(hint.minutes?" "+wait[lang]+" "+hint.minutes+" "+unit[lang]:"")+" "+code+"-"+hint.reason;
   const id=telegram?.initDataUnsafe?.user?.id;
   if(hint.reason==="INVITE"&&Number.isSafeInteger(id)&&id>0&&doc.createElement&&status.append){
    status.textContent=messages.INVITE[lang]+" "+id;
    const copy=doc.createElement("button");
    copy.type="button";
    copy.textContent={ru:"Скопировать номер",uk:"Скопіювати номер",en:"Copy number",ar:"نسخ الرقم",zh:"复制编号",fr:"Copier le numéro"}[lang];
    copy.onclick=()=>doc.defaultView?.navigator?.clipboard?.writeText(String(id)).then(()=>{copy.textContent="✓ "+id;},()=>{});
    status.append(copy);
    return;
   }
   if(hint.reason==="REPLAY"&&doc.createElement&&status.append){
    const launch=gameLink;
    const reopen=doc.createElement("button");
    reopen.type="button";
    reopen.textContent={ru:"Открыть игру заново",uk:"Відкрити гру знову",en:"Reopen game",ar:"إعادة فتح اللعبة",zh:"重新打开游戏",fr:"Rouvrir le jeu"}[lang];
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
     close.textContent={ru:"Закрыть игру",uk:"Закрити гру",en:"Close game",ar:"إغلاق اللعبة",zh:"关闭游戏",fr:"Fermer le jeu"}[lang];
     close.onclick=()=>telegram.close();
     status.append(close);
    }
   }
   return;
  }
  const lang=["ru","uk","en","fr","zh","ar"].includes(selector?.value)?selector.value:"ru";
  status.textContent=code?causes[cause][lang]+" "+codeWord[lang]+": "+code:unavailable[lang];
 }
 render();
 selector?.addEventListener?.("change",render);
 forget=()=>{selector?.removeEventListener?.("change",render);forget=()=>{};};
}
const refusedTitle={ru:"Вход не завершён",uk:"Вхід не завершено",en:"Sign-in incomplete",ar:"لم يكتمل الدخول",zh:"登录没有完成",fr:"Connexion inachevée"};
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
   control.textContent=({ru:"На весь экран",uk:"На весь екран",en:"Full screen",ar:"ملء الشاشة",zh:"全屏",fr:"Plein écran"})[language?.value]??"Full screen";
  }
 };
 const request=()=>call("requestFullscreen");
 if(control)control.onclick=request;
 language?.addEventListener?.("change",sync);
 call("onEvent","fullscreenChanged",sync);
 call("onEvent","fullscreenFailed",()=>{sync();if(!app.isFullscreen)call("expand");});
 sync();
 // On a computer the whole screen is taken only when the player asks for it.
 if(!app.isFullscreen&&!/^(tdesktop|macos|web)/.test(app.platform??""))request();
}
// Telegram itself asks which chat to send to; the game learns nothing about it.
const gameLink="https://t.me/LoneWolfClanEmpireTestBot?startapp";
const invites={
 ru:["🐺 Пригласить волка","Вступай в мою стаю в LONE WOLF: CLAN EMPIRE! 🐺 Открой ссылку и создай своего волка."],
 uk:["🐺 Запросити вовка","Вступай до моєї зграї в LONE WOLF: CLAN EMPIRE! 🐺 Відкрий посилання та створи свого вовка."],
 en:["🐺 Invite a wolf","Join my pack in LONE WOLF: CLAN EMPIRE! 🐺 Open the link and create your wolf."],
 ar:["🐺 ادعُ ذئبًا","انضم إلى قطيعي في LONE WOLF: CLAN EMPIRE! 🐺 افتح الرابط واصنع ذئبك."],
 zh:["🐺 邀请一只狼","来加入我在LONE WOLF: CLAN EMPIRE的狼群吧！🐺 打开链接，创建你的狼。"],
 fr:["🐺 Inviter un loup","Rejoins ma meute dans LONE WOLF: CLAN EMPIRE ! 🐺 Ouvre le lien et crée ton loup."]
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
export async function bootClosedAlpha({doc,telegram,fetchImpl=fetch,start=startIsolatedAlpha,splash=null,again=false}){
 const status=doc.getElementById("alpha-status"),loc=doc.location,online=()=>doc.defaultView?.navigator?.onLine;
 const restart=()=>{forget();void bootClosedAlpha({doc,telegram,fetchImpl,start,splash,again:true});};
 let asked=false;
 try{
  if(loc?.protocol!=="https:"||loc.pathname!=="/clan-empire-test/"||loc.hostname==="supabase.co"||loc.hostname?.endsWith(".supabase.co"))throw Error("alpha_disabled");
  const proof=telegram?.initData;
  if(typeof proof!=="string"||!proof||proof.length>16384||!/^[a-f0-9]{64}$/.test(new URLSearchParams(proof).get("hash")??""))throw Error("telegram_required");
  if(typeof fetchImpl!=="function")throw Error("alpha_disabled");
  if(!again)configureGameWindow(doc,telegram);
  splash?.step("telegram");asked=true;
  const response=await fetchImpl(loc.origin+"/clan-empire-test/config.json",{cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(10000)});
  asked=false;
  if(!response.ok||!response.headers.get("content-type")?.startsWith("application/json")||response.url!==loc.origin+"/clan-empire-test/config.json")throw Error("alpha_disabled");
  const config=await response.json();
  if(!config||typeof config!=="object"||Object.keys(config).length!==2||config.enabled!==true||config.apiOrigin!==loc.origin)throw Error("alpha_disabled");
  splash?.step("config");
  // Forward API calls only to this origin, never to an arbitrary host.
  let diagnosing=true,lastCode="ENTRY",hint,late=false;
  const sameOriginFetch=(url,options)=>{
   if(typeof url!=="string"||new URL(url).origin!==loc.origin||!new URL(url).pathname.startsWith("/v1/"))throw Error("alpha_disabled");
   const stage=diagnosing?initialStages.get(new URL(url).pathname):null;
   const call=async()=>{
    try{
     const response=await fetchImpl(url,{...options,keepalive:new URL(url).pathname==="/v1/session/logout",credentials:"omit",redirect:"error",cache:"no-store"});
     if(stage&&diagnosing)lastCode=stage+"-"+(Number.isInteger(response.status)&&response.status>=100&&response.status<=599?response.status:"UNKNOWN");
     if(stage&&diagnosing){if(response.ok)splash?.step(stage.toLowerCase());else if(stage==="SNAPSHOT")splash?.wait();}
     if(stage==="LOGIN"&&[401,409].includes(response.status)){
      try{
       const {reason,minutes}=await response.clone().json();
       if(response.status===401){if(["INVITE","FULL"].includes(reason))hint={reason};return response;}
       if(reason==="REPLAY")hint={reason};
       if(["ACTIVE","WINDOW"].includes(reason)&&Number.isInteger(minutes)&&minutes>0&&minutes<=480)hint={reason,minutes};
      }catch{/* Old gateway or invalid JSON: retain the bounded HTTP code. */}
     }
     return response;
    }catch(error){if(stage&&diagnosing){lastCode=stage+"-NETWORK";late=error?.name==="TimeoutError";if(stage==="SNAPSHOT")splash?.wait();}throw error;}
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
  // The start is over when the wolf is on the screen or can be created.
  async function settle(){
   const state=handle.getState(),empty=state.phase==="ready"&&handle.loaded?.()===false;
   if(state.phase!=="error"&&!empty){
    setupInvite(doc,telegram);
    if(splash){if(state.phase==="ready")await splash.pictures();await splash.leave();}
    return;
   }
   const suffix=stateErrors.get(state.error)??(empty?"EMPTY":"UNKNOWN"),code=lastCode+"-"+suffix,cause=failureCause(code,{online:online(),late});
   showFailure(doc,status,code,hint,telegram,cause);
   // A used proof cannot sign in twice: then only Telegram opens the game again.
   const repeat=async()=>{
    forget();
    if(!handle.canRetry?.()){try{await handle.close?.();}catch{/* The old session ends by itself. */}return restart();}
    diagnosing=true;late=false;hint=undefined;
    try{await handle.retry();}catch{/* The state tells what happened. */}finally{diagnosing=false;}
    await settle();
   };
   splash?.fail(hint?{title:refusedTitle}:{},hint?.reason==="REPLAY"?null:repeat);
  }
  if(splash)void settle();else await settle();
  return handle;
 }catch(error){
  // No answer at all is a broken connection; anything else is a closed door.
  const late=error?.name==="TimeoutError";
  if(asked)showFailure(doc,status,"CONFIG-NETWORK-SERVICE",undefined,telegram,failureCause("CONFIG-NETWORK-SERVICE",{online:online(),late}));
  else showFailure(doc,status);
  splash?.fail({},telegram?.initData?restart:null);
  return null;
 }
}
// Remember the choice before entry reads it for the first render.
export function restoreLanguage(select,storage=()=>localStorage,code=()=>globalThis.Telegram?.WebApp?.initDataUnsafe?.user?.language_code){
 const key="clan-empire.language";
 // A French, Chinese or Arabic Telegram opens in its own language until the player chooses.
 try{const saved=storage().getItem(key);if(["ru","uk","en","fr","zh","ar"].includes(saved))select.value=saved;else{const own=String(code()).slice(0,2);if(["fr","zh","ar"].includes(own))select.value=own;}}catch{}
 const turn=mountReading(select);turn();mountCoins(select.ownerDocument);
 select.addEventListener("change",()=>{turn();try{storage().setItem(key,select.value);}catch{}});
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
// The keys, the interface size and the menus of a wide window are fetched beside the start and never hold it up.
if(typeof document!=="undefined"&&document.getElementById("desk-left"))void import("./desk.mjs").then(m=>m.mountDesk({doc:document,app:globalThis.Telegram?.WebApp})).catch(()=>{});
if(typeof document!=="undefined"&&document.getElementById("lang"))void import("./camp-time.mjs").then(m=>m.mountCampTime({doc:document})).catch(()=>{});
if(typeof document!=="undefined")void bootClosedAlpha({doc:document,telegram:globalThis.Telegram?.WebApp,splash:screen});

function setupMusic(toggle){
 const lang=document.getElementById("lang");
 const label=document.getElementById("music-label"),speech=document.querySelector("label[for=lang]");
 const translate=()=>{speech.textContent=({ru:"Язык",uk:"Мова",en:"Language",ar:"اللغة",zh:"语言",fr:"Langue"})[lang.value]||"Language";label.textContent=({ru:"Музыка",uk:"Музика",en:"Music",ar:"الموسيقى",zh:"音乐",fr:"Musique"})[lang.value]||"Music";};
 translate();
 lang.addEventListener("change",translate);
 const track=new Audio();
 track.preload="none";
 track.loop=true;
 track.volume=0.32;
 track.src=new URL("./campfire.mp3",import.meta.url).href;
 const key="clan-empire.music";
 let enabled=false,fanfare=false;
 try{enabled=localStorage.getItem(key)==="on";}catch{}
 toggle.checked=enabled;
 document.addEventListener("clan-fanfare",e=>{fanfare=e.detail===true;sync();});
 function sync(){
  if(!enabled||fanfare||document.hidden){track.pause();return;}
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
 const translate=()=>{label.textContent=({ru:"Звуки",uk:"Звуки",en:"Sounds",ar:"الأصوات",zh:"音效",fr:"Sons"})[lang.value]||"Sounds";};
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

// The sounds of the fights on the map can be turned off alone.
function setupWarSound(toggle){
 const lang=document.getElementById("lang"),key="clan-empire.battle-sound";
 const translate=()=>{document.getElementById("war-sound-label").textContent=({ru:"Звуки сражения",uk:"Звуки битви",en:"Battle sounds",ar:"أصوات المعركة",zh:"战斗音效",fr:"Sons de bataille"})[lang.value]||"Battle sounds";};
 translate();lang.addEventListener("change",translate);
 try{toggle.checked=localStorage.getItem(key)!=="off";}catch{}
 toggle.addEventListener("change",()=>{try{localStorage.setItem(key,toggle.checked?"on":"off");}catch{}});
}
if(typeof document!=="undefined"&&document.getElementById("war-sound"))setupWarSound(document.getElementById("war-sound"));
