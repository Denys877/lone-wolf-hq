// Read-only development tree; shares the authoritative estate catalog and snapshot.
(()=>{"use strict";
const roman=["I","II","III","IV","V"];
const locales={
 ru:{title:"Дерево развития",hint:"Листайте дерево вправо. Нажмите на уровень для просмотра.",current:"Текущий",built:"Построено",future:"Не построено",unknown:"Данные недоступны",cost:"Стоимость улучшения",close:"Закрыть"},
 uk:{title:"Дерево розвитку",hint:"Гортайте дерево праворуч. Натисніть на рівень для перегляду.",current:"Поточний",built:"Збудовано",future:"Не збудовано",unknown:"Дані недоступні",cost:"Вартість покращення",close:"Закрити"},
 en:{title:"Development tree",hint:"Swipe right to explore. Tap a level to view it.",current:"Current",built:"Built",future:"Not built",unknown:"Data unavailable",cost:"Upgrade cost",close:"Close"}
};
let levels=null,costs=[],cells=[],detail=null,selected=null,renderedLang=null;
const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
const language=()=>{const l=document.documentElement.lang.split("-")[0];return l==="ua"?"uk":locales[l]?l:"ru";};
const root=()=>document.getElementById("lw-estate-tree");
const active=()=>document.getElementById("estate-tree")?.classList.contains("active");
function art(slot,name,eager=false){
 const frame=el("span","lw-tree-art");frame.dataset.art="loading";
 const img=el("img");img.alt="";img.loading=eager?"eager":"lazy";img.decoding="async";
 img.onload=()=>{frame.dataset.art="ready";};
 img.onerror=()=>{frame.dataset.art="missing";img.hidden=true;};
 frame.append(img);img.src=eager?slot.artwork:slot.thumbnail;
 return frame;
}
function state(id,n){
 const level=levels?.[id];
 return !Number.isInteger(level)||level<1||level>5?"unknown":n===level?"current":n<level?"built":"future";
}
function updateStatus(){
 const l=locales[language()];
 for(const c of cells){
  const status=state(c.id,c.level);
  c.button.dataset.status=status;c.status.textContent=l[status];
  c.button.setAttribute("aria-label",c.name+" "+roman[c.level-1]+" — "+l[status]);
  if(status==="current")c.button.setAttribute("aria-current","step");else c.button.removeAttribute("aria-current");
 }
 if(selected&&detail&&!detail.hidden){
  const status=state(selected.id,selected.slot.level);
  detail.querySelector(".lw-tree-detail-status").textContent=l[status];
  const price=costs.find(c=>c.building_id===selected.id&&c.target_level===selected.slot.level);
  detail.querySelector(".lw-tree-detail-cost").textContent=levels&&price?l.cost+": "+price.cost.toLocaleString(language()):"";
 }
}
function openDetail(building,slot,name){
 const l=locales[language()];selected={id:building.id,slot};
 const close=el("button","lw-tree-close",l.close);close.type="button";
 close.onclick=()=>{detail.hidden=true;selected=null;};
 detail.replaceChildren(el("h3","",name+" · "+roman[slot.level-1]),art(slot,name,true),el("p","lw-tree-detail-status"),el("p","lw-tree-detail-cost"),close);
 detail.hidden=false;updateStatus();detail.scrollIntoView({block:"nearest"});
}
function build(){
 const host=root(),lang=language(),l=locales[lang];if(!host||!window.LWEstateCatalog)return;
 const scroll=el("div","lw-tree-scroll");scroll.tabIndex=0;scroll.setAttribute("role","region");scroll.setAttribute("aria-label",l.title);
 const matrix=el("div","lw-tree-matrix");
 const head=el("div","lw-tree-row lw-tree-head");head.append(el("span","lw-tree-name"));
 roman.forEach(n=>head.append(el("span","lw-tree-column",n)));matrix.append(head);
 cells=[];selected=null;detail=el("div","lw-tree-detail");detail.hidden=true;
 for(const building of window.LWEstateCatalog){
  const name=building.names[lang]||building.names.ru;
  const row=el("div","lw-tree-row");row.dataset.building=building.id;row.append(el("h3","lw-tree-name",name));
  for(const slot of building.levels){
   const button=el("button","lw-tree-cell");button.type="button";button.dataset.level=String(slot.level);
   const status=el("span","lw-tree-status");
   button.append(art(slot,name),el("strong","lw-tree-level",roman[slot.level-1]),status);
   button.onclick=()=>openDetail(building,slot,name);
   row.append(button);cells.push({id:building.id,level:slot.level,name,button,status});
  }
  matrix.append(row);
 }
 scroll.append(matrix);host.replaceChildren(el("p","lw-tree-hint",l.hint),detail,scroll);
 renderedLang=lang;updateStatus();
}
function translate(){
 const l=locales[language()],entry=document.querySelector("#lw-estate-tree-entry span"),title=document.getElementById("lw-estate-tree-title");
 if(entry)entry.textContent=l.title;if(title)title.textContent=l.title;
 if(active()&&renderedLang!==language())build();
}
window.lwEstateTreeUpdate=(snapshot,prices)=>{
 levels=snapshot?{...snapshot}:null;costs=Array.isArray(prices)?prices.map(p=>({...p})):[];
 if(active()){if(!cells.length)build();else updateStatus();}
};
function init(){
 const section=document.getElementById("estate-tree");if(!section)return;
 translate();
 new MutationObserver(()=>{if(active())build();else{root()?.replaceChildren();cells=[];detail=null;selected=null;renderedLang=null;}}).observe(section,{attributes:true,attributeFilter:["class"]});
 new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
 if(active())build();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
