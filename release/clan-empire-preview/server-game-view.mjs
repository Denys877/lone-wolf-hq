import {mountAlarm,mountHerald} from "./alarm-view.mjs";
import {localReset} from "./local-time.mjs";
import {watchProgress} from "./watch-progress.mjs";
import {renderServerShop} from "./server-shop-view.mjs";
import {renderHeroServices} from "./services.mjs";
import {renderPaths} from "./paths-view.mjs";
import {forestActions} from "./forest-actions.mjs";
import {guideSteps,renderGuide} from "./guide-view.mjs";
import {renderQuestBoard} from "./quest-view.mjs";
import {clanError,mountClan} from "./clan-view.mjs";
import {mountInvites} from "./invite-panel.mjs";
import {mountPlayers} from "./players-panel.mjs";
import {mountWorld} from "./map-door.mjs";
import {mountHome,showView} from "./home-scene.mjs";
import {renderLair} from "./lair-screen.mjs";
import {onCampTime} from "./camp-time.mjs";
import {bossActions} from "./boss-actions.mjs";
import {getText,loadText} from "./wilds/text.mjs";
import {createV04Session} from "./v04-session.mjs";
import {renderMend} from "./character.mjs";
import {renderServerCharacter} from "./server-character-view.mjs";
import {itemName,setName} from "./item-names.mjs";
import {shownGear} from "./wolf-gear.mjs";
import {SET_CATALOG} from "./set-world.mjs";
import {ITEM_LEVELS} from "./inventory-view.mjs";
import {renderServerInventory} from "./server-inventory-view.mjs";
import {renderV04ActionPanel} from "./v04-action-panel.mjs";
import {CHEST,HASTE_SIGN,WEEK,dustText} from "./dust-world.mjs";
import {lootText} from "./army-view.mjs";
import {words as lairWords} from "./lair-view.mjs";
const dailyGold=[10,15,20,25,30,40,60];
const dailyText={
 ru:["Ежедневный вход","День","Сегодня получено","Награда за сегодня","Новый день в {t}. Пропустишь день, и серия начнётся сначала.","день","Забрать","Сначала закончи бой."],
 uk:["Щоденний вхід","День","Сьогодні отримано","Нагорода за сьогодні","Новий день о {t}. Пропустиш день, і серія почнеться спочатку.","день","Забрати","Спершу закінчи бій."],
 en:["Daily check-in","Day","Claimed today","Today's reward","New day at {t}. Miss a day and the streak starts over.","day","Claim","Finish the fight first."],
 ar:["هدية كل يوم","اليوم","أُخذت هدية اليوم","مكافأة اليوم","يبدأ اليوم الجديد عند {t}. إن فاتك يوم بدأ العد من جديد.","أيام","أخذ","أنهِ القتال أولًا."],
 zh:["每日签到","天数","今天已领取","今天的奖励","新的一天从{t}开始。漏一天就从头开始。","天","领取","请先结束战斗。"],
 fr:["Présence du jour","Jour","Déjà reçu aujourd’hui","Cadeau d’aujourd’hui","Nouveau jour à {t}. Si tu manques un jour, la série recommence.","jour","Prendre","Termine d’abord le combat."]
};
const giftWords={
 ru:{chest:"Сундук стаи",open:"Открыть",next:"Следующий сундук",best:"Четвёртый сундук за день самый богатый",got:"Получено",lair:"Сундук и подарки ждут в логове: сначала построй его.",take:"Забрать подарок дня"},
 uk:{chest:"Скриня зграї",open:"Відкрити",next:"Наступна скриня",best:"Четверта скриня за день найбагатша",got:"Отримано",lair:"Скриня й подарунки чекають у лігві: спершу збудуй його.",take:"Забрати подарунок дня"},
 en:{chest:"Pack chest",open:"Open",next:"Next chest",best:"The fourth chest of a day is the richest",got:"Received",lair:"The chest and the gifts wait in the lair: build it first.",take:"Take the gift of the day"},
 ar:{chest:"صندوق القطيع",open:"فتح",next:"الصندوق التالي",best:"الصندوق الرابع هو الأغنى في اليوم",got:"وصلك",lair:"الصندوق والهدايا تنتظرك في العرين: أسسه أولًا.",take:"خذ هدية اليوم"},
 zh:{chest:"狼群宝箱",open:"打开",next:"下一个宝箱",best:"每天第四个宝箱最丰厚",got:"已收到",lair:"宝箱和礼物在巢穴里等你：先把它建好。",take:"领取今天的礼物"},
 fr:{chest:"Coffre de la meute",open:"Ouvrir",next:"Prochain coffre",best:"Le quatrième coffre du jour est le plus riche",got:"Reçu",lair:"Le coffre et les cadeaux attendent au repaire : bâtis-le d’abord.",take:"Prendre le cadeau du jour"}
};
export const giftText=(gifts,language)=>gifts.flatMap(g=>[lootText({gold:g.gold??0,wood:g.wood??0,materials:g.materials??{}},language,true),dustText(g.dust,lairWords[language]??lairWords.ru),g.haste?HASTE_SIGN[g.haste]+" ×1":""]).filter(Boolean).join(" · ");
const weekSign=g=>g.materials?.essence?"💎":g.dust?"🌙":g.haste?HASTE_SIGN[g.haste]:g.materials.ore?"⛏️":"🦴";
export function dailyProgress({utcDay,lastClaim}){
 const age=lastClaim?(Date.parse(utcDay)-Date.parse(lastClaim.day))/86400000:Infinity;
 const claimed=age===0;
 const completed=claimed?lastClaim.step:age===1?lastClaim.step%7:0;
 return {claimed,completed,day:claimed?completed:completed+1};
}
// claim: {disabled,fighting,run} adds the button; without it the calendar only shows.
export function renderDailyCalendar(root,daily,language,claim){
 if(!root)return;
 root.hidden=!daily;
 root.replaceChildren();
 if(!daily)return;
 const t=dailyText[language]??dailyText.ru;
 const {claimed,completed,day}=dailyProgress(daily);
 function add(parent,tag,text){
  const node=root.ownerDocument.createElement(tag);
  node.textContent=text;
  parent.append(node);
  return node;
 }
 const g=claim?.lair?.gifts,w=giftWords[language]??giftWords.ru,shut=claim?.disabled||claim?.fighting;
 const press=(text,run,off)=>{const b=add(root,"button",text);b.type="button";b.className="daily-claim";b.disabled=!!off;b.onclick=()=>{if(b.disabled)return;b.disabled=true;void run();};};
 if(g){
  const top=add(root,"div",""),ready=g.next<=claim.now;
  add(top,"strong","🎁 "+w.chest);add(top,"span",g.n+" / "+CHEST.day);
  if(claim.got)add(root,"p","✓ "+w.got+": "+giftText(claim.got,language)).setAttribute("role","status");
  if(ready)press("🎁 "+w.open,()=>claim.act("chest:"+g.at),shut);
  else add(root,"p","⏳ "+w.next+": "+new Date(g.next).toLocaleTimeString(language,{hour:"2-digit",minute:"2-digit"}));
  add(root,"small",w.best);
 }else if(claim?.lair?.founded===false)add(root,"p",w.lair);
 const heading=add(root,"div","");
 add(heading,"strong",t[0]);
 add(heading,"span",t[1]+" "+day+" / 7");
 const list=add(root,"ol","");
 dailyGold.forEach((amount,i)=>{
  const cell=add(list,"li","");
  cell.className=i<completed?"checked":i+1===day?"today":"";
  if(i+1===day)cell.setAttribute("aria-current","date");
  add(cell,"span",i<completed?"✓":String(i+1));
  add(cell,"b",String(amount));
  if(g)add(cell,"span",weekSign(WEEK[i]));
 });
 const reward=add(root,"p",(claimed?"✓ "+t[2]:t[3])+" · "+dailyGold[day-1]+" 🪙");
 add(reward,"strong",day===7?" + 10 💎":" · "+t[1]+" 7 +10 💎");
 if(g)add(root,"p",giftText([{...WEEK[day-1],gold:claim.level*day}],language));
 if(g&&claimed&&!g.week)press("🎁 "+w.take,claim.week,shut);
 if(claim&&!claimed){
  const b=add(root,"button","🎁 "+t[6]+" · "+dailyGold[day-1]+" 🪙"+(day===7?" + 10 💎":""));
  b.type="button";b.className="daily-claim";b.disabled=claim.disabled||claim.fighting;
  b.onclick=()=>{if(b.disabled)return;b.disabled=true;void claim.run();};
  if(claim.fighting)add(root,"p",t[7]);
 }
 add(root,"small",t[4].replace("{t}",localReset(language)));
}

