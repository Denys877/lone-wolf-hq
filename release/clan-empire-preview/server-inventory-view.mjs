import {renderInventory} from "./inventory-view.mjs";
export function renderServerInventory(root,snapshot,language="ru",{busy=false,onChange,catalog}={}){
 if(!snapshot?.character||!snapshot?.inventory){root.replaceChildren();root.hidden=true;return false;}
 renderInventory(root,{inventory:snapshot.inventory,language,busy:busy||typeof onChange!=="function",onChange,
  salePrice:catalog?(id=>catalog.find(row=>row.templateId===id)?.saleGold??null):undefined,
  onSell:typeof onChange==="function"?id=>onChange(id,"sell"):undefined});
 root.hidden=false;
 return true;
}
