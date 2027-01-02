import {renderMealView,renderPotionView} from "./potion-view.mjs";
import {renderResources} from "./resource-view.mjs";
import {saleOf,stepState} from "./forge-world.mjs";
import {kindOf} from "./set-world.mjs";
import {renderInventory} from "./inventory-view.mjs";
export function renderServerInventory(root,snapshot,language="ru",{busy=false,onChange,catalog,onPotion,onError,potionBusy=false,onEat,onLock,onTry,onForge,result,now}={}){
 if(!snapshot?.character||!snapshot?.inventory){root.replaceChildren();root.hidden=true;return false;}
 renderInventory(root,{inventory:snapshot.inventory,language,busy:busy||typeof onChange!=="function",onChange,
  resources:body=>renderResources(root,body,{snapshot,language,now}),
  level:snapshot.character.level,owner:snapshot.character.gameId,onTry,
  // The forge exists only once the database can keep its work.
  ...(snapshot.forge?{onForge,canUpgrade:item=>stepState(snapshot,item).ready===true}:{}),
  ...(snapshot.forge?.make?{making:snapshot.forge.item}:{}),
  // Locks live with the lair; an older server knows nothing of them.
  ...(snapshot.lair?.locks?{locks:snapshot.lair.locks,onLock}:{}),
  salePrice:catalog?(id=>catalog.find(row=>row.templateId===id)?.saleGold??(catalog.some(row=>row.saleGold)&&kindOf(id)?.set?saleOf(id):null)):undefined,
  onSell:typeof onChange==="function"?id=>onChange(id,"sell"):undefined});
 if(typeof onEat==="function")renderMealView(root,{snapshot,language,busy:busy||potionBusy,result,onEat,onError});
 if(typeof onPotion==="function")renderPotionView(root,{snapshot,mode:"use",language,result,now,busy:busy||potionBusy,onAction:onPotion,onError});
 root.hidden=false;
 return true;
}
