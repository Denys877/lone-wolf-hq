import {renderInventory} from "./inventory-view.mjs";
export function renderServerInventory(root,snapshot,language="ru"){
 if(!snapshot?.character||!snapshot?.inventory){root.replaceChildren();root.hidden=true;return false;}
 renderInventory(root,{inventory:snapshot.inventory,language,busy:true});
 root.hidden=false;
 return true;
}