export function mountServerGame({doc,entry,storage,inventoryRoot,actionRoot,language="ru",getActions=()=>[],onError=()=>{}}){
 const remaining=()=>entry.retryAfterSeconds?.()??0;
 let wakeup=null;
 let snapshot=null,closed=false,session,state,catalog=null,category="all";
 const calendar=doc.getElementById("daily-calendar");
 const shopRoot=doc.getElementById("shop-panel");
 const questRoot=doc.getElementById("quest-panel");
 const guideRoot=doc.getElementById("guide-panel");
 const lairRoot=doc.getElementById("lair-panel");
 let hall=null,hallWanted=false;
 // The hall of the leader comes with the first look at the hero.
 const openHall=()=>{
  if(hallWanted||closed||doc.body.dataset.view!=="hero")return;
  hallWanted=true;
  import("./hero-hall.mjs").then(({mountHall})=>{if(closed)return;hall=mountHall({doc,layout:doc.getElementById("equipment-layout"),panel:doc.getElementById("character-panel"),onLook:()=>draw()});drawHall();}).catch(()=>{hallWanted=false;});
 };
 // The wolves led by the server: the page comes only for an owner, with the first look at the settings.
 let pack=null,packWanted=false;
 const openPack=()=>{
  if(packWanted||closed||snapshot?.admin!==true||doc.body?.dataset?.view!=="settings")return;
  packWanted=true;
  import("./npc-panel.mjs").then(({mountNpcPanel})=>{if(closed)return;pack=mountNpcPanel({doc,ask:entry.v04?.npc,onError:report});pack?.render({language});}).catch(()=>{packWanted=false;});
 };
 // A thing on the wolf without wearing it: only the picture changes, nothing is sent.
 let trial=null;
 const dressed=()=>{
  const items=snapshot?.inventory?.items;
  if(trial?.set&&items)return {...snapshot,inventory:{...snapshot.inventory,items:[...items.filter(i=>!i.equipped||i.slot==="artifact"),...SET_CATALOG.filter(i=>i.set===trial.set).map(i=>({id:i.id,templateId:i.id,slot:i.slot,rarity:i.rarity,equipped:true,upgrade:0}))]}};
  const one=trial&&items?.find(i=>i.id===trial);
  if(!one||one.equipped){trial=null;return snapshot;}
  return {...snapshot,inventory:{...snapshot.inventory,items:[...items.filter(i=>i.id!==one.id&&!(i.equipped&&i.slot===one.slot)),{...one,equipped:true}]}};
 };
 const drawHall=()=>{
  // What is put out of sight is still worn; a thing on trial is always seen.
  const all=dressed(),look=trial||!all?.inventory?all:{...all,inventory:{...all.inventory,items:shownGear(all.inventory.items,doc.defaultView)}},one=trial&&snapshot.inventory.items.find(i=>i.id===trial);
  renderServerCharacter(doc,look,language,!state?.error&&!state?.refreshRequired,clock());
  hall?.render({snapshot:look,language,trial:trial?.set?{name:setName(trial.set,language),end:()=>{trial=null;drawHall();}}:one?{name:itemName(one.templateId,language),wear:ITEM_LEVELS[one.rarity]<=snapshot.character.level&&!state.busy&&!state.pending&&!state.refreshRequired?()=>{session.changeEquipment(one.id,"equip").catch(report);}:null,end:()=>{trial=null;drawHall();}}:null});
 };
 const tryOn=item=>{trial=item.set?{set:item.set}:item.id;if(doc.body.dataset.view!=="hero")showView(doc,"hero");drawHall();doc.defaultView.scrollTo?.(0,0);doc.querySelector(".hall-trial")?.scrollIntoView({block:"nearest"});};
 // The forge comes with the first look at it, from the camp or from the card of a thing.
 let forge=null,forging=null;
 const forgeLook=()=>({snapshot,language,busy:!!(state.busy||state.pending||state.refreshRequired),now:clock});
 const loadForge=()=>forge?Promise.resolve(forge):forging??=import("./forge-view.mjs").then(({mountForge})=>forge=mountForge(doc,{redraw:draw,tryAll:set=>tryOn({set}),
  craft:id=>session.execute("craft",id).catch(report),
  order:async text=>{
   try{
    await session.execute("forge",text);const why=state.error;
    if(!closed&&!state.pending&&["upgrade_unavailable","insufficient_gold","insufficient_materials"].includes(why)){await session.refresh();return why;}
   }catch(e){report(e);}
   return null;
  }})).catch(e=>{forging=null;report(e);return null;});
 const showForge=place=>{if(doc.body.dataset.view!=="craft")return;if(forge)forge.render(place,forgeLook());else void loadForge().then(f=>{if(f&&!closed)draw();});};
 const openForge=(kind,id)=>void loadForge().then(f=>{if(!f||closed||!snapshot)return;f.render(null,forgeLook());f.open(kind,id);});
 const onView=()=>{if(doc.body.dataset.view==="craft"&&snapshot?.forge)draw();if(trial&&doc.body.dataset.view!=="hero"){trial=null;drawHall();}openHall();openPack();};
 doc.addEventListener?.("clan-view",onView);
 const home=mountHome({doc,readFire:entry.v04?.fire,act:command=>session.execute("hunt",command).catch(report)});
 // A refused clan command or invitation reward changes nothing, so the game stays on the screen:
 // fresh data are read at once and the window only tells the reason.
 async function order(command){
  await session.execute("lair",command);
  const why=state.error;
  if(command.startsWith("pack-")&&["reward_limit","lair_unavailable"].includes(why)&&!closed&&!state.pending){await session.refresh();return why;}
  if(command.startsWith("path")&&why==="lair_unavailable"&&!closed&&!state.pending){await session.refresh();return why;}
  if(command.startsWith("lock:")&&why==="lair_unavailable"&&!closed&&!state.pending){await session.refresh();return why;}
  if(/^(settle|march:)/.test(command)&&["place_taken","district_full"].includes(why)&&!closed&&!state.pending){await session.refresh();return why;}
  if(/^(buy|haste|chest|week):/.test(command)&&["lair_unavailable","already_full","insufficient_crystals"].includes(why)&&!closed&&!state.pending){await session.refresh();return why;}
  if(command.startsWith("market-")&&["lot_gone","trade_limit","lair_unavailable","insufficient_gold","insufficient_materials"].includes(why)&&!closed&&!state.pending){await session.refresh();return why;}
  if((command.startsWith("strike:")&&why==="lair_unavailable"||command.startsWith("move:")&&["lair_unavailable","cell_taken","insufficient_crystals"].includes(why))&&!closed&&!state.pending){await session.refresh();return why;}
  if(command.startsWith("fort-")&&["lair_unavailable","insufficient_energy"].includes(why)&&!closed&&!state.pending){await session.refresh();return why;}
  if(command.startsWith("guard")&&["lair_unavailable","clan_full"].includes(why)&&!closed&&!state.pending){await session.refresh();return why;}
  if(closed||!command.startsWith("clan-")||state.pending||!clanError(why,language))return null;
  await session.refresh();return why;
 }
 // The same for another name or look: the form stays open and says why.
 async function heroOrder(command){
  try{
   await session.execute("hunt",command);const why=state.error;
   if(closed||state.pending||!["name_rejected","hunt_unavailable"].includes(why))return null;
   await session.refresh();return why;
  }catch(e){report(e);return null;}
 }
 // Telegram opens its own links; older clients do it themselves.
 function openLink(url){
  const app=doc.defaultView?.Telegram?.WebApp;
  if(typeof app?.openTelegramLink==="function")try{app.openTelegramLink(url);return;}catch{/* fall through to the browser */}
  doc.defaultView?.open?.(url,"_blank","noopener");
 }
 const map=home?mountWorld({doc,read:entry.v04?.map,act:order,fresh:()=>{if(!state.busy&&!state.pending&&!state.refreshRequired)refresh().catch(report);},onError:report,share:text=>openLink("https://t.me/share/url?url="+encodeURIComponent("https://t.me/LoneWolfClanEmpireTestBot?startapp")+"&text="+encodeURIComponent(text)),open:id=>{
  const spot=["barracks","wall"].includes(id);showView(doc,spot?"lair":id);
  if(spot)doc.querySelector(".lair-spot-"+id+'[aria-expanded="false"]')?.click();
 }}):null;
 const players=home?mountPlayers({doc,read:entry.v04?.players,friend:entry.v04?.friend,yard:entry.v04?.yard,onError:report,open:id=>showView(doc,id),look:p=>map?.look(p),onReady:on=>home.setPlayers(on)}):null;
 const invites=home?mountInvites({doc,read:entry.v04?.invites,answer:entry.v04?.inviter,act:order,onError:report,onNews:news=>home.setPack(news)}):null;
 const alarm=home?mountAlarm({doc,act:order,onError:report}):null,herald=home?mountHerald({doc,act:order,onError:report}):null;
 const clan=home?mountClan({doc,read:entry.v04?.clan,act:order,onError:report,onNews:news=>home.setClan(news),openLink}):null;
 // The yard of the hall changes its light together with the camp.
 const deaf=onCampTime(()=>{if(!closed&&snapshot)draw();});
 let energyTimer=null,retryEnergyAt=0;
 function tickEnergy(){
  if(closed||doc.hidden||!snapshot)return;
  home?.energyTime?.(clock());renderMend(doc,snapshot,language,clock());
  const c=snapshot.character;
  if(c.nextEnergyInMs===null||clock()<c.serverTime+c.nextEnergyInMs||state.busy||state.pending||state.refreshRequired||state.error||remaining()||Date.now()<retryEnergyAt)return;
  retryEnergyAt=Date.now()+30000;
  session.refresh().catch(report);
 }
 function planEnergy(){
  clearInterval(energyTimer);
  if(home&&(snapshot?.character.fullEnergyInMs>0||snapshot?.wilds?.mend>0))energyTimer=setInterval(tickEnergy,1000);
 }
 let receivedAt=0,lairTimer=null;const dueSeen=new Set();
 const gameId=entry.getState().character.gameId;
 // Access to the Storage object itself may throw in restricted WebViews.
 // Retry the getter on subsequent reads. Never substitute volatile storage.
 if(storage===undefined){
  try{storage=doc.defaultView.localStorage;}catch{}
  storage??={
   matches:area=>area===doc.defaultView.localStorage,
   getItem:key=>doc.defaultView.localStorage.getItem(key),
   setItem:(key,value)=>doc.defaultView.localStorage.setItem(key,value),
   removeItem:key=>doc.defaultView.localStorage.removeItem(key)
  };
 }
 function report(error){
  if(closed)return;
  if(error?.message==="rate_limited"){
   state={...state,error:"rate_limited",refreshRequired:true};
   draw();
  }else if(error?.message==="authentication_required"){
   snapshot=null;
   state={...state,error:"authentication_required",refreshRequired:true};
   draw();
  }else onError(error);
 }
 async function loadCatalog(){if(!shopRoot||!entry.shop)return;try{const data=await entry.shop.catalog();if(!closed&&entry.hasSession()&&entry.getState().character?.gameId===gameId){catalog=data;draw();}}catch(e){if(!home||e?.message!=="service_unavailable")report(e);/* Read in the background: the next refresh asks again. */}}
 function draw(){
  if(closed||!session)return;
  const wait=remaining();
  clearTimeout(wakeup);
  if(wait>0)wakeup=setTimeout(draw,wait*1000);
  // Stories load once per language, only for accounts that can hunt in the wild.
  if(snapshot?.wilds&&!getText(language))loadText(language).then(draw).catch(()=>{});
  const display=wait>0?{...state,wait,refreshRequired:true}:state;
  // With the home screen the player opens the gift; it is not taken silently.
  renderDailyCalendar(calendar,snapshot?.daily,language,home?{run:claimDaily,week:takeWeek,act:order,lair:snapshot?.lair,level:snapshot?.character?.level,now:clock(),got:/^(chest|week):/.test(display.result?.command??"")?display.result.gifts:null,fighting:!!(display.result?.ongoing||display.result?.scouting),
   disabled:!!(display.busy||display.pending||display.refreshRequired)}:undefined);
  renderGuide(guideRoot,snapshot,language);
  renderQuestBoard(questRoot,snapshot?.quests,language,snapshot?.wilds?.quests===true?{run:claimQuest,dust:!!(snapshot?.lair?.founded&&snapshot.lair.dust),fighting:!!(display.result?.ongoing||display.result?.scouting),
   disabled:!!(display.busy||display.pending||display.refreshRequired)}:null);
  // Not yet here is not the same as failed.
  renderHeroServices(doc.getElementById("hero-services"),{snapshot,state:display,language,run:heroOrder});
  drawHall();
  renderPaths(doc.getElementById("wolf-paths"),{snapshot,state:display,language,now:clock(),act:order,onError:report});
  renderServerInventory(inventoryRoot,snapshot,language,{catalog,now:clock(),
   busy:!snapshot||display.busy||!!display.pending||display.refreshRequired,
   onChange:(id,action)=>session.changeEquipment(id,action).catch(report),
   onLock:command=>order(command).catch(report),...(home?{onTry:tryOn,onForge:openForge}:{}),
   onPotion:(id,action)=>session.execute("potion",id,action),onError:report,result:display.result,
   ...(home?{onEat:id=>session.execute("hunt","wild:flame:e"+id)}:{}),potionBusy:!!(display.result?.ongoing||snapshot?.wilds?.run)
  });
  if(shopRoot)renderServerShop(shopRoot,{snapshot,catalog,session,state:display,language,category,onCategory:value=>{category=value;draw();},onHero:home?heroOrder:undefined,onMove:()=>map?.choose(),onBuy:home?order:undefined,now:clock(),onError:report});
  drawLair(display);
  renderV04ActionPanel(actionRoot,{session,state:display,onRefresh:manualRefresh,snapshot,language,onError:report,...(home?{onForge:showForge}:{}),actions:snapshot?[...forestActions(snapshot,language),...bossActions(snapshot,language),...(entry.training?[{kind:"training",args:[],label:({ru:"Тренировка · 5 энергии",uk:"Тренування · 5 енергії",en:"Training · 5 energy",ar:"تدريب · 5 طاقة",zh:"训练 · 5体力",fr:"Entraînement · 5 d’énergie"})[language],disabled:snapshot.character.energy<5}]:[]),...getActions(snapshot,language).filter(a=>a.kind!=="daily"||!calendar||!snapshot.daily||!dailyProgress(snapshot.daily).claimed&&!home)]:[]});
  // Its card may be open while another section is on the screen.
  if(snapshot)forge?.render(null,forgeLook());
  const raids=map?.news(snapshot?.lair,clock(),language);
  home?.render({snapshot,state:display,...raids,language,claimed:!snapshot?.daily||dailyProgress(snapshot.daily).claimed,steps:snapshot?guideSteps(snapshot):[],now:snapshot?snapshot.character.serverTime+Date.now()-receivedAt:0,
   message:actionRoot.querySelector('[role="status"]')?.textContent??"",onRetry:()=>session.retry().catch(report),onRefresh:()=>manualRefresh().catch(report)});
  alarm?.render({snapshot,state:display,language});herald?.render({snapshot,state:display,language});
  clan?.render({snapshot,state:display,language});
  players?.render({snapshot,language});
  invites?.render({snapshot,state:display,language});
  openPack();pack?.render({language});
  map?.render({snapshot,state:display,language,now:clock});
 }
 const clock=()=>snapshot?snapshot.character.serverTime+Date.now()-receivedAt:0;
 // The gold of the day first, then the gift of the lair for the same day; if the second
 // one does not arrive, its own button stays.
 async function claimDaily(){
  try{await session.execute("daily");if(!closed&&!state.error&&!state.pending&&dailyProgress(snapshot.daily).claimed)await takeWeek();}catch(e){report(e);draw();}
 }
 async function takeWeek(){if(snapshot?.lair?.gifts?.week===false)await order("week:"+Date.parse(snapshot.daily.utcDay)/864e5);}
 // A day or a week may end between the picture and the tap: nothing is paid
 // then, and the fresh count shows why.
 async function claimQuest(id){
  try{
   await session.execute("quest",id);
   if(!closed&&!state.pending&&["quest_incomplete","quests_unavailable"].includes(state.error))await session.refresh();
  }catch(e){report(e);draw();}
 }
 // The server clock, advanced locally between reads. Whatever has just
 // finished asks for fresh data once; everything else waits for the player.
 function drawLair(view=state){
  const now=snapshot?snapshot.character.serverTime+Date.now()-receivedAt:0;
  renderLair(lairRoot,{onClan:home?()=>showView(doc,"clan"):undefined,onBuy:home?order:undefined,onMarket:home?entry.v04?.market:undefined,snapshot,session,state:view,now,language,onError:report});
  const live=!closed&&!!lairRoot&&snapshot?.lair?.founded===true;
  if(live&&!lairTimer)lairTimer=setInterval(()=>{if(!state.busy)tickLair();},15000);
  if(!live){clearInterval(lairTimer);lairTimer=null;}
 }
 function tickLair(){
  const l=snapshot?.lair,end=[l?.build?.end,l?.second?.end,l?.army?.train?.end,l?.army?.march?.end,l?.army?.strike?.end,l?.army?.boss?.end,...(l?.army?.parts??[]).map(k=>k.end),...(l?.map?.threats??[]).map(x=>x.there),snapshot?.forge?.until,l?.army?.healAt,l?.gifts?.next].filter(n=>n&&!dueSeen.has(n)).sort((a,b)=>a-b)[0];
  if(end&&end<=snapshot.character.serverTime+Date.now()-receivedAt&&!state.pending&&!state.refreshRequired&&!remaining()&&!doc.hidden){
   dueSeen.add(end);refresh().catch(report);return;
  }
  // Focus survives a redraw; a finger already on a button must too.
  if(!lairRoot.querySelector("button:active"))drawLair(remaining()>0?{...state,refreshRequired:true}:state);
 }
 let watcher;
 session=createV04Session({entry,storage,onEquipmentSettled:()=>watcher?.notifyEquipment(),onSnapshot:value=>{snapshot=value;receivedAt=Date.now();draw();planEnergy();},onState:value=>{state=value;draw();watcher?.resume();}});
 state=session.getState();draw();
 async function checkIn(){
  if(closed||home||!calendar||!snapshot?.daily||dailyProgress(snapshot.daily).claimed||
     remaining()>0||state.busy||state.pending||state.refreshRequired||state.error||
     state.result?.ongoing||state.result?.scouting||!getActions(snapshot,language).some(a=>a.kind==="daily"))return;
  // Never replay pending mutations automatically. A fresh claim uses the
  // same per-account journal and lock as the manual fallback.
  try{await session.execute("daily");}catch(e){report(e);}
 }
 async function manualRefresh(){
  if(closed||state.busy||remaining()>0)return;
  const previous=snapshot;
  await session.refresh();
  if(closed||!snapshot||snapshot===previous||state.busy||state.error||remaining()>0)return;
  await checkIn();
  if(closed||!snapshot||state.error||remaining()>0)return;
  const updated=snapshot;
  await loadCatalog();
  if(closed||snapshot!==updated||state.busy||state.error||state.pending||remaining()>0)return;
  const message=doc.createElement("p");
  message.setAttribute("role","status");
  message.textContent=({ru:"Игра обновлена",uk:"Гру оновлено",en:"Game refreshed",ar:"تحدثت اللعبة",zh:"游戏已刷新",fr:"Jeu actualisé"})[language]+" · "+new Date().toLocaleTimeString(language);
  actionRoot.append(message);
 }
 async function refresh(){
  if(closed||remaining()>0)return;
  await session.refresh();
  await checkIn();
  if(!closed&&snapshot&&!catalog&&!remaining())await loadCatalog();
 }
 watcher=watchProgress({doc,gameId,storage,busy:()=>state.busy,refresh,onError:report});
 return Object.freeze({
  refresh,
  loaded:()=>!!snapshot,
  setOnline:count=>home?.setOnline(count),
  setLanguage(value){if(!["ru","uk","en","fr","zh","ar"].includes(value))throw Error("invalid_language");language=value;draw();},
  close(){if(closed)return;closed=true;deaf();clearInterval(energyTimer);clearTimeout(wakeup);watcher.close();session.close();snapshot=null;map?.close();clan?.close();players?.close();invites?.close();home?.close();hall?.close();forge?.close();pack?.close();doc.removeEventListener?.("clan-view",onView);clearInterval(lairTimer);lairTimer=null;renderLair(lairRoot,{snapshot:null});renderDailyCalendar(calendar,null,language);renderGuide(guideRoot,null);renderQuestBoard(questRoot,null);renderServerCharacter(doc,null,language);renderServerInventory(inventoryRoot,null,language);actionRoot.replaceChildren();if(shopRoot){shopRoot.hidden=true;shopRoot.replaceChildren();}}
 });
}
