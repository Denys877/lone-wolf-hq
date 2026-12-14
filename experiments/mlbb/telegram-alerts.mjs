export async function sendStorageAlert({token,chatId,event,fetcher=fetch,timeoutSignal=()=>AbortSignal.timeout(10000)}){
 if(typeof token!=="string"||!/^\d+:[A-Za-z0-9_-]+$/.test(token)||!/^\d{1,19}$/.test(String(chatId)))throw Error("invalid_configuration");
 if(!["warning","recovery"].includes(event.kind)||![0,70,85,95].includes(event.level)||!Number.isFinite(event.percent)||event.percent<0||!Number.isSafeInteger(event.used)||event.used<0||!Number.isSafeInteger(event.limit)||event.limit<=0||typeof event.paused!=="boolean")throw Error("invalid_event");
 const mb=n=>(n/1048576).toFixed(1);
 const text=["🐺 LONE WOLF HQ — STORAGE GUARDIAN",event.kind==="warning"?"⚠️ Предупреждение":"✅ Снижение уровня заполнения","Заполнение: "+event.percent.toFixed(1)+"%","Объём: "+mb(event.used)+" / "+mb(event.limit)+" МиБ",event.paused?"Загрузка скриншотов приостановлена.":"Загрузка скриншотов разрешена."].join("\n");
 try{
 const r=await fetcher("https://api.telegram.org/bot"+token+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:String(chatId),text}),signal:timeoutSignal()});
 return r.ok&&(await r.json()).ok===true;
 }catch{return false}
}
