/* Multi Session 1.0: automatic registration and recovery. */
window.LWMultiSession=(()=>{
 const endpoint="https://ncbsueoengjrqeovushl.supabase.co/functions/v1/multi-session-api";
 const key="lw.multi.session.v1";
 let token, timer, pending, lastOpen=0;
 function credential(){
  if(token)return token;
  try{token=localStorage.getItem(key);}catch{}
  if(!/^[a-f0-9]{64}$/.test(token||"")){
   token=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");
   try{localStorage.setItem(key,token);}catch{}
  }
  return token;
 }
 async function request(action,extra={}){
  const initData=window.Telegram?.WebApp?.initData;
  if(!initData)throw Error("telegram_auth");
  const controller=new AbortController();const deadline=setTimeout(()=>controller.abort(),8000);
  let response,data;try{response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...extra,action,initData,token:credential()}),cache:"no-store",signal:controller.signal});data=await response.json();}finally{clearTimeout(deadline);}
  if(!response.ok)throw Object.assign(Error(data.reason||data.error||"session_error"),{status:response.status});
  return data;
 }
 function stop(){clearInterval(timer);timer=undefined;}
 async function start(onError=()=>{}){
  if(pending)return pending;
  if(timer&&Date.now()-lastOpen<45000)return {allowed:true};
  pending=(async()=>{const result=await request("open",{label:String(window.Telegram?.WebApp?.platform||"Device").slice(0,120)});lastOpen=Date.now();stop();timer=setInterval(async()=>{try{await request("touch");}catch(e){if(e.message==="session_expired"){try{await request("open",{label:String(window.Telegram?.WebApp?.platform||"Device").slice(0,120)});}catch(err){onError(err);}}else {if(e.message==="session_revoked")stop();onError(e);}}},60000);return result;})();
  try{return await pending;}finally{pending=null;}
 }
 return Object.freeze({start,stop,list:()=>request("list"),revoke:target=>request("revoke",{target}),voiceAcquire:()=>request("voice_acquire"),voiceRelease:()=>request("voice_release"),credential});
})();

document.addEventListener("DOMContentLoaded",()=>{
 const root=document.getElementById("lw-session-panel");if(!root)return;
 const status=root.querySelector("[data-session-status]"),list=root.querySelector("[data-session-list]"),start=root.querySelector("[data-session-start]");
 const api=window.LWMultiSession;
 const showError=e=>{status.textContent=e.message==="session_revoked"?"Это устройство отключено с другого устройства.":e.message==="device_limit"?"Лимит: 3 устройства. Отключите одно на другом устройстве.":"Сессия недоступна. Повторите вход.";};
 async function refresh(){
  const data=await api.list();list.replaceChildren();
  status.textContent=data.devices.length+" / 3 активных подключений";
  for(const d of data.devices){
   const row=document.createElement("div"),label=document.createElement("p");label.textContent=d.device_label+(d.current?" · Это устройство":"");row.append(label);
   if(!d.current){const b=document.createElement("button");b.type="button";b.textContent="Отключить";b.onclick=async()=>{if(!confirm("Отключить устройство?"))return;try{await api.revoke(d.id);await refresh();}catch(e){showError(e);}};row.append(b);}
   list.append(row);
  }
 }
 start.onclick=async()=>{start.disabled=true;try{await api.start(showError);await refresh();}catch(e){showError(e);}finally{start.disabled=false;}};
 if(window.Telegram?.WebApp?.initData)void start.onclick();
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&window.Telegram?.WebApp?.initData&&!start.disabled)void start.onclick();});
 window.addEventListener("online",()=>{if(window.Telegram?.WebApp?.initData&&!start.disabled)void start.onclick();});

});

/* Scoped transport adapter: only first-party authenticated API calls. */
(()=>{
 const original=window.fetch.bind(window);
 const origin="https://ncbsueoengjrqeovushl.supabase.co";
 const jsonPaths=new Set(["/functions/v1/mini-app-api","/functions/v1/voice-api"]);
 const uploadPaths=new Set(["/functions/v1/mlbb-upload-release9","/functions/v1/mlbb-history-upload","/functions/v1/mlbb-history-review","/functions/v1/mlbb-compact-upload","/functions/v1/mlbb-compact-review"]);
 window.fetch=function(input,init){
  if(typeof input!=="string"&&!(input instanceof URL))return original(input,init);
  let u;try{u=new URL(input,location.href);}catch{return original(input,init);}
  if(u.origin!==origin||!init||String(init.method).toUpperCase()!=="POST")return original(input,init);
  if(jsonPaths.has(u.pathname)&&typeof init.body==="string"){
   let b;try{b=JSON.parse(init.body);}catch{return original(input,init);}
   if(b&&typeof b.initData==="string"&&b.initData){return window.LWMultiSession.start().then(result=>{if(result?.allowed!==true)throw Error(result?.reason||"session_required");if(init.signal?.aborted)throw Error("timeout");return original(input,{...init,body:JSON.stringify({...b,sessionToken:window.LWMultiSession.credential()})});});}
  }
  if(uploadPaths.has(u.pathname)){const h=new Headers(init.headers);if(h.has("x-telegram-init-data")){return window.LWMultiSession.start().then(result=>{if(result?.allowed!==true)throw Error(result?.reason||"session_required");h.set("x-lw-session",window.LWMultiSession.credential());return original(input,{...init,headers:h});});}}
  return original(input,init);
 };
})();
