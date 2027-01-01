import {renderPotionView} from "./potion-view.mjs";
import {renderPits} from "./pit-shop.mjs";
import {renderGoods,renderServices} from "./services.mjs";
import {announcePurchase,confirmPurchase,ownedLine} from "./purchase-view.mjs";
import {renderShop} from "./shop-view.mjs";
export function renderServerShop(root,{snapshot,catalog,session,state,language="ru",category="all",onCategory,onHero,onMove,onBuy,now,onError=()=>{}}){
 if(!snapshot||!Array.isArray(catalog)){root.hidden=true;root.replaceChildren();return;}
 root.hidden=false;
 const items=snapshot.inventory.items;
 renderShop(root,{catalog,equippedItems:items,locks:snapshot.lair?.locks,level:snapshot.character.level,gold:snapshot.wallet.gold,bagCount:items.filter(i=>!i.equipped).length,language,category,
 busy:state.busy||!!state.pending||state.refreshRequired,onCategory,
 onSell:async id=>{try{await session.changeEquipment(id,"sell");}catch(e){onError(e);}},
 owned:id=>ownedLine(items,id,language),
 onPurchase:id=>confirmPurchase(root.ownerDocument,{item:catalog.find(r=>r.templateId===id),items,gold:snapshot.wallet.gold,language,
  run:async()=>{try{await session.execute("purchase",id);}catch(e){onError(e);}}})});
 if(!state.busy)announcePurchase(root.ownerDocument,{result:state.result,items,language,wear:async id=>{try{await session.changeEquipment(id,"equip");}catch(e){onError(e);}}});
 const busy=state.busy||!!state.pending||state.refreshRequired;
 if(category!=="sell"&&(onHero||onBuy))renderServices(root,{snapshot,state,language,run:onHero,onMove,onBuy,onError});
 if(category!=="sell"&&onBuy)renderGoods(root,{snapshot,state,language,now,run:onBuy,onError});
 if(category!=="sell"&&snapshot.wilds?.pits)renderPits(root,{view:snapshot.wilds.pits,crystals:snapshot.wallet.crystals,result:state.result,busy,language,act:command=>session.execute("hunt",command).catch(onError)});
 if(category!=="sell")renderPotionView(root,{snapshot,mode:"buy",language,busy:state.busy||!!state.pending||state.refreshRequired||!!state.result?.ongoing,onAction:(id,action)=>session.execute("potion",id,action),onError});
}
