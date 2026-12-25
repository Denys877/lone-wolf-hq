import {watchProgress} from "./watch-progress.mjs";
import {renderServerShop} from "./server-shop-view.mjs";
import {forestActions} from "./forest-actions.mjs";
import {createV04Session} from "./v04-session.mjs";
import {renderServerCharacter} from "./server-character-view.mjs";
import {renderServerInventory} from "./server-inventory-view.mjs";
import {renderV04ActionPanel} from "./v04-action-panel.mjs";
export function mountServerGame({doc,entry,storage,inventoryRoot,actionRoot,language="ru",getActions=()=>[],onError=()=>{}}){
 const remaining=()=>entry.retryAfterSeconds?.()??0;
 let wakeup=null;
 let snapshot=null,closed=false,session,state,catalog=null,category="all";
 const shopRoot=doc.getElementById("shop-panel");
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
 async function loadCatalog(){if(!shopRoot||!entry.shop)return;try{const data=await entry.shop.catalog();if(!closed&&entry.hasSession()&&entry.getState().character?.gameId===gameId){catalog=data;draw();}}catch(e){report(e);}}
 function draw(){
  if(closed||!session)return;
  const wait=remaining();
  clearTimeout(wakeup);
  if(wait>0)wakeup=setTimeout(draw,wait*1000);
  const display=wait>0?{...state,wait,refreshRequired:true}:state;
  renderServerCharacter(doc,snapshot,language);
  renderServerInventory(inventoryRoot,snapshot,language,{catalog,
   busy:!snapshot||display.busy||!!display.pending||display.refreshRequired,
   onChange:(id,action)=>session.changeEquipment(id,action).catch(report)
  });
  if(shopRoot)renderServerShop(shopRoot,{snapshot,catalog,session,state:display,language,category,onCategory:value=>{category=value;draw();},onError:report});
  renderV04ActionPanel(actionRoot,{session,state:display,onRefresh:manualRefresh,snapshot,language,onError:report,actions:snapshot?[...forestActions(snapshot,language),...(entry.training?[{kind:"training",args:[],label:({ru:"Тренировка · 5 энергии",uk:"Тренування · 5 енергії",en:"Training · 5 energy"})[language],disabled:snapshot.character.energy<5}]:[]),...getActions(snapshot,language)]:[]});
 }
 let watcher;
 session=createV04Session({entry,storage,onEquipmentSettled:()=>watcher?.notifyEquipment(),onSnapshot:value=>{snapshot=value;draw();},onState:value=>{state=value;draw();watcher?.resume();}});
 state=session.getState();draw();
 async function manualRefresh(){
  if(closed||state.busy||remaining()>0)return;
  const previous=snapshot;
  await session.refresh();
  if(closed||!snapshot||snapshot===previous||state.busy||state.error||remaining()>0)return;
  const updated=snapshot;
  await loadCatalog();
  if(closed||snapshot!==updated||state.busy||state.error||state.pending||remaining()>0)return;
  const message=doc.createElement("p");
  message.setAttribute("role","status");
  message.textContent=({ru:"Данные персонажа обновлены",uk:"Дані персонажа оновлено",en:"Character data updated"})[language]+" · "+new Date().toLocaleTimeString(language);
  actionRoot.append(message);
 }
 async function refresh(){
  if(closed||remaining()>0)return;
  await session.refresh();
  if(!closed&&snapshot&&!catalog&&!remaining())await loadCatalog();
 }
 watcher=watchProgress({doc,gameId,storage,busy:()=>state.busy,refresh,onError:report});
 return Object.freeze({
  refresh,
  setLanguage(value){if(!["ru","uk","en"].includes(value))throw Error("invalid_language");language=value;draw();},
  close(){if(closed)return;closed=true;clearTimeout(wakeup);watcher.close();session.close();snapshot=null;renderServerCharacter(doc,null,language);renderServerInventory(inventoryRoot,null,language);actionRoot.replaceChildren();if(shopRoot){shopRoot.hidden=true;shopRoot.replaceChildren();}}
 });
}
