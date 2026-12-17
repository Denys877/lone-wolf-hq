/* Multi Session 1.0: explicit opt-in; no automatic requests. */
window.LWMultiSession=(()=>{
 const endpoint="https://ncbsueoengjrqeovushl.supabase.co/functions/v1/multi-session-api";
 const key="lw.multi.session.v1";
 let token, timer, pending;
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
  const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...extra,action,initData,token:credential()}),cache:"no-store"});
  const data=await response.json();
  if(!response.ok)throw Object.assign(Error(data.reason||data.error||"session_error"),{status:response.status});
  return data;
 }
 function stop(){clearInterval(timer);timer=undefined;}
 async function start(onError=()=>{}){
  if(pending)return pending;
  pending=(async()=>{const result=await request("open",{label:String(window.Telegram?.WebApp?.platform||"Device").slice(0,120)});stop();timer=setInterval(()=>request("touch").catch(e=>{stop();onError(e);}),60000);return result;})();
  try{return await pending;}finally{pending=null;}
 }
 return Object.freeze({start,stop,list:()=>request("list"),revoke:target=>request("revoke",{target}),voiceAcquire:()=>request("voice_acquire"),voiceRelease:()=>request("voice_release"),credential});
})();
