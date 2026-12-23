const strings={
 ru:{busy:"Выполняется…",refresh:"Обновить данные",retry:"Повторить запрос",pending:"Есть незавершённая операция",error:"Не удалось завершить действие"},
 uk:{busy:"Виконується…",refresh:"Оновити дані",retry:"Повторити запит",pending:"Є незавершена операція",error:"Не вдалося завершити дію"},
 en:{busy:"Working…",refresh:"Refresh data",retry:"Retry request",pending:"An operation is pending",error:"Could not complete action"}
};
// The caller supplies server-derived action descriptors, never local reward calculations.
export function renderV04ActionPanel(root,{session,state,actions,language="ru",onError=()=>{}}){
 const t=strings[language]??strings.ru,doc=root.ownerDocument;
 const fragment=doc.createDocumentFragment();
 function button(label,disabled,fn){
  const b=doc.createElement("button");b.type="button";b.textContent=label;b.disabled=disabled;
  b.onclick=async()=>{b.disabled=true;try{await fn();}catch(e){onError(e);}finally{if(b.isConnected)b.disabled=disabled;}};
  fragment.append(b);
 }
 const status=doc.createElement("p");status.setAttribute("role","status");
 status.textContent=state.busy?t.busy:state.pending?t.pending:state.error?t.error:"";
 fragment.append(status);
 if(state.refreshRequired)button(t.refresh,state.busy,()=>session.refresh());
 if(state.pending)button(t.retry,state.busy||state.refreshRequired,()=>session.retry());
 for(const action of actions){
  if(!["hunt","boss","potion","forge","craft","daily"].includes(action.kind)||!Array.isArray(action.args))throw Error("invalid_action");
  button(action.label,!!(state.busy||state.pending||state.refreshRequired||action.disabled),()=>session.execute(action.kind,...action.args));
 }
 root.replaceChildren(fragment);
}
