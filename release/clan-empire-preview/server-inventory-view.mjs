import {renderInventory} from "./inventory-view.mjs";
export function renderServerInventory(root,snapshot,language="ru",{busy=false,onChange}={}){
 if(!snapshot?.character||!snapshot?.inventory){root.replaceChildren();root.hidden=true;return false;}
 renderInventory(root,{inventory:snapshot.inventory,language,busy:busy||typeof onChange!=="function",onChange});
 root.hidden=false;
 return true;
}
