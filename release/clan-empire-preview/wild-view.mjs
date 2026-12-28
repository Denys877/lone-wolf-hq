import {dangerArt,huntPicture,placeArt,targetButton} from "./hunt-art.mjs";
import {renderFound} from "./loot-view.mjs";
import {getText,loreOf,pick} from "./wilds/text.mjs";
import {materialDescription} from "./materials.mjs";
import {BOSSES} from "./demo-rules/boss.mjs";
import {names as bossNames} from "./boss-names.mjs";
import {DISTRICTS,districtName} from "./district-world.mjs";
import {flameLeft,flameGiftLine} from "./camp-flame.mjs";
import {moonGiftLine,moonLine} from "./moon.mjs";
import {addBattle,battleHero,canBattle} from "./battle-view.mjs";
// Renders only what the server reported. Chances, damage and rewards are never
// computed here; bait adds the server's fixed bonus to the shown chance.
const BAIT=20,MOVES=["strike","power","guard","dodge","aim","trap","retreat"];
const storyKey=(run,where,scene)=>where==="event"?"!"+scene:run.quest+"/"+scene;
function kit(doc,parent){
 return (tag,text,cls,to=parent)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;to.append(n);return n;};
}
function header(add,t,run,doc,card){
 const picture=huntPicture(doc,placeArt(run.place),"hunt-scene");if(picture)card.append(picture);
 add("strong",t.titles[run.quest]??t.ui.title);
 const line=add("p",undefined,"wild-tags");
 for(const [text,cls] of [[t.danger[run.danger-1],"wild-danger-"+run.danger],[t.places[run.place]],[t.weather[run.weather]],...(run.dark?[[t.night]]:[])])add("span",text,cls,line);
}
const beastName=(t,run)=>(run.animal?t.animals[run.animal]:t.unknown)[0];
function whatHappened(add,t,run){
 const l=run.last;
 if(!l)return;
 if(l.kind==="choice"){
  const c=t.scenes[storyKey(run,l.where,l.scene)]?.choices[l.index];
  add("p",(l.ok?"✔ ":"✖ ")+((l.ok?c?.ok:c?.fail||c?.ok)??""));
  const effects=[...new Set(l.effects)].map(e=>t.effects[e]).filter(Boolean);
  if(l.health)effects.push("❤ "+(l.health>0?"+":"")+l.health);
  if(effects.length){const box=add("p",undefined,"wild-tags");for(const e of effects)add("span",e,"",box);}
  return;
 }
 add("p",t.ui.youDid+": "+t.moves[l.move][0]+(l.dealt?" ⚔ −"+l.dealt:"")+"  ·  "+t.ui.beastDid+": "+t.intents[l.intent][1]+(l.received?" 🩸 −"+l.received:""));
 const notes=l.notes.map(n=>t.notes[n]&&pick([t.notes[n],...t.lore.notes[n]??[]],run.run+":"+(run.fight?.turn??0)+n)).filter(Boolean);
 if(notes.length)add("p",notes.join(" "),"trail-event");
}
function bar(add,label,value,max,cls){
 add("span",label+" "+value+" / "+max+" HP","wild-bar-label");
 const p=add("progress",undefined,"boss-health "+cls);p.max=max;p.value=value;p.setAttribute("aria-label",label);
}
const caption=(t,run)=>[t.places[run.place],t.weather[run.weather],run.dark&&t.night].filter(Boolean).join(" · ");
const ends={win:"win",loss:"loss"};
// The unfinished hunt takes the whole panel, exactly like a classic fight.
export function renderWildRun(doc,parent,{run,language,busy,session,onError,snapshot}){
 const t=getText(language),card=doc.createElement("section"),add=kit(doc,card);
 card.className="panel hunt-story wild-story";
 parent.append(card);
 if(!t){add("p",({ru:"Читаю следы…",uk:"Читаю сліди…",en:"Reading the tracks…"})[language]??"…");return;}
 let sent=false;
 const act=(action,arg)=>async()=>{
  if(sent||busy||!card.isConnected)return;
  sent=true;
  for(const b of card.querySelectorAll("button"))b.disabled=true;
  try{await session.execute("hunt",["wild",action,arg,run.step,run.run].join(":"));}catch(e){onError(e);}finally{sent=false;}
 };
 function button(label,hint,cls,onclick,disabled=false){
  const b=add("button",undefined,cls);b.type="button";b.disabled=busy||disabled;b.onclick=onclick;
  add("span",label,"wild-label",b);if(hint)add("small",hint,"",b);return b;
 }
 const visual=run.phase==="fight"&&!!snapshot?.character&&canBattle(doc);
 if(!visual){header(add,t,run,doc,card);whatHappened(add,t,run);}
 if(run.phase==="fight"){
  const f=run.fight,condition=run.condition?t.conditions[run.condition]:"";
  if(!visual){
  if(run.last?.kind!=="move")add("p",(run.animal?t.animals[run.animal]:t.unknown)[1]);
  bar(add,t.ui.you,run.health,run.maxHealth,"wild-you");
  bar(add,beastName(t,run)+(condition?" · "+condition:""),f.hp,f.max,"wild-beast");
  const flags=Object.entries(t.ui.flags).filter(([k])=>f[k]).map(([,v])=>v);
  if(f.flight)flags.push("🏃 "+t.ui.chase+" "+f.flight+" / "+f.flightMax);
  if(flags.length){const box=add("p",undefined,"wild-tags");for(const x of flags)add("span",x,"",box);}
  }
  add("p",t.ui.turn+" "+f.turn+" / "+f.turns+" · "+(f.intent?t.intents[f.intent][0]:t.noIntent)).setAttribute("role","status");
  for(const id of MOVES){
   let [label,hint]=t.moves[id],off=false;
   if(id==="trap"){label+=f.trapCost?" · "+f.trapCost+" "+t.ui.claws:" · "+f.traps;off=f.trapCost>run.stock.claw;if(off)hint=t.ui.materialsNeeded+": "+run.stock.claw+" / "+f.trapCost;}
   // Hints teach on the first turn; later turns keep every button in reach.
   button(label,f.turn===1||off?hint:"","wild-move",act("move",id),off);
  }
  if(visual){
   const own=["aimed","bleed","stag","blind"].filter(k=>f[k]).map(k=>t.ui.flags[k]),theirs=[condition,f.helper&&t.ui.flags.helper,f.flight&&"🏃 "+f.flight+" / "+f.flightMax].filter(Boolean);
   if(run.last?.kind!=="move")add("p",(run.animal?t.animals[run.animal]:t.unknown)[1]).className="battle-next";
   const told=card.children.length;whatHappened(add,t,run);for(const n of [...card.children].slice(told))n.classList.add("battle-next");
   addBattle(doc,card,{key:run.run,turn:f.turn-1,place:run.place,weather:run.weather,dark:run.dark,busy,caption:caption(t,run),last:run.last?.kind==="move"?run.last:null,
    hero:battleHero(snapshot,run.health,run.maxHealth,own),foe:{id:run.animal??"unknown",name:beastName(t,run),hp:f.hp,max:f.max,helper:!!f.helper,effects:theirs}},language);
  }
  return;
 }
 const scene=t.scenes[storyKey(run,run.phase,run.scene)];
 add("p",scene?.text??"").setAttribute("role","status");
 let bait=false;
 const percents=run.choices.map((percent,i)=>{
  const b=button(scene?.choices[i]?.label??String(i+1),"","event-choice",()=>act("choose",i+(bait&&percent<100?"b":""))());
  return [percent,add("small","","",b)];
 });
 const paint=()=>{for(const [percent,node] of percents)node.textContent=(percent>=100?"✔ 100":"🎲 "+(bait?Math.min(97,percent+BAIT):percent))+"%";};
 paint();
 if(run.stock.meat>0&&run.choices.some(n=>n<100)){
  const b=button("🍖 "+t.ui.bait,"","wild-bait",()=>{bait=!bait;b.setAttribute("aria-pressed",String(bait));paint();});
  b.setAttribute("aria-pressed","false");
 }
 button(run.step===0?t.ui.leaveFree:t.ui.leave,"","",act("leave","x"));
}
export function renderWildResult(doc,parent,{result:r,items,language,snapshot}){
 const t=getText(language);
 if(!t)return;
 if(r.camp){
  const p=doc.createElement("p");p.textContent=r.camp==="cook"?t.ui.cooked+" +"+r.healed:t.ui.traded+" +"+r.gold;p.setAttribute("role","status");parent.append(p);return;
 }
 const card=doc.createElement("section"),add=kit(doc,card),[title,text]=t.outcomes[r.outcome];
 card.className="panel hunt-story wild-story wild-"+r.outcome;parent.append(card);
 const visual=r.rounds.length>0&&!!snapshot?.character&&canBattle(doc);
 if(!visual)header(add,t,r,doc,card);
 whatHappened(add,t,r);
 add("p",title+" · "+beastName(t,r)).setAttribute("role","status");
 add("p",pick(t.lore.ends[r.outcome]??[text],r.run));
 const gains=[...(r.xp?[t.ui.xpShort+" +"+r.xp]:[]),...(r.reward.gold?[t.ui.gold+" +"+r.reward.gold]:[]),...(r.hunterXp?[t.ui.hunterXp+" +"+r.hunterXp]:[]),materialDescription(r.materials,language),...(r.lootItemId&&!items?.some(x=>x.id===r.lootItemId)?[t.ui.loot]:[])].filter(Boolean);
 if(gains.length)add("p",gains.join(" · "),"wild-gains");
 if(r.lootItemId)renderFound(doc,card,{id:r.lootItemId,items,language});
 if(r.moon)add("p",moonGiftLine(r.moon,language,materialDescription),"trail-event");
 if(r.bless)add("p",flameGiftLine(r.bless.add,language),"trail-event");
 if(r.first)add("p","📖 "+t.ui.first,"trail-event");
 if(r.rankUp)add("p","🏅 "+t.ui.rankUp+": "+r.hunterRank,"trail-event");
 if(r.rounds.length){
  const details=add("details"),list=doc.createElement("ol");add("summary",t.ui.log,"",details);details.append(list);
  for(const x of r.rounds)add("li",t.moves[x.move][0]+" ⚔ "+x.dealt+" · "+t.intents[x.intent][1]+" 🩸 "+x.received+" · "+t.ui.you+" "+x.health+" · "+t.ui.beast+" "+x.enemyHealth,"",list);
 }
 if(visual){
  const end=r.rounds.at(-1),max=Math.max(...r.rounds.map(x=>x.enemyHealth+x.dealt));card.classList.add("battle-result");
  addBattle(doc,card,{key:r.run,turn:r.rounds.length,place:r.place,weather:r.weather,dark:r.dark,caption:caption(t,r),last:r.last?.kind==="move"?r.last:end,end:ends[r.outcome]??"gone",
   hero:battleHero(snapshot,end.health,r.maxHealth),foe:{id:r.animal??"unknown",name:beastName(t,r),hp:end.enemyHealth,max:undefined,least:max}},language);
 }
}
export function renderWildCamp(doc,parent,{hunter,character,stock,language,disabled,session,onError}){
 const t=getText(language),add=kit(doc,parent);
 if(!t){add("p","…");return;}
 if(Number.isSafeInteger(character.serverTime))add("p",moonLine(character.serverTime,language),"wild-moon");
 const bless=flameLeft(hunter.flame,character.serverTime,language);
 if(bless)add("p",bless,"wild-moon");
 add("p",t.ui.rank+" "+hunter.rank+" · "+t.ui.xp+": "+hunter.xp+(hunter.next===null?"":" / "+hunter.next)+" · "+t.ui.species+": "+hunter.species+" / "+hunter.speciesTotal);
 if(hunter.next!==null){const p=add("progress",undefined,"boss-health wild-rank");p.max=hunter.next-hunter.from;p.value=hunter.xp-hunter.from;p.setAttribute("aria-label",t.ui.xp);}
 function button(label,command,off,art=null){
  const b=targetButton(doc,label,art);parent.append(b);b.disabled=disabled||off;
  b.onclick=async()=>{b.disabled=true;try{await session.execute("hunt",command);}catch(e){onError(e);}finally{b.disabled=disabled||off;}};
 }
 for(const x of hunter.tiers){
  const low=character.level<x.level,novice=hunter.rank<x.rank;
  button(t.danger[x.id-1]+" · "+(low?t.ui.level+" "+x.level:novice?t.ui.needRank+" "+x.rank:x.energy+" ⚡"),"wild:start:"+x.id,low||novice||!(character.health>0&&character.energy>=x.energy),dangerArt(x.id));
 }
 const n=id=>stock?.[id]??0;
 add("p",t.ui.supplies+": "+["meat","claw","trophy"].map(id=>t.ui[id]+" "+n(id)).join(" · "));
 button("🍖 "+t.ui.cook,"wild:camp:cook",n("meat")<5||character.health>=character.maxHealth);
 button("🏆 "+t.ui.trade,"wild:camp:trade",n("trophy")<1);
}
export const sagaTitle=language=>loreOf(language)?.saga.title??"";
// The legends of the world and its lands. To be read, nothing more.
export function renderSaga(doc,parent,language){
 const l=loreOf(language),add=kit(doc,parent);
 if(!l)return;
 parent.classList.add("saga");
 for(const [title,text] of l.saga.tales){add("h4",title);add("p",text);}
 for(const [i,text] of l.lands.entries()){add("h4",DISTRICTS[i].mark+" "+districtName(i+1,language));add("p",text);}
}
export const bookWords=Object.freeze({
 ru:{title:"Книга охотника",empty:"Пока пусто. Победи зверя, и он появится здесь."},
 uk:{title:"Книга мисливця",empty:"Поки порожньо. Переможи звіра, і він з’явиться тут."},
 en:{title:"Hunter's book",empty:"Empty so far. Beat a beast and it appears here."}
});
// Whom the hunter has beaten and how many times, nothing else.
export function renderHunterBook(doc,parent,{hunter,bosses,language}){
 const t=getText(language),w=bookWords[language]??bookWords.ru,add=kit(doc,parent);
 if(!t){add("p","…");return;}
 const named=bossNames[language]??bossNames.ru;
 const rows=[...hunter.book.filter(b=>t.animals[b.id]).map(b=>[t.animals[b.id][0],b.kills]),
  ...Object.keys(BOSSES).map((id,i)=>[named[i+1],bosses?.[id]??0]).filter(([,n])=>n>0)];
 if(!rows.length){add("p",w.empty);return;}
 const list=add("ul",undefined,"book-list");
 for(const [title,kills] of rows){const li=add("li",undefined,"",list);add("span",title,"",li);add("b","× "+kills,"",li);}
}
