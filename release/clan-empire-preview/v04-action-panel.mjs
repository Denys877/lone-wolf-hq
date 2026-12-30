import {craftMessage,renderCraftCards} from "./closed-alpha-craft.mjs";
import {materialDescription} from "./materials.mjs";
import {moonGiftLine} from "./moon.mjs";
import {renderWildRun,renderWildResult,renderWildCamp,renderHunterBook,bookWords} from "./wild-view.mjs";
import {lootWords,renderFound,renderLootList} from "./loot-view.mjs";
import {foeArt,huntPicture,targetButton} from "./hunt-art.mjs";
import {addBattle,battleHero,canBattle} from "./battle-view.mjs";
import {sectionDisclosure,usesSectionDisclosures} from "./inventory-view.mjs";

const stories={
 ru:{
  forest_beast:"У ручья лежит разорванный мешок гонца. Из камышей доносится хруст. Зверь уже рядом.",
  wild_wolf:"На снегу две цепочки следов. Одна обрывается у сосны. Над плечом раздаётся глухое рычание.",
  dark_hunter:"В коре дрожит стрела с чёрным оперением. Сквозь туман виден силуэт лучника. Он тянется за второй.",
  pack_leader:"У старой заставы смолкает вой. Стая расступается, и на мост выходит вожак со шрамом на морде.",
  ancient_predator:"В руинах под луной гаснут огни. Каменные плиты вздрагивают. Под аркой открываются два янтарных глаза.",
  forest_guardian:"Древний дуб стонет и выдирает корни из земли. Страж леса поворачивает к тебе лицо из коры и мха.",
  blood_fang:"Снег вокруг логова красный. Из темноты выходит огромный волк. С его клыков ещё капает.",
  cursed_werewolf:"На старом кладбище звенит оборванная цепь. Оборотень поднимается на задние лапы и смотрит на луну.",
  ancient_alpha:"На вершине утёса стоит первый Альфа. Призраки его стаи смыкают круг. Уйти можно только через него.",
  dark_lord:"Трон из чёрного камня трескается. Повелитель тьмы встаёт, и факелы гаснут один за другим.",
  enraged:"🔥 Босс в ярости! Он бросается чаще. Держи защиту наготове.",bossCost:"20 ⚡ за бой, включая отступление. До 12 ходов. Ниже половины здоровья босс впадает в ярость.",
  moves:["Удар","Защита с контрударом","Мощный удар","Отступить"],
  strike:"Враг готовит удар. Бей первым или прикройся. Мощный удар может промахнуться.",
  rush:"Враг бросается вперёд! Защита даст сильную контратаку.",
  open:"Враг потерял равновесие. Сейчас мощный удар точно попадёт.",
  back:"Вернуться на тропу",hp:"Ты",foe:"Враг",turn:"Ход",miss:"Промах!",cost:"10 ⚡ за бой, включая отступление. До 12 ходов.",
  win:"Последний удар. Тропа свободна.",loss:"Ты падаешь. Дозорные уносят тебя в лагерь. Здоровье восстановится со временем.",timeout:"Стемнело. Ты теряешь след.",escape:"Ты уходишь за каменную гряду. Добыча остаётся в лесу."
 },
 uk:{
  forest_beast:"Біля струмка розірвана торба гінця. В очереті чути хрускіт. Звір уже поруч.",
  wild_wolf:"Сліди на снігу обриваються біля сосни. За спиною лунає гарчання.",
  dark_hunter:"У корі тремтить чорна стріла. У тумані лучник дістає другу.",
  pack_leader:"Зграя розступається. На міст виходить ватажок зі шрамом.",
  ancient_predator:"Земля здригається. Під аркою руїн спалахують бурштинові очі.",
  forest_guardian:"Древній дуб стогне й вириває коріння із землі. Вартовий лісу повертає до тебе обличчя з кори та моху.",
  blood_fang:"Сніг навколо лігва червоний. Із темряви виходить величезний вовк. З його ікол ще крапає.",
  cursed_werewolf:"На старому цвинтарі дзвенить обірваний ланцюг. Перевертень підводиться й дивиться на місяць.",
  ancient_alpha:"На вершині скелі стоїть перший Альфа. Привиди його зграї змикають коло. Піти можна лише крізь нього.",
  dark_lord:"Трон із чорного каменю тріскається. Володар темряви встає, і смолоскипи гаснуть один за одним.",
  enraged:"🔥 Бос розлючений! Він кидається частіше. Тримай захист напоготові.",bossCost:"20 ⚡ за бій, навіть при відступі. До 12 ходів. Нижче половини здоров’я бос лютішає.",
  moves:["Удар","Захист і контрудар","Потужний удар","Відступити"],
  strike:"Ворог готує удар. Потужний удар може не влучити.",rush:"Ворог кидається вперед! Захист дасть сильну контратаку.",open:"Ворог похитнувся. Потужний удар точно влучить.",
  back:"На стежку",hp:"Ти",foe:"Ворог",turn:"Хід",miss:"Промах!",cost:"10 ⚡ за бій, навіть при відступі. До 12 ходів.",
  win:"Останній удар. Шлях вільний.",loss:"Дозорні несуть тебе в табір. Здоров’я відновиться з часом.",timeout:"Стемніло. Слід загублено.",escape:"Ти відступаєш без здобичі."
 },
 en:{
  forest_beast:"A torn courier bag lies by the stream. Reeds crack behind you. The beast is close.",
  wild_wolf:"Tracks end at a pine. A wolf growls just behind your shoulder.",
  dark_hunter:"A black arrow quivers in the bark. The archer reaches for another.",
  pack_leader:"The pack parts. A scarred wolf steps onto the bridge.",
  ancient_predator:"The ruins tremble. Two amber eyes open under the arch.",
  forest_guardian:"An ancient oak groans and tears its roots from the ground. The guardian turns a face of bark and moss toward you.",
  blood_fang:"The snow around the den is red. A huge wolf steps out of the dark, its fangs still dripping.",
  cursed_werewolf:"A broken chain rattles in the old graveyard. The werewolf rises on its hind legs and stares at the moon.",
  ancient_alpha:"The first Alpha stands on the cliff. The ghosts of his pack close the circle. The only way out is through him.",
  dark_lord:"The black stone throne cracks. The Dark Lord rises, and the torches die one by one.",
  enraged:"🔥 The boss is enraged! It charges more often. Keep your guard ready.",bossCost:"20 ⚡ per fight, including retreat. Up to 12 turns. Below half health the boss becomes enraged.",
  moves:["Strike","Guard and counter","Power strike","Retreat"],
  strike:"An attack is coming. Power strikes may miss.",rush:"Incoming charge! Guard for a strong counter.",open:"The enemy staggers. A power strike is guaranteed to hit.",
  back:"Back to trail",hp:"You",foe:"Enemy",turn:"Turn",miss:"Miss!",cost:"10 ⚡ per fight, including retreat. Up to 12 turns.",
  win:"One last blow. The trail is clear.",loss:"Scouts carry you back to camp. Health will recover over time.",timeout:"Darkness falls. The trail goes cold.",escape:"You slip away without loot."
 },
 fr:{
  forest_beast:"Un sac de messager déchiré gît près du ruisseau. Les roseaux craquent dans ton dos. La bête est proche.",
  wild_wolf:"Les traces s’arrêtent à un pin. Un loup gronde juste derrière ton épaule.",
  dark_hunter:"Une flèche noire vibre dans l’écorce. L’archer en prend déjà une autre.",
  pack_leader:"La meute s’écarte. Un loup balafré s’avance sur le pont.",
  ancient_predator:"Les ruines tremblent. Deux yeux d’ambre s’ouvrent sous l’arche.",
  forest_guardian:"Un vieux chêne gémit et arrache ses racines du sol. Le gardien tourne vers toi un visage d’écorce et de mousse.",
  blood_fang:"La neige est rouge autour de la tanière. Un loup énorme sort du noir, les crocs encore humides.",
  cursed_werewolf:"Une chaîne brisée tinte dans le vieux cimetière. Le loup-garou se dresse et fixe la lune.",
  ancient_alpha:"Le premier Alpha se tient sur la falaise. Les fantômes de sa meute ferment le cercle. La seule sortie passe par lui.",
  dark_lord:"Le trône de pierre noire se fend. Le Seigneur noir se lève, et les torches meurent une à une.",
  enraged:"🔥 Le boss est enragé ! Il charge plus souvent. Tiens ta garde prête.",bossCost:"20 ⚡ par combat, retraite comprise. Jusqu’à 12 tours. Sous la moitié de sa santé, le boss devient enragé.",
  moves:["Frapper","Garde et riposte","Coup puissant","Retraite"],
  strike:"Une attaque arrive. Les coups puissants peuvent rater.",rush:"Charge en vue ! Mets-toi en garde pour une forte riposte.",open:"L’ennemi chancelle. Un coup puissant touche à coup sûr.",
  back:"Retour au sentier",hp:"Toi",foe:"Ennemi",turn:"Tour",miss:"Raté !",cost:"10 ⚡ par combat, retraite comprise. Jusqu’à 12 tours.",
  win:"Un dernier coup. Le sentier est libre.",loss:"Les pisteurs te ramènent au camp. La santé reviendra avec le temps.",timeout:"La nuit tombe. La piste refroidit.",escape:"Tu t’éclipses sans butin."
 }
};
const dismissed=new WeakSet();
const trailIds=["snare","ridge","fog","cache"];
const trailStories={
 ru:[
  ["🪤 Петля под снегом. Рядом с тропой натянута жила. Замани врага в петлю, чтобы нанести 75% урона и избежать ответа.","Дёрнуть за жилу","Петля затягивается. Пока враг вырывается, ты успеваешь ударить."],
  ["⛰ Над тропой навис уступ. Прыжок удвоит урон, но если враг устоит, ответит с двойной силой.","Прыгнуть с уступа","Ты срываешься с уступа и всем весом обрушиваешься на врага."],
  ["🌫 В низине стелется туман. Удар из тумана слабее вдвое, зато враг промахнётся и откроется на следующем ходу.","Скрыться в тумане","Враг бьёт по твоей тени. Ты заходишь со спины."],
  ["🧰 Под корнями спрятана дымовая шашка. Шанс 50% нанести урон ×2,5 без ответа. Если фитиль отсырел, ударит только враг.","Поджечь фитиль","Белая вспышка ослепляет врага. Твой удар попадает точно в цель.","Фитиль шипит и гаснет. Враг успевает ударить первым."]
 ],
 uk:[
  ["🪤 Під снігом петля. Заведи ворога в пастку, щоб завдати 75% шкоди без удару у відповідь.","Смикнути за мотузку","Петля затягується. Ти встигаєш ударити."],
  ["⛰ Стрибок з уступу подвоїть шкоду. Якщо ворог вистоїть, удар у відповідь теж буде вдвічі сильнішим.","Стрибнути з уступу","Ти падаєш на ворога з висоти."],
  ["🌫 У тумані удар слабший удвічі, але ворог схибить і відкриється на наступному ході.","Сховатися в тумані","Ворог б’є по тіні. Ти заходиш зі спини."],
  ["🧰 У схованці димова шашка. 50% на шкоду ×2,5 без відповіді. Якщо ґніт вогкий, ударить лише ворог.","Запалити ґніт","Спалах засліплює ворога. Удар влучає в ціль.","Ґніт гасне. Ворог б’є першим."]
 ],
 en:[
  ["🪤 A snare lies beneath the snow. Deal 75% damage and avoid the counterattack.","Pull the cord","The snare tightens. You strike while the enemy struggles."],
  ["⛰ Leap from the ledge to deal double damage. If the enemy survives, take double damage too.","Leap down","You land a diving strike."],
  ["🌫 Strike from the mist for half damage. The enemy misses and is exposed next turn.","Hide in the mist","The enemy strikes your shadow. You slip behind."],
  ["🧰 A hidden smoke bomb! 50% chance of 2.5× damage without retaliation. If the fuse fails, only the enemy hits.","Light the fuse","The flash blinds your foe. Your strike lands.","The fuse dies. The enemy strikes first."]
 ],
 fr:[
  ["🪤 Un collet est caché sous la neige. Inflige 75% des dégâts et évite la riposte.","Tirer la corde","Le collet se serre. Tu frappes pendant que l’ennemi se débat."],
  ["⛰ Saute de la corniche pour des dégâts doublés. Si l’ennemi survit, tu en reçois aussi le double.","Sauter","Tu frappes en plein saut."],
  ["🌫 Frappe depuis la brume pour la moitié des dégâts. L’ennemi rate et reste à découvert au tour suivant.","Se cacher dans la brume","L’ennemi frappe ton ombre. Tu te glisses derrière lui."],
  ["🧰 Une bombe fumigène cachée ! 50% de chance d’infliger 2,5× de dégâts sans riposte. Si la mèche s’éteint, seul l’ennemi frappe.","Allumer la mèche","L’éclair aveugle ton ennemi. Ton coup porte.","La mèche s’éteint. L’ennemi frappe le premier."]
 ]
};
function eventText(id,language){return (trailStories[language]??trailStories.ru)[trailIds.indexOf(id)];}

