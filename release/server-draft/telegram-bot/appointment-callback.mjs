export async function handleAppointmentCallback(update,db,telegram){
 const c=update?.callback_query;
 if(typeof c?.data!=="string"||!c.data.startsWith("lwack:"))return false;
 const actor=c.from?.id,msg=c.message,match=/^lwack:([1-9][0-9]{0,15})$/.exec(c.data);
 const id=match?Number(match[1]):0;
 let status="denied";
 if(Number.isSafeInteger(id)&&id>0&&Number.isSafeInteger(actor)&&actor>0&&msg?.chat?.type==="private"&&msg.chat.id===actor&&Number.isSafeInteger(msg.message_id)&&msg.message_id>0){
  try{
   const r=await db.rpc("lw_ack_appointment",{p_id:id,p_actor:actor,p_message_id:msg.message_id});
   status=r.error?"pending":r.data;
  }catch{status="pending";}
 }
 const uk=c.from?.language_code?.startsWith("uk"),en=c.from?.language_code?.startsWith("en");
 const t=(r,u,e)=>uk?u:en?e:r;
 const ok=status==="acknowledged"||status==="already";
 const text=ok?t("Ознакомление подтверждено","Ознайомлення підтверджено","Acknowledgment recorded"):status==="pending"?t("Повтори через несколько секунд","Повтори за кілька секунд","Try again in a few seconds"):t("Подтверждение недоступно","Підтвердження недоступне","Acknowledgment unavailable");
 try{await telegram("answerCallbackQuery",{callback_query_id:c.id,text,show_alert:!ok});}catch{/* Telegram may expire callback */}
 if(ok){try{await telegram("editMessageReplyMarkup",{chat_id:actor,message_id:msg.message_id,reply_markup:{inline_keyboard:[]}});}catch{/* repeated click remains harmless */}}
 return true;
}
