import {catalog} from "./preview-catalog.mjs";
import {changeBalance} from "./demo-rules/economy.mjs";
export function salePrice(id){const p=catalog.find(i=>i.templateId===id);return p?Math.floor(p.gold/4):null;}
export function sellDemo(state,id){const item=state.items.find(i=>i.id===id);const gold=item&&!item.equipped?salePrice(item.templateId):null;if(gold===null)throw Error("sale_unavailable");return {...state,items:state.items.filter(i=>i.id!==id),wallet:changeBalance(state.wallet,{gold,crystals:0})};}
