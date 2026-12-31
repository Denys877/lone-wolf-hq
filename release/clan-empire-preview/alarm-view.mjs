import {confirmPay} from "./services.mjs";
import {STRIKE} from "./map-world.mjs";
// Messages of the bot about raids: a switch in the settings and one question, asked once on
// this phone when the lair can be raided for the first time. Telegram itself asks for the right to write.
const words={
 ru:{label:"Сообщения о набегах",title:"Сообщать о набегах?",lines:["Бот напишет в чат, когда на твоё логово пойдёт враг и чем кончился бой.","Выключить можно в настройках ⚙️."],yes:"Сообщать",no:"Не нужно"},
 uk:{label:"Повідомлення про набіги",title:"Повідомляти про набіги?",lines:["Бот напише в чат, коли на твоє лігво піде ворог і чим скінчився бій.","Вимкнути можна в налаштуваннях ⚙️."],yes:"Повідомляти",no:"Не треба"},
 en:{label:"Raid messages",title:"Tell you about raids?",lines:["The bot will write to your chat when an enemy sets out for your lair and how the battle ended.","You can turn this off in the settings ⚙️."],yes:"Tell me",no:"No, thanks"},
 fr:{label:"Messages sur les raids",title:"Te prévenir des raids ?",lines:["Le bot t’écrira quand un ennemi part vers ton repaire et comment le combat s’est terminé.","Tu peux les couper dans les réglages ⚙️."],yes:"Me prévenir",no:"Non merci"},
 zh:{label:"突袭消息",title:"要通知你突袭吗？",lines:["敌人出发袭击你的巢穴时，机器人会在聊天里告诉你，也会告诉你战斗结果。","可以在设置⚙️里关闭。"],yes:"通知我",no:"不用"},
 ar:{label:"رسائل الغارات",title:"هل نبلغك بالغارات؟",lines:["سيكتب لك البوت عندما يتجه عدو إلى عرينك وكيف انتهت المعركة.","يمكنك إيقافها من الإعدادات ⚙️."],yes:"أبلغني",no:"لا داعي"}
};
export const alarmWords=language=>words[language]??words.ru;
const KEY="clan-empire.alarm-asked";
// true when the bot may write. An older Telegram has no such question: there the bot writes to whoever has started it.
// Without an answer for a minute the switch is free again.
export const mayWrite=(app,patience=60000)=>new Promise(end=>{
 let clock=null;const done=v=>{clearTimeout(clock);end(v);};
 if(typeof app?.requestWriteAccess!=="function"||app.isVersionAtLeast?.("6.9")!==true)return done(true);
 clock=setTimeout(()=>end(false),patience);
 try{app.requestWriteAccess(ok=>done(ok===true));}catch{done(false);}
});
export function mountAlarm({doc,act,onError=()=>{},ask=confirmPay,later=(f,ms)=>setTimeout(f,ms)}){
 const row=doc.getElementById("alarm-row"),box=doc.getElementById("alarm"),label=doc.getElementById("alarm-label"),win=doc.defaultView;
 if(!row||!box||!label)return null;
 let last={},busy=false,waiting=false,spoken=null;
 const asked=()=>{try{return win.localStorage.getItem(KEY)==="1";}catch{return true;}},mark=()=>{try{win.localStorage.setItem(KEY,"1");}catch{}};
 const idle=()=>{const s=last.state;return !!s&&!s.busy&&!s.pending&&!s.refreshRequired&&!s.error&&!s.result?.ongoing;};
 const show=()=>{const bell=last.snapshot?.lair?.bell;row.hidden=typeof bell!=="string";label.textContent=alarmWords(last.language).label;if(!busy)box.checked=!!bell;box.disabled=busy||!idle();};
 async function turn(on,allowed=false){
  if(busy)return;busy=true;show();mark();
  try{if(!on||allowed||await mayWrite(win?.Telegram?.WebApp))await act("bell:"+(on?last.language:"off"));}
  catch(e){onError(e);}finally{busy=false;show();}
 }
 box.addEventListener("change",()=>void turn(box.checked));
 function question(){
  waiting=false;
  const l=last.snapshot?.lair;
  if(!idle()||busy||asked()||l?.bell!==""||(doc.body?.dataset?.view??"home")!=="home"||doc.querySelector("dialog[open]"))return;
  mark();const t=alarmWords(last.language);
  ask(doc,{title:t.title,lines:t.lines,price:0,crystals:0,language:last.language,labels:{no:t.no},freeAction:t.yes,run:()=>void turn(true)});
 }
 return {render(next){
  last=next;show();const l=next.snapshot?.lair;
  // The bot speaks the language of the game.
  if(l?.bell&&l.bell!==next.language&&idle()&&!busy&&spoken!==next.language){spoken=next.language;later(()=>{if(idle()&&last.snapshot?.lair?.bell&&last.snapshot.lair.bell!==last.language)void turn(true,true);},0);}
  if(l?.bell===""&&!waiting&&idle()&&!asked()&&(l.buildings?.find(b=>b.id==="den")?.level??0)>=STRIKE.den){waiting=true;later(question,2500);}
 }};
}