function describeMove(last,language){
 const event=eventText(last.move,language);
 if(event)return last.dealt?event[2]:event[3];
 const texts={
  ru:["Ты бьёшь на шаге и уходишь в сторону.","Ты встречаешь рывок на блоке и бьёшь в открытый бок.","Ты прикрываешься и отвечаешь коротким выпадом.","Враг уклоняется. Ты на миг теряешь опору.","Ты вкладываешь всю силу в удар. Враг отшатывается."],
  uk:["Ти б’єш на ходу й відступаєш убік.","Ти блокуєш ривок і б’єш у бік.","Ти прикриваєшся й відповідаєш випадом.","Ворог ухиляється. Ти втрачаєш рівновагу.","Потужний удар відкидає ворога."],
  en:["You strike and sidestep.","You brace against the charge and counter into the exposed flank.","You block and jab back.","The enemy dodges. You stumble.","Your heavy blow knocks the enemy back."],
  fr:["Tu frappes et t’écartes.","Tu encaisses la charge et ripostes dans le flanc découvert.","Tu bloques et rends un coup vif.","L’ennemi esquive. Tu trébuches.","Ton coup lourd repousse l’ennemi."]
 };
 const index=last.move==="guard"?(last.intent==="rush"?1:2):last.move==="power"?(last.dealt?4:3):0;
 return (texts[language]??texts.ru)[index];
}
// The turn that is on its way to the server keeps its card, so the battle does not
// vanish between the tap and the answer.
const sending=new WeakMap();
function classicScene(r,name,snapshot,end,busy){
 const last=r?.rounds?.at(-1),c=snapshot.character;
 return {key:r?.fight,turn:last?.turn??0,last:last??null,end,busy,hero:battleHero(snapshot,last?.health??c.health,c.maxHealth),foe:{id:r.enemyId,name,hp:last?.enemyHealth??null,max:r?.enemyMax,enraged:!!r?.enraged}};
}
function encounterPanel(doc,parent,action,result,language,session,onError,cancel,snapshot,busy=false){
 const t=stories[language]??stories.ru,id=result?.enemyId??action.args[0];
 const card=doc.createElement("section");
 card.className="panel hunt-story";
 const visual=!!snapshot?.character&&canBattle(doc);
 const picture=visual?null:huntPicture(doc,foeArt(id),"hunt-scene");if(picture)card.append(picture);
 function line(tag,content){const el=doc.createElement(tag);el.textContent=content;card.append(el);return el;}
 if(!visual)line("strong",action.label.split(" · ")[0]);
 const last=result?.rounds.at(-1);
 if(!last)line("p",t[id]).className="battle-tale";
 else{
  if(visual)line("p",describeMove(last,language)).className="battle-next battle-tale";
  else{
  const move=eventText(last.move,language)?.[1]??t.moves[["strike","guard","power","escape"].indexOf(last.move)];
  line("p",describeMove(last,language));
  line("p",move+" · "+(last.dealt?"⚔ −"+last.dealt:t.miss)+" · 🛡 −"+last.received);
  line("strong",t.hp+" "+last.health+" HP  ·  "+t.foe+" "+last.enemyHealth+(result.enemyMax?" / "+result.enemyMax:"")+" HP");
  if(result.enemyMax){
   const bar=line("progress","");
   bar.className="boss-health"+(result.enraged?" enraged":"");
   bar.max=result.enemyMax;bar.value=last.enemyHealth;bar.setAttribute("aria-label",t.foe);
   if(result.enraged)line("p",t.enraged).className="boss-enraged";
  }
  }
  if(visual&&result.enraged)line("p",t.enraged).className="boss-enraged battle-next";
 }
 const turn=(last?.turn??0)+1;
 line("p",t.turn+" "+turn+" / 12 · "+t[result?.intent??"strike"]).setAttribute("role","status");
 if(!last)line("p",action.group==="boss"?t.bossCost:t.cost).className="battle-tale";
 let sent=false;
 const event=eventText(result?.scene,language);
 const choices=[...t.moves.entries()];
 if(event){
  line("p",event[0]).className="trail-event";
  choices.unshift([5+trailIds.indexOf(result.scene),event[1]]);
 }
 for(const [index,label] of choices){
  const b=line("button",!last&&index===3?t.back:label);
  b.type="button";b.disabled=busy;
  if(index>=5)b.className="event-choice";
  b.onclick=async()=>{
   if(sent||busy||!card.isConnected)return;
   if(!last&&index===3){cancel();return;}
   sent=true;const root=card.parentNode;sending.set(root,{action,result});
   const command=[id,index,turn,...(last?[result.fight]:[])].join(":");
   try{await session.execute("hunt",command);}catch(e){onError(e);}finally{sent=false;sending.delete(root);}
  };
 }
 // With the battle in sight the buttons come first and the tale after them.
 if(visual)for(const n of [...card.querySelectorAll(".battle-tale")])card.append(n);
 if(visual)addBattle(doc,card,classicScene(result??{enemyId:id},action.label.split(" · ")[0],snapshot,null,busy),language);
 parent.append(card);
}

