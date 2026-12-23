import {ITEM_CATALOG} from "./demo-rules/item-catalog.mjs";
import {changeBalance} from "./demo-rules/economy.mjs";
import {catalog as prices} from "./preview-catalog.mjs";
import {itemName} from "./item-names.mjs";
export const MAX_UPGRADE=5;
export function upgradedBonuses(base,rank=0){if(!Number.isInteger(rank)||rank<0||rank>MAX_UPGRADE)throw Error("invalid_upgrade");return Object.fromEntries(Object.entries(base).map(([k,v])=>[k,v+rank*Math.max(1,Math.floor(v/5))]));}
export function upgradeCost(item){const price=prices.find(p=>p.templateId===item.templateId),rank=item.upgrade??0;if(!price||!Number.isInteger(rank)||rank<0||rank>=MAX_UPGRADE)throw Error("upgrade_unavailable");return Math.ceil(price.gold*(rank+1)/2);}
export function upgradeItem(s,id){const item=s.items.find(i=>i.id===id);if(!item)throw Error("item_missing");const cost=upgradeCost(item);return {...s,wallet:changeBalance(s.wallet,{gold:-cost,crystals:0}),items:s.items.map(i=>i.id===id?{...i,upgrade:(i.upgrade??0)+1}:i)};}
const labels={ru:["Личная кузница","Улучшить","Максимум","Нет экипировки"],uk:["Особиста кузня","Покращити","Максимум","Немає спорядження"],en:["Personal forge","Upgrade","Maximum","No equipment"]};
export function renderForge(root,s,lang,onUpgrade){const d=root.ownerDocument,t=labels[lang]??labels.ru,section=d.createElement("section"),h=d.createElement("h2");section.className="home-summary";h.textContent=t[0];section.append(h);if(!s.items.length){const p=d.createElement("p");p.textContent=t[3];section.append(p);}for(const item of s.items){const row=d.createElement("p"),button=d.createElement("button"),rank=item.upgrade??0;row.textContent=(itemName(item.templateId,lang)??item.templateId)+" +"+rank+" ";button.type="button";button.disabled=rank>=MAX_UPGRADE||s.wallet.gold<upgradeCost(item);button.textContent=rank>=MAX_UPGRADE?t[2]:t[1]+" · "+upgradeCost(item)+" 🪙";button.onclick=()=>onUpgrade(item.id);row.append(button);section.append(row);}root.append(section);}
