import {createShopController} from "./shop-controller.mjs";
import {readShopSnapshot} from "./shop-snapshot.mjs";
import {renderShop} from "./shop-view.mjs";
// Mount only for an authenticated character. Caller disposes on logout/account switch.
export function mountShopPanel({root,entry,language=()=> "ru",onError=()=>{},onSnapshot=()=>{}}){
 const account=entry.getState().character?.gameId;
 if(!account||!entry.hasSession())throw Error("authentication_required");
 let disposed=false,lastSnapshot=null,lastState=null;
 const active=()=>!disposed&&entry.hasSession()&&entry.getState().phase==="ready"&&entry.getState().character?.gameId===account;
 const guard=()=>{if(!active())throw Error("authentication_required");};
 const client={async catalog(){guard();return entry.shop.catalog();},async purchase(id,requestId){guard();return entry.shop.purchase(id,requestId);}};
 const controller=createShopController({client,refresh:async()=>{guard();const snapshot=await readShopSnapshot(entry);guard();return snapshot;},render(state){
  if(!active())return;
  lastState=state;
  renderShop(root,{catalog:state.catalog,...(state.snapshot??{}),language:language(),category:state.category,busy:state.busy,pending:state.pending,onCategory:v=>{if(active())controller.category(v);},onPurchase:id=>{if(active())void controller.purchase(id);}});
  if(state.error)onError(state.error);else onError(null);
  if(state.snapshot&&!state.busy&&state.snapshot!==lastSnapshot){lastSnapshot=state.snapshot;onSnapshot(state.snapshot);}
 }});
 return Object.freeze({load:()=>{guard();return controller.load();},redraw(){guard();if(lastState)controller.category(lastState.category);},dispose(){disposed=true;root.replaceChildren();}});
}
