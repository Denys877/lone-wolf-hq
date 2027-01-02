// The loading screen: only what has really happened moves the golden bar. It
// needs no other file, so it works before the game itself has arrived.
// The game files the start needs; splash.test.mjs keeps the number true.
export const FILES=113;
// Shares of the bar. After the files come the answers of the server, then the
// pictures of the camp. The whole bar means that the camp can be played.
export const STEPS=Object.freeze({files:.3,telegram:.34,config:.4,login:.52,character:.62,snapshot:.76,pictures:.97,ready:1});
const PATIENCE=45000,PICTURES=8000;
export const words=Object.freeze({
 ru:{lang:"Язык",music:"Музыка",sounds:"Звуки",load:"Загрузка",wait:"Связь прервалась. Восстанавливаю",title:"Не удалось загрузить игру",again:"Попробовать ещё раз",files:"Файлы игры не загрузились. Проверь интернет.",offline:"Нет интернета. Проверь связь."},
 uk:{lang:"Мова",music:"Музика",sounds:"Звуки",load:"Завантаження",wait:"Зв’язок перервався. Відновлюю",title:"Не вдалося завантажити гру",again:"Спробувати ще раз",files:"Файли гри не завантажилися. Перевір інтернет.",offline:"Немає інтернету. Перевір зв’язок."},
 en:{lang:"Language",music:"Music",sounds:"Sounds",load:"Loading",wait:"Connection lost. Restoring it",title:"The game could not be loaded",again:"Try again",files:"The game files did not load. Check your internet.",offline:"No internet. Check your connection."},
 ar:{lang:"اللغة",music:"الموسيقى",sounds:"الأصوات",load:"جارٍ التحميل",wait:"انقطع الاتصال. أستعيده",title:"لم تُحمّل اللعبة",again:"حاول مجددًا",files:"لم تُحمّل ملفات اللعبة. تحقق من الاتصال.",offline:"لا يوجد إنترنت. تحقق من الاتصال."},
 zh:{lang:"语言",music:"音乐",sounds:"音效",load:"加载中",wait:"连接断开，正在恢复",title:"游戏没能加载",again:"再试一次",files:"游戏文件没有加载。请检查网络。",offline:"没有网络。请检查连接。"},
 fr:{lang:"Langue",music:"Musique",sounds:"Sons",load:"Chargement",wait:"Connexion perdue. On la rétablit",title:"Le jeu n’a pas pu se charger",again:"Réessayer",files:"Les fichiers du jeu ne se sont pas chargés. Vérifie ton internet.",offline:"Pas d’internet. Vérifie ta connexion."}
});
export function mountSplash(doc,{patience=PATIENCE}={}){
 const root=doc.getElementById("splash"),win=doc.defaultView;
 if(!root)return null;
 const at=id=>doc.getElementById(id),lang=at("lang"),bar=root.querySelector(".splash-bar"),fill=root.querySelector(".splash-fill"),fail=root.querySelector(".splash-fail"),word=root.querySelector(".splash-word"),again=at("splash-again"),status=at("alpha-status");
 let done=0,waiting=false,failed=null,closed=false,retry=null,started=false,clock=null;
 const store=(key,value)=>{try{win.localStorage.setItem("clan-empire."+key,value);}catch{}},saved=key=>{try{return win.localStorage.getItem("clan-empire."+key);}catch{return null;}};
 // The settings answer before the game has arrived; later it reads the same keys.
 const tongue=saved("language");if(words[tongue])lang.value=tongue;
 at("music").checked=saved("music")==="on";at("effects").checked=saved("effects")!=="off";
 const early=[[lang,"language",()=>lang.value],[at("music"),"music",()=>at("music").checked?"on":"off"],[at("effects"),"effects",()=>at("effects").checked?"on":"off"]].map(([node,key,value])=>{const f=()=>store(key,value());node.addEventListener("change",f);return ()=>node.removeEventListener("change",f);});
 function draw(){
  const t=words[lang.value]??words.ru;
  root.querySelector("label[for=lang]").textContent=t.lang;at("music-label").textContent=t.music;at("effects-label").textContent=t.sounds;
  at("splash-word").textContent=waiting?t.wait:t.load;word.classList.toggle("splash-long",waiting);
  bar.setAttribute("aria-label",t.load);at("splash-title").textContent=failed?.title?.[lang.value]??t.title;again.textContent=t.again;
  if(failed?.files)status.textContent=win.navigator.onLine===false?t.offline:t.files;
 }
 function patient(){clearTimeout(clock);if(!closed&&!started&&!failed)clock=setTimeout(lost,patience);}
 function move(share){
  if(closed||!(share>done))return;
  done=Math.min(1,share);fill.style.setProperty("--done",(done*100).toFixed(1)+"%");bar.setAttribute("aria-valuenow",Math.round(done*100));patient();
 }
 // A part of a step: so many of its files or pictures are here.
 function part(from,to,share){move(STEPS[from]+(STEPS[to]-STEPS[from])*Math.min(1,share));}
 function show(value,run){
  if(closed)return;
  failed=value;retry=run;clearTimeout(clock);root.dataset.fail="";fail.hidden=false;again.hidden=!run;draw();
 }
 const lost=()=>{if(!started&&!failed)show({files:true},()=>win.location.reload());};
 again.onclick=()=>{
  const run=retry;if(!run)return;
  retry=null;failed=null;waiting=false;delete root.dataset.fail;fail.hidden=true;status.textContent="";draw();patient();run();
 };
 // Any file of the game that does not come stops the start for good.
 const broken=e=>{if(e.target?.tagName==="SCRIPT"&&new URL(e.target.src).origin===win.location.origin)lost();};
 win.addEventListener("error",broken,true);lang.addEventListener("change",draw);
 const seen=new Set();let watch=null;
 try{
  watch=new win.PerformanceObserver(list=>{for(const e of list.getEntries())if(/\.mjs$/.test(e.name))seen.add(e.name);if(!started)move(STEPS.files*Math.min(1,seen.size/FILES));});
  watch.observe({type:"resource",buffered:true});
 }catch{/* Without it the bar waits for the first answer. */}
 draw();patient();
 const sleep=ms=>new Promise(r=>win.setTimeout(r,ms));
 return Object.freeze({
  step(name){if(!started){started=true;clearTimeout(clock);watch?.disconnect();}if(waiting){waiting=false;draw();}move(STEPS[name]??0);},
  wait(){if(!waiting&&!closed){waiting=true;draw();}},
  fail:show,
  // The camp appears whole. A picture that cannot be loaded does not lock the game.
  async pictures(){
   const list=[...doc.querySelectorAll("#camp img,#home-hud img,#home-dock img")].filter(i=>i.getAttribute("src")&&i.loading!=="lazy");
   let n=0;const one=()=>part("snapshot","pictures",++n/list.length);
   await Promise.race([sleep(PICTURES),Promise.all(list.map(i=>i.complete?one():new Promise(r=>{const f=()=>{one();r();};i.addEventListener("load",f,{once:true});i.addEventListener("error",f,{once:true});})))]);
  },
  async leave(){
   if(closed)return;
   move(1);closed=true;clearTimeout(clock);watch?.disconnect();win.removeEventListener("error",broken,true);lang.removeEventListener("change",draw);for(const off of early)off();
   // The settings, the counter and the messages go to their places in the game.
   const main=doc.querySelector("main"),home=()=>{const header=root.querySelector("header");if(header)main.insertBefore(header,at("camp"));main.querySelector(".pack-line").prepend(at("online"));main.insertBefore(status,at("demo"));};
   if(!doc.body.dataset.view)home();
   await sleep(200);root.classList.add("splash-gone");await sleep(460);
   if(root.querySelector("header"))home();
   root.remove();doc.body.classList.remove("splashing");
  }
 });
}
export const splash=typeof document==="undefined"?null:mountSplash(document);
