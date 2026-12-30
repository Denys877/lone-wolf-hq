// The number of players in the game, refreshed once a minute while visible.
const words={ru:"Сейчас в игре",uk:"Зараз у грі",en:"Playing now",ar:"يلعبون الآن",zh:"正在玩",fr:"En jeu maintenant"};
export const PING_MS=60000;
export function mountPresence({doc,root,ping,onInvite=()=>{},onCount=()=>{},ready=()=>true,language}){
 if(!root||typeof ping!=="function")return Object.freeze({setLanguage(){},close(){}});
 let online=0,closed=false,busy=false,last=-Infinity;
 function draw(){root.hidden=!online;root.textContent=online?(words[language]??words.ru)+": "+online:"";onCount(online);}
 async function refresh(){
  // Coming back after a pause asks at once; quick switching does not.
  if(closed||busy||doc.hidden||!ready()||Date.now()-last<PING_MS/2)return;
  busy=true;last=Date.now();
  try{const r=await ping();if(!closed){online=r.online;onInvite(r.invite);}}
  catch{online=0;} // An old number would be a lie; the game itself goes on.
  finally{busy=false;if(!closed)draw();}
 }
 const timer=setInterval(refresh,PING_MS);
 doc.addEventListener("visibilitychange",refresh);
 draw();void refresh();
 return Object.freeze({
  setLanguage(value){language=value;draw();},
  close(){closed=true;online=0;clearInterval(timer);doc.removeEventListener("visibilitychange",refresh);draw();}
 });
}
