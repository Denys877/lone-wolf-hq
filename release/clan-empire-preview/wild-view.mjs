import {getText} from "./wilds/text.mjs";
import {materialDescription} from "./materials.mjs";
import {BOSSES} from "./demo-rules/boss.mjs";
import {names as bossNames} from "./boss-names.mjs";
import {moonGiftLine,moonLine} from "./moon.mjs";
// Renders only what the server reported. Chances, damage and rewards are never
// computed here; bait adds the server's fixed bonus to the shown chance.
const BAIT=20,MOVES=["strike","power","guard","dodge","aim","trap","retreat"];
const storyKey=(run,where,scene)=>where==="event"?"!"+scene:run.quest+"/"+scene;
function kit(doc,parent){
 return (tag,text,cls,to=parent)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;to.append(n);return n;};
}
function header(add,t,run){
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
 const notes=l.notes.map(n=>t.notes[n]).filter(Boolean);
 if(notes.length)add("p",notes.join(" "),"trail-event");
}
function bar(add,label,value,max,cls){
 add("span",label+" "+value+" / "+max+" HP","wild-bar-label");
 const p=add("progress",undefined,"boss-health "+cls);p.max=max;p.value=value;p.setAttribute("aria-label",label);
}
// The unfinished hunt takes the whole panel, exactly like a classic fight.
export function renderWildRun(doc,parent,{run,language,busy,session,onError}){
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
 header(add,t,run);
 whatHappened(add,t,run);
 if(run.phase==="fight"){
  const f=run.fight,condition=run.condition?t.conditions[run.condition]:"";
  if(run.last?.kind!=="move")add("p",(run.animal?t.animals[run.animal]:t.unknown)[1]);
  bar(add,t.ui.you,run.health,run.maxHealth,"wild-you");
  bar(add,beastName(t,run)+(condition?" · "+condition:""),f.hp,f.max,"wild-beast");
  const flags=Object.entries(t.ui.flags).filter(([k])=>f[k]).map(([,v])=>v);
  if(f.flight)flags.push("🏃 "+t.ui.chase+" "+f.flight+" / "+f.flightMax);
  if(flags.length){const box=add("p",undefined,"wild-tags");for(const x of flags)add("span",x,"",box);}
  add("p",t.ui.turn+" "+f.turn+" / "+f.turns+" · "+(f.intent?t.intents[f.intent][0]:t.noIntent)).setAttribute("role","status");
  for(const id of MOVES){
   let [label,hint]=t.moves[id],off=false;
   if(id==="trap"){label+=f.trapCost?" · "+f.trapCost+" "+t.ui.claws:" · "+f.traps;off=f.trapCost>run.stock.claw;if(off)hint=t.ui.materialsNeeded+": "+run.stock.claw+" / "+f.trapCost;}
   // Hints teach on the first turn; later turns keep every button in reach.
   button(label,f.turn===1||off?hint:"","wild-move",act("move",id),off);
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
export function renderWildResult(doc,parent,{result:r,language}){
 const t=getText(language);
 if(!t)return;
 if(r.camp){
  const p=doc.createElement("p");p.textContent=r.camp==="cook"?t.ui.cooked+" +"+r.healed:t.ui.traded+" +"+r.gold;p.setAttribute("role","status");parent.append(p);return;
 }
 const card=doc.createElement("section"),add=kit(doc,card),[title,text]=t.outcomes[r.outcome];
 card.className="panel hunt-story wild-story wild-"+r.outcome;parent.append(card);
 header(add,t,r);
 whatHappened(add,t,r);
 add("p",title+" · "+beastName(t,r)).setAttribute("role","status");
 add("p",text);
 const gains=[...(r.xp?[t.ui.xpShort+" +"+r.xp]:[]),...(r.reward.gold?[t.ui.gold+" +"+r.reward.gold]:[]),...(r.hunterXp?[t.ui.hunterXp+" +"+r.hunterXp]:[]),materialDescription(r.materials,language),...(r.lootItemId?[t.ui.loot]:[])].filter(Boolean);
 if(gains.length)add("p",gains.join(" · "),"wild-gains");
 if(r.moon)add("p",moonGiftLine(r.moon,language,materialDescription),"trail-event");
 if(r.first)add("p","📖 "+t.ui.first,"trail-event");
 if(r.rankUp)add("p","🏅 "+t.ui.rankUp+": "+r.hunterRank,"trail-event");
 if(r.rounds.length){
  const details=add("details"),list=doc.createElement("ol");add("summary",t.ui.log,"",details);details.append(list);
  for(const x of r.rounds)add("li",t.moves[x.move][0]+" ⚔ "+x.dealt+" · "+t.intents[x.intent][1]+" 🩸 "+x.received+" · "+t.ui.you+" "+x.health+" · "+t.ui.beast+" "+x.enemyHealth,"",list);
 }
}
export function renderWildCamp(doc,parent,{hunter,character,stock,language,disabled,session,onError}){
 const t=getText(language),add=kit(doc,parent);
 if(!t){add("p","…");return;}
 add("p",t.ui.hint);
 if(Number.isSafeInteger(character.serverTime))add("p",moonLine(character.serverTime,language),"wild-moon");
 add("p",t.ui.rank+" "+hunter.rank+" · "+t.ui.xp+": "+hunter.xp+(hunter.next===null?"":" / "+hunter.next)+" · "+t.ui.species+": "+hunter.species+" / "+hunter.speciesTotal);
 if(hunter.next!==null){const p=add("progress",undefined,"boss-health wild-rank");p.max=hunter.next-hunter.from;p.value=hunter.xp-hunter.from;p.setAttribute("aria-label",t.ui.xp);}
 function button(label,command,off){
  const b=add("button",label);b.type="button";b.disabled=disabled||off;
  b.onclick=async()=>{b.disabled=true;try{await session.execute("hunt",command);}catch(e){onError(e);}finally{b.disabled=disabled||off;}};
 }
 for(const x of hunter.tiers){
  const low=character.level<x.level,novice=hunter.rank<x.rank;
  button(t.danger[x.id-1]+" · "+(low?t.ui.level+" "+x.level:novice?t.ui.needRank+" "+x.rank:x.energy+" ⚡"),"wild:start:"+x.id,low||novice||!(character.health>0&&character.energy>=x.energy));
 }
 const n=id=>stock?.[id]??0;
 add("p","🎒 "+t.ui.supplies+": "+["meat","claw","trophy"].map(id=>t.ui[id]+" "+n(id)).join(" · "));
 button("🍖 "+t.ui.cook,"wild:camp:cook",n("meat")<5||character.health>=character.maxHealth);
 button("🏆 "+t.ui.trade,"wild:camp:trade",n("trophy")<1);
}
export const bookWords=Object.freeze({
 ru:{title:"Книга охотника",hint:"Победи зверя в Дикой охоте, и он появится здесь.",won:"Побед",drops:"Добыча",unknown:"Ещё не изучено",bosses:"Боссы",from:"с уровня"},
 uk:{title:"Книга мисливця",hint:"Переможи звіра в Дикому полюванні, і він з’явиться тут.",won:"Перемог",drops:"Здобич",unknown:"Ще не вивчено",bosses:"Боси",from:"з рівня"},
 en:{title:"Hunter's book",hint:"Beat a beast in the Wild Hunt and it appears here.",won:"Victories",drops:"Loot",unknown:"Not studied yet",bosses:"Bosses",from:"from level"}
});
// Every beast the hunter has beaten, by difficulty; the others are only counted.
export function renderHunterBook(doc,parent,{hunter,bosses,level,language}){
 const t=getText(language),w=bookWords[language]??bookWords.ru,add=kit(doc,parent);
 if(!t){add("p","…");return;}
 add("p",w.hint);
 const entry=(box,title,kills,...lines)=>{
  const card=add("div",undefined,"book-beast",box),head=add("p",undefined,"book-head",card);
  add("strong",title,"",head);add("span",kills,"",head);
  for(const line of lines)add("p",line,"book-line",card);
 };
 const chapter=(title,done,all)=>{const box=add("section",undefined,"book-chapter");add("h3",title+" · "+done+" / "+all,"",box);return box;};
 for(const tier of hunter.tiers){
  const all=hunter.book.filter(b=>b.tier===tier.id),known=all.filter(b=>b.id!==null&&t.animals[b.id]);
  if(!all.length)continue;
  const box=chapter(t.danger[tier.id-1],known.length,all.length);
  for(const b of known)entry(box,t.animals[b.id][0],w.won+": "+b.kills,t.animals[b.id][1],w.drops+": "+materialDescription(b.drops,language));
  if(known.length<all.length)add("p",w.unknown+": "+Array(all.length-known.length).fill("???").join(" · ")+(level<tier.level?" · "+w.from+" "+tier.level:""),"book-line",box);
 }
 if(!bosses)return;
 const list=Object.values(BOSSES),named=bossNames[language]??bossNames.ru,beaten=list.filter(b=>bosses[b.id]>0),box=chapter(w.bosses,beaten.length,list.length);
 list.forEach((b,i)=>{if(bosses[b.id]>0)entry(box,named[i+1],w.won+": "+bosses[b.id]);else add("p",named[i+1]+" · "+w.from+" "+b.minLevel,"book-line",box);});
}
