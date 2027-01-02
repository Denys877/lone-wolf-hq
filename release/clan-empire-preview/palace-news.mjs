import {wolfName} from "./map-world.mjs";
import {FORT} from "./fort-world.mjs";
import {crestNode} from "./clan-view.mjs";
import {battleWords,sideRow} from "./battle-watch.mjs";
import {rangeNames} from "./army-view.mjs";
import {audio,soundOn,wake} from "./battle-sound.mjs";
// What the clans learn after a battle for the palace: the report of all squads and the triumph of those who took it.
const words={
 ru:{took:"Дворец взят",failed:"Штурм отбит",held:"Дворец устоял",gone:"Дворец потерян",order:"Ход боя",guard:"Стража",beaten:"разбит",stood:"устоял",left:"Отрядов осталось внутри",squad:"Отряд",win:"ПОБЕДА",enter:"Клан вошёл во дворец",on:"Продолжить"},
 uk:{took:"Палац узято",failed:"Штурм відбито",held:"Палац вистояв",gone:"Палац втрачено",order:"Хід бою",guard:"Варта",beaten:"розбито",stood:"вистояв",left:"Загонів лишилося всередині",squad:"Загін",win:"ПЕРЕМОГА",enter:"Клан увійшов до палацу",on:"Продовжити"},
 en:{took:"Palace taken",failed:"Assault beaten off",held:"The palace stands",gone:"Palace lost",order:"Course of the battle",guard:"Guards",beaten:"beaten",stood:"stood",left:"Squads left inside",squad:"Squad",win:"VICTORY",enter:"The clan has entered the palace",on:"Continue"},
 fr:{took:"Palais pris",failed:"Assaut repoussé",held:"Le palais tient",gone:"Palais perdu",order:"Déroulement du combat",guard:"Gardes",beaten:"battue",stood:"a tenu",left:"Troupes restées à l’intérieur",squad:"Troupe",win:"VICTOIRE",enter:"Le clan est entré au palais",on:"Continuer"},
 zh:{took:"宫殿已夺取",failed:"进攻被击退",held:"宫殿守住了",gone:"宫殿失守",order:"战斗经过",guard:"守卫",beaten:"被击败",stood:"守住了",left:"里面剩余小队",squad:"小队",win:"胜利",enter:"氏族进入了宫殿",on:"继续"},
 ar:{took:"سقط القصر بأيديكم",failed:"صُدّ الهجوم",held:"صمد القصر",gone:"ضاع القصر",order:"مجريات المعركة",guard:"الحرس",beaten:"هُزمت",stood:"صمدت",left:"الفرق الباقية في الداخل",squad:"الفرقة",win:"نصر",enter:"دخلت العشيرة القصر",on:"متابعة"}
};
export const palaceWords=language=>words[language]??words.ru;
// e: an entry of the palace with its report; crestOf(name of a clan).
export function palaceReport({doc,add,button,language,e,snapshot,crestOf,again=null,back}){
 const w=palaceWords(language),b=battleWords(language),r=e.report,atk=r.side==="atk",good=atk===e.won;
 add("h2",(good?"🏆 ":"💢 ")+(atk?e.won?w.took:w.failed:e.won?w.gone:w.held),"fight-title "+(good?"won":"lost"));
 const vs=add("div",undefined,"fight-sides");
 sideRow({doc,add,to:vs,label:b.from,s:{name:e.name+(e.with?.length?" +"+e.with.length:""),clan:e.clan,crest:crestOf(e.clan),n:r.n},w:b,snapshot});
 sideRow({doc,add,to:vs,label:b.to,s:{name:r.foe,crest:r.foe?crestOf(r.foe):null},w:b,snapshot});
 const list=add("dl",undefined,"fight-facts"),fact=(icon,name,value)=>{const row=add("div",undefined,"",list);add("dt",icon+" "+name,"",row);add("dd",String(value),"",row);};
 const rangers=n=>{if(n)fact("🏹",rangeNames(language)[2],"+"+n);};
 fact("⚔️",b.attack,r.a);rangers(r.edge);if(r.hidden)fact("🛡",b.defense,"?");else if(r.d!==undefined)fact("🛡",b.defense,r.d);rangers(r.held);if(!e.won&&r.foe&&!r.hidden)fact("🏰",w.left,r.left);
 if(r.hurt!==undefined){fact("🩹",b.hurt,r.hurt-r.dead);fact("☠️",b.dead,r.dead);}
 const list1=(title,all,rest,draw)=>{
  add("b",title,"world-facts");const steps=add("ol",undefined,"fight-steps-list");
  for(const x of all){
   const [name,about,end,stood]=draw(x),row=add("li",undefined,stood?"stood":"",steps);
   add("b",name,"",row);add("span",about,"fight-role",row);add("span",end,"fight-end",row);
  }
  if(rest)add("li","+\u00a0"+rest,"stood",steps);
 },pain=(x,dead=0)=>(x.hurt>dead?" · 🩹 "+(x.hurt-dead):"")+(dead?" · ☠️ "+dead:"");
 // A battle of whole armies names both of them; an older one was a row of duels.
 if(r.force)list1(b.from,r.force,r.more,x=>[wolfName(x.name),"🐺 "+x.n+" · ⚔️ "+x.a,(e.won?"🏆":"💥 "+w.beaten)+pain(x,x.dead),e.won]);
 if(!r.hidden)list1(r.force?b.to:w.order,r.duels,r.rest,x=>[wolfName(x.name)??w.guard,(x.n?"🐺 "+x.n+" · ":"")+"🛡 "+x.d,(x.won?"💥 "+w.beaten:"🛡 "+w.stood)+pain(x),!x.won]);
 if(again)button("👁 "+b.again,again,false,"world-send");
 button("🏰 "+b.keep,back);
}
// A whole piece of music, fetched only now. The answer stops it; the fire of the camp is silent meanwhile.
export function playFile(url,doc){
 let source=null,over=false,ctx=null;const quiet=on=>doc.dispatchEvent(new CustomEvent("clan-fanfare",{detail:on})),hide=()=>{if(doc.hidden)end();},touch=()=>wake();
 function end(){if(over)return;over=true;try{source?.stop();}catch{/* It has ended by itself. */}doc.removeEventListener("visibilitychange",hide);doc.removeEventListener("pointerdown",touch,true);quiet(false);}
 try{
  ctx=audio();if(!ctx)return end;
  // Without a touch before it a phone keeps silence: the music then begins with the first one.
  doc.addEventListener("visibilitychange",hide);doc.addEventListener("pointerdown",touch,true);quiet(true);
  void fetch(url).then(r=>{if(!r.ok)throw Error("no_music");return r.arrayBuffer();}).then(b=>ctx.decodeAudioData(b)).then(b=>{if(over)return;source=ctx.createBufferSource();const g=ctx.createGain();g.gain.value=.7;source.buffer=b;source.connect(g).connect(ctx.destination);source.onended=end;source.start();}).catch(end);
 }catch{end();}
 return end;
}
const KEY="clan-empire.palace-victory",FRESH=FORT.truce;
// The triumph: once for every palace the own clan has taken, however late the player opens the map.
export function createTriumph({doc,root,win=doc.defaultView,report,look,play=playFile}){
 let box=null,stop=null,seen=0;try{seen=Number(win.localStorage.getItem(KEY))||0;}catch{/* Then once in this visit. */}
 const make=(tag,cls,to,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;to?.append(n);return n;};
 function close(){if(!box)return;box.remove();box=null;stop?.();stop=null;}
 return {
  get open(){return !!box;},
  // The entry to celebrate now, or null.
  due(fort,now){
   if(box||!fort?.owner?.mine)return null;
   const e=fort.log.find(e=>e.won&&e.report?.side==="atk"&&e.clan===fort.owner.name);
   return e&&e.at>seen&&now-e.at<FRESH&&e.at<=now?e:null;
  },
  show(e,{language,crest}){
   seen=e.at;try{win.localStorage.setItem(KEY,String(e.at));}catch{/* A private window forgets it. */}
   close();const w=palaceWords(language);look?.();
   box=make("section","world-triumph",root);box.setAttribute("role","dialog");box.setAttribute("aria-label",w.win);
   const plaque=make("div","triumph-plaque",box);if(crest)plaque.append(crestNode(doc,crest));
   make("h2","",plaque,w.win);make("p","triumph-clan",plaque,"«"+e.clan+"»");make("p","",plaque,w.enter);make("p","triumph-who",plaque,"⚔️ "+wolfName(e.name));
   const row=make("div","world-two",plaque),see=make("button","",row,"📜 "+battleWords(language).report),on=make("button","world-send",row,w.on);see.type=on.type="button";
   on.onclick=close;see.onclick=()=>{close();report(e);};
   if(soundOn())stop=play(new URL("./victory.mp3",import.meta.url).href,doc);
  },
  close
 };
}
