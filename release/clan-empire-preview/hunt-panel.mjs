import {createHuntController} from "./hunt-controller.mjs";
import {renderHuntSelection} from "./hunt-selection.mjs";
import {renderHuntReport} from "./hunt-view.mjs";
// Mount only with an explicitly configured authenticated transport.
export function mountHuntPanel({root,client,language,getCharacter,onResolved=()=>{},onPending=()=>{},newId,pendingStorage=null}){
 if(!root?.ownerDocument||typeof language!=="function"||typeof getCharacter!=="function"||typeof onResolved!=="function")throw Error("invalid_configuration");
 const doc=root.ownerDocument,selection=doc.createElement("div"),report=doc.createElement("div");
 root.replaceChildren(selection,report);
 let disposed=false,lastResult=null;
 const controller=createHuntController({client,newId,pendingStorage,onState:state=>{
 if(disposed)return;
 redraw();
 onPending(!!state.pending||state.busy);
 if(state.result&&state.result!==lastResult){lastResult=state.result;onResolved(state.result);}
 }});
 function redraw(){
 if(disposed)return;
 const character=getCharacter(),state=controller.getState();
 if(!character){selection.replaceChildren();report.replaceChildren();return;}
 renderHuntSelection(selection,{level:character.level,language:language(),state,onAttack:id=>controller.attack(id)});
 renderHuntReport(report,{state,language:language(),onRetry:()=>controller.retry()});
 }
 function dispose(){disposed=true;controller.reset();root.replaceChildren();}
 redraw();
 onPending(!!controller.getState().pending||controller.getState().busy);
 return Object.freeze({redraw,dispose,hasPending:()=>!!controller.getState().pending||controller.getState().busy});
}
