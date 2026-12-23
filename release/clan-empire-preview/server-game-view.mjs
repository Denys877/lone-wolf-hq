import {watchProgress} from "./watch-progress.mjs";
import {renderServerShop} from "./server-shop-view.mjs";
import {forestActions} from "./forest-actions.mjs";
import {createV04Session} from "./v04-session.mjs";
import {renderServerCharacter} from "./server-character-view.mjs";
import {renderServerInventory} from "./server-inventory-view.mjs";
import {renderV04ActionPanel} from "./v04-action-panel.mjs";
export function mountServerGame({doc,entry,storage,inventoryRoot,actionRoot,language="ru",getActions=()=>[],onError=()=>{}}){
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
  if(error?.message==="authentication_required"){
   snapshot=null;
   state={...state,error:"authentication_required",refreshRequired:true};
   draw();
  }else onError(error);
 }
 async function loadCatalog(){if(!shopRoot||!entry.shop)return;try{const data=await entry.shop.catalog();if(!closed&&entry.hasSession()&&entry.getState().character?.gameId===gameId){catalog=data;draw();}}catch(e){report(e);}}
 function draw(){
  if(closed||!session)return;
  renderServerCharacter(doc,snapshot,language);
  renderServerInventory(inventoryRoot,snapshot,language,{
   busy:!snapshot||state.busy||!!state.pending||state.refreshRequired,
   onChange:(id,action)=>session.changeEquipment(id,action).catch(report)
  });
  if(shopRoot)renderServerShop(shopRoot,{snapshot,catalog,session,state,language,category,onCategory:value=>{category=value;draw();},onError:report});
  renderV04ActionPanel(actionRoot,{session,state,snapshot,language,onError:report,actions:snapshot?[...forestActions(snapshot,language),...(entry.training?[{kind:"training",args:[],label:({ru:"Тренировка · 5 энергии",uk:"Тренування · 5 енергії",en:"Training · 5 energy"})[language],disabled:snapshot.character.energy<5}]:[]),...getActions(snapshot,language)]:[]});
 }
 let watcher;
 session=createV04Session({entry,storage,onSnapshot:value=>{snapshot=value;draw();},onState:value=>{state=value;draw();watcher?.resume();}});
 state=session.getState();draw();
 async function refresh(){
  if(closed)return;
  await session.refresh();
  if(!closed&&!catalog)await loadCatalog();
 }
 watcher=watchProgress({doc,gameId,storage,busy:()=>state.busy,refresh,onError:report});
 return Object.freeze({
  refresh,
  setLanguage(value){if(!["ru","uk","en"].includes(value))throw Error("invalid_language");language=value;draw();},
  close(){if(closed)return;closed=true;watcher.close();session.close();snapshot=null;renderServerCharacter(doc,null,language);renderServerInventory(inventoryRoot,null,language);actionRoot.replaceChildren();if(shopRoot){shopRoot.hidden=true;shopRoot.replaceChildren();}}
 });
}