const sections={
 wild:{ru:"Дикая охота",uk:"Дике полювання",en:"Wild Hunt",fr:"Chasse sauvage"},
 hunt:{ru:"Охота",uk:"Полювання",en:"Hunt",fr:"Chasse"},
 boss:{ru:"Боссы",uk:"Боси",en:"Bosses",fr:"Boss"},
 craft:{ru:"Крафт",uk:"Крафт",en:"Crafting",fr:"Artisanat"},
 training:{ru:"Тренировка",uk:"Тренування",en:"Training",fr:"Entraînement"}
};
const strings={
 ru:{busy:"Выполняется…",refresh:"Обновить игру",retry:"Повторить",pending:"Прошлое действие ещё не завершено",error:"Не получилось. Попробуй ещё раз"},
 uk:{busy:"Виконується…",refresh:"Оновити гру",retry:"Повторити",pending:"Попередня дія ще не завершена",error:"Не вийшло. Спробуй ще раз"},
 en:{busy:"Working…",refresh:"Refresh the game",retry:"Try again",pending:"The last action is not finished yet",error:"It did not work. Try again"},
 fr:{busy:"En cours…",refresh:"Actualiser le jeu",retry:"Réessayer",pending:"La dernière action n’est pas encore finie",error:"Ça n’a pas marché. Réessaie"}
};
// The caller supplies server-derived action descriptors, never local reward calculations.
export function renderV04ActionPanel(root,{session,state,actions,snapshot,onRefresh=()=>session.refresh(),language="ru",onError=()=>{}}){
 const t=strings[language]??strings.ru,doc=root.ownerDocument;
 const fragment=doc.createDocumentFragment();
 function button(label,disabled,fn,parent=fragment,cls="",art=null){
  const b=targetButton(doc,label,art);if(cls)b.className=cls;b.disabled=disabled;
  b.onclick=async()=>{b.disabled=true;try{await fn();}catch(e){onError(e);}finally{b.disabled=disabled;}};
  parent.append(b);
 }
 const status=doc.createElement("p");status.setAttribute("role","status");
 const reconnect={ru:"Связь прервалась. Восстанавливаю, ничего не нажимай…",uk:"Зв’язок перервався. Відновлюю, нічого не натискай…",en:"Connection lost. Restoring it, no need to press anything…",fr:"Connexion perdue. On la rétablit, tu n’as rien à toucher…"};
 const expired=state.error==="authentication_required";
 const login={ru:"Открой игру заново в Telegram.",uk:"Відкрий гру знову в Telegram.",en:"Reopen the game in Telegram.",fr:"Rouvre le jeu dans Telegram."};
 status.textContent=state.reconnecting?reconnect[language]??reconnect.ru:state.busy?t.busy:expired?(login[language]??login.ru):state.pending?t.pending:state.error?t.error:"";
 if(!state.busy&&["invalid_pending_operation","storage_unavailable"].includes(state.error)){
  const messages={
   ru:["Не получилось прочитать прошлое действие. Открой игру заново.","Телефон не даёт игре сохраняться. Обнови игру."],
   uk:["Не вийшло прочитати попередню дію. Відкрий гру знову.","Телефон не дає грі зберігатися. Онови гру."],
   en:["The last action could not be read. Reopen the game.","The phone does not let the game save. Refresh the game."],
   fr:["Impossible de lire la dernière action. Rouvre le jeu.","Le téléphone empêche le jeu d’enregistrer. Actualise le jeu."]
  };
  status.textContent=(messages[language]??messages.ru)[state.error==="storage_unavailable"?1:0];
 }
 if(!state.busy&&!expired){
  const words={
   ru:["Готово. Обнови игру.","Слишком быстро. Подожди","с","Теперь можно обновить игру."],
   uk:["Готово. Онови гру.","Зашвидко. Зачекай","с","Тепер можна оновити гру."],
   en:["Done. Refresh the game.","Too fast. Wait","s","You can refresh the game now."],
   fr:["C’est fait. Actualise le jeu.","Trop vite. Attends","s","Tu peux maintenant actualiser le jeu."]
  };
  const labels=words[language]??words.ru;
  const completed=state.error==="action_completed_refresh_required";
  if(completed)status.textContent=labels[0];
  if(state.wait>0)status.textContent=(completed?labels[0]+" ":"")+labels[1]+" · "+state.wait+" "+labels[2];
  else if(state.error==="rate_limited")status.textContent=labels[3];
 }
 fragment.append(status);
 if(expired){root.replaceChildren(fragment);return;}
 const r=state.result;
 const story=stories[language]??stories.ru;
 const active=(r?.ongoing||r?.scouting&&!dismissed.has(r))&&actions.find(a=>a.kind==="hunt"&&a.args[0]===r.enemyId);
 if(state.error==="hunt_unavailable"){
  status.textContent=({ru:"Время боя вышло. Обнови игру и выбери цель заново.",uk:"Час бою вийшов. Онови гру й обери ціль знову.",en:"The fight has run out of time. Refresh and pick a target again.",fr:"Le temps du combat est écoulé. Actualise et choisis une nouvelle cible."})[language];
 }
 // The snapshot carries the unfinished wild hunt, so it survives a reload.
 const wildRun=snapshot?.wilds?.run;
 if(wildRun&&!state.refreshRequired&&(state.busy||!state.pending)){
  renderWildRun(doc,fragment,{run:wildRun,language,busy:!!state.busy,session,onError,snapshot});
  root.replaceChildren(fragment);
  return;
 }
 if(r?.wild&&!r.ongoing&&!r.guest&&!r.flame&&!r.pit&&!r.hero)renderWildResult(doc,fragment,{result:r,items:snapshot?.inventory?.items,language,snapshot});
 const sentTurn=sending.get(root);
 if(sentTurn&&state.busy&&!r&&!state.refreshRequired&&!state.reconnecting){
  encounterPanel(doc,fragment,sentTurn.action,sentTurn.result,language,session,onError,()=>{},snapshot,true);
  root.replaceChildren(fragment);
  return;
 }
 if(active&&!state.busy&&!state.pending&&!state.refreshRequired){
  encounterPanel(doc,fragment,active,r,language,session,onError,()=>{
   dismissed.add(r);
   renderV04ActionPanel(root,{session,state,actions,snapshot,onRefresh,language,onError});
  },snapshot);
  root.replaceChildren(fragment);
  return;
 }
 const over=r?.fight&&!r.ongoing&&r.rounds?.length&&snapshot?.character&&canBattle(doc)?doc.createElement("section"):null,told=over??fragment;
 if(over){over.className="panel hunt-story battle-result";fragment.append(over);}
 if(r?.fight&&!r.ongoing){
  const end=doc.createElement("p");
  end.textContent=(r.escaped?"":describeMove(r.rounds.at(-1),language)+" ")+story[r.escaped?"escape":r.victory?"win":r.rounds.at(-1).health?"timeout":"loss"];
  told.append(end);
 }
 if(r&&!r.wild&&!r.ongoing&&!r.escaped&&typeof r.victory==="boolean"&&(typeof r.enemyId==="string"||typeof r.bossId==="string")&&Array.isArray(r.rounds)){
  const labels=({ru:["Победа","Поражение","Опыт","Золото","Кристаллы","Получена добыча"],uk:["Перемога","Поразка","Досвід","Золото","Кристали","Отримано здобич"],en:["Victory","Defeat","XP","Gold","Crystals","Loot received"],fr:["Victoire","Défaite","Exp.","Or","Cristaux","Butin reçu"]})[language]??["Victory","Defeat","XP","Gold","Crystals","Loot received"];
  const result=doc.createElement("p");result.textContent=[r.victory?labels[0]:labels[1],labels[2]+": "+r.xp,...(r.reward?[labels[3]+": "+r.reward.gold,labels[4]+": "+r.reward.crystals]:[]),...(r.lootItemId?[labels[5]]:[]),...(r.materials&&materialDescription(r.materials,language)?[materialDescription(r.materials,language)]:[])].join(" · ");told.append(result);
  if(r.lootItemId)renderFound(doc,told,{id:r.lootItemId,items:snapshot?.inventory?.items,language});
  if(r.moon){const line=doc.createElement("p");line.textContent=moonGiftLine(r.moon,language,materialDescription);told.append(line);}
  const terms=({ru:["Ход боя","Раунд","Нанесено","Получено","Здоровье","Здоровье врага"],uk:["Хід бою","Раунд","Завдано","Отримано","Здоров’я","Здоров’я ворога"],en:["Battle log","Round","Damage dealt","Damage received","Health","Enemy health"],fr:["Journal du combat","Tour","Dégâts infligés","Dégâts reçus","Santé","Santé de l’ennemi"]})[language]??["Battle log","Round","Damage dealt","Damage received","Health","Enemy health"];
  const details=doc.createElement("details"),summary=doc.createElement("summary"),list=doc.createElement("ol");summary.textContent=terms[0];
  for(const round of r.rounds){const li=doc.createElement("li");li.textContent=[terms[1]+" "+round.turn,terms[2]+": "+round.dealt,terms[3]+": "+round.received,terms[4]+": "+round.health,terms[5]+": "+round.enemyHealth].join(" · ");list.append(li);}
  details.append(summary,list);told.append(details);
 }
 if(over){
  const name=actions.find(a=>a.kind==="hunt"&&a.args[0]===r.enemyId)?.label.split(" · ")[0]??"";
  addBattle(doc,over,classicScene(r,name,snapshot,r.escaped?"gone":r.victory?"win":r.rounds.at(-1).health?"gone":"loss"),language);
 }
 if(r&&!r.wild&&Number.isSafeInteger(r.xp)&&Number.isSafeInteger(r.level)&&Number.isSafeInteger(r.energy)&&typeof r.victory!=="boolean"){
  const labels=({ru:["Тренировка завершена","Уровень","Энергия"],uk:["Тренування завершено","Рівень","Енергія"],en:["Training complete","Level","Energy"],fr:["Entraînement terminé","Niveau","Énergie"]})[language]??["Training complete","Level","Energy"];
  // A replayed receipt describes the original training. The latest level
  // and energy can already include additional actions on another device.
  const current=snapshot?.character;
  const result=doc.createElement("p");
  result.textContent=labels[0]+" · +"+r.xp+" XP";
  if(current)result.textContent+=" · "+labels[1]+": "+current.level+" · "+labels[2]+": "+current.energy;
  fragment.append(result);
 }
 if(!snapshot?.daily&&r&&typeof r.alreadyClaimed==="boolean"&&typeof r.day==="string"){
  const words={
   ru:["Награда получена","Награда уже получена","День","Золото"],
   uk:["Нагороду отримано","Нагороду вже отримано","День","Золото"],
   en:["Reward claimed","Reward already claimed","Day","Gold"],
   fr:["Récompense reçue","Récompense déjà reçue","Jour","Or"]
  };
  const labels=words[language]??words.ru;
  const result=doc.createElement("p");
  result.textContent=[labels[Number(r.alreadyClaimed)],r.day,labels[2]+" "+r.step+"/7",labels[3]+": "+r.gold].join(" · ");
  fragment.append(result);
 }
 const made=craftMessage(r,language);
 if(made){const line=doc.createElement("p");line.className="craft-made";line.textContent=made;fragment.append(line);}
 if(state.refreshRequired)button(t.refresh,!!(state.busy||state.wait),onRefresh);
 if(state.pending)button(t.retry,state.busy||state.refreshRequired,()=>session.retry());
 const groups=new Map();
 if(usesSectionDisclosures(root)){
  for(const [kind,titles] of Object.entries(sections)){
   if(kind==="wild"?snapshot?.wilds:actions.some(action=>(action.group??action.kind)===kind)){
    groups.set(kind,sectionDisclosure(root,kind,titles[language]??titles.ru,fragment));
   }
  }
 }
 if(snapshot?.wilds)renderWildCamp(doc,groups.get("wild")??fragment,{hunter:snapshot.wilds,character:snapshot.character,stock:snapshot.materials,language,session,onError,
  disabled:!!(state.busy||state.pending||state.refreshRequired)});
 if(snapshot?.wilds?.book&&groups.has("wild"))renderHunterBook(doc,sectionDisclosure(root,"book",(bookWords[language]??bookWords.ru).title,groups.get("wild")),{hunter:snapshot.wilds,bosses:snapshot.bosses,language});
 if(snapshot?.wilds?.book&&groups.has("wild"))renderLootList(doc,sectionDisclosure(root,"loot",lootWords(language).title,groups.get("wild")),{level:snapshot.character.level,language});
 const recipes=actions.filter(a=>a.kind==="craft"&&a.craft);
 if(recipes.length)renderCraftCards(groups.get("craft")??fragment,recipes,{language,made:made?r.templateId:undefined,locked:!!(state.busy||state.pending||state.refreshRequired),
  run:async a=>{try{await session.execute("craft",...a.args);}catch(e){onError(e);}}});
 for(const action of actions){
  if(recipes.includes(action))continue;
  if(!["training","hunt","boss","potion","forge","craft","daily"].includes(action.kind)||!Array.isArray(action.args))throw Error("invalid_action");
  if(action.kind==="hunt"){
   button(action.label,!!(state.busy||state.pending||state.refreshRequired||action.disabled),
    ()=>session.execute("hunt",action.args[0]+":4:1"),groups.get(action.group??"hunt"),"",usesSectionDisclosures(root)?foeArt(action.args[0]):null);
   continue;
  }
  button(action.label,!!(state.busy||state.pending||state.refreshRequired||action.disabled),()=>session.execute(action.kind,...action.args),groups.get(action.kind));
 }
 if(snapshot&&!state.refreshRequired&&!state.pending&&typeof session?.refresh==="function"){
  // Everything refreshes by itself; the spare key waits in the settings.
  button(t.refresh,!!state.busy,onRefresh,undefined,"refresh-spare");
 }
 root.replaceChildren(fragment);
}
