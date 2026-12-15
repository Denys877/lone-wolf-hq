// Standalone review panel; mount only after authenticated profile is loaded.
export function mountReviewPanel(root,request){
 let busy=false, generation=0, imageUrl=null;
 const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const clearImage=()=>{if(imageUrl)URL.revokeObjectURL(imageUrl);imageUrl=null;};
 const status=el("p"),list=el("div"),refresh=el("button","Обновить список");
 refresh.type="button";root.replaceChildren(el("h3","Проверка матчей"),refresh,status,list);
 async function load(){
 if(busy)return;busy=true;refresh.disabled=true;const g=++generation;clearImage();list.replaceChildren();status.textContent="Загрузка…";
 try{
 const result=await request("list");
 if(g!==generation)return;
 if(!result.ok||!Array.isArray(result.matches))throw Error();
 status.textContent=result.matches.length?"Ожидают проверки: "+result.matches.length:"Нет доступных матчей";
 for(const m of result.matches){
 const card=el("section");card.append(el("h4",m.name),el("p","Battle ID: "+m.battle_id),el("p",m.hero+" · "+m.kills+"/"+m.deaths+"/"+m.assists),el("p",(m.win?"Победа":"Поражение")+(m.mvp?" · MVP":"")+" · +"+((m.win?10:0)+(m.mvp?5:0))));
 const view=el("button","Посмотреть скриншот"),approve=el("button","Подтвердить"),reject=el("button","Отклонить"),preview=el("div");
 for(const b of [view,approve,reject])b.type="button";
 approve.disabled=true;reject.disabled=true;
 view.onclick=async()=>{if(busy)return;busy=true;refresh.disabled=true;view.disabled=true;try{clearImage();for(const n of list.querySelectorAll("img"))n.remove();for(const b of list.querySelectorAll("[data-decision]"))b.disabled=true;const blob=await request("evidence",m.id);if(!(blob instanceof Blob)||!["image/png","image/jpeg","image/webp"].includes(blob.type)||blob.size>5242880)throw Error();imageUrl=URL.createObjectURL(blob);const img=el("img");img.alt="Результат матча";img.style.maxWidth="100%";img.onload=()=>{approve.disabled=false;reject.disabled=false;};img.onerror=()=>{status.textContent="Не удалось открыть изображение";};img.src=imageUrl;preview.replaceChildren(img);}catch{status.textContent="Не удалось получить скриншот";}finally{busy=false;refresh.disabled=false;view.disabled=false;}};
 for(const [button,action] of [[approve,"approve"],[reject,"reject"]]){button.dataset.decision=action;button.onclick=async()=>{if(busy||button.disabled||!window.confirm(action==="approve"?"Подтвердить матч?":"Отклонить матч?"))return;busy=true;refresh.disabled=true;approve.disabled=true;reject.disabled=true;try{const result=await request(action,m.id);if(!result.ok)throw Error();}catch{status.textContent="Результат не подтверждён. Обновите список.";}finally{busy=false;await load();}};}
 card.append(view,preview,approve,reject);list.append(card);
 }
 }catch{status.textContent="Не удалось загрузить список";}finally{busy=false;refresh.disabled=false;}
 }
 refresh.onclick=load;void load();
 return ()=>{generation++;clearImage();root.replaceChildren();};
}
