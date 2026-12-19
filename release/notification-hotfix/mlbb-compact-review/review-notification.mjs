export async function notifyReview(db,table,reportId,result,token,send=fetch,warn=console.warn,timeout=()=>AbortSignal.timeout(3000)){
 try{
  if(!token||!["mlbb_compact_report","mlbb_history_batch"].includes(table)||!["approved","rejected"].includes(result?.status))return false;
  const report=await db.from(table).select("member_id").eq("id",reportId).single();
  if(report.error||!report.data?.member_id){warn("MLBB review notification: report lookup failed");return false;}
  const memberId=report.data.member_id;
  const pref=await db.from("lw_notice_preferences").select("mlbb").eq("member_id",memberId).maybeSingle();
  if(pref.error){warn("MLBB review notification: preferences lookup failed");return false;}
  if(pref.data?.mlbb===false)return false;
  const member=await db.from("Members").select("telegram_id").eq("id",memberId).eq("is_active",true).single();
  if(member.error||!member.data?.telegram_id){warn("MLBB review notification: recipient unavailable");return false;}
  const title=table==="mlbb_compact_report"?"Отчёт 5 матчей / Звіт 5 матчів":"История матчей / Історія матчів";
  const points=Number.isSafeInteger(result.points)&&result.points>=0?"\n+"+result.points+" PTS":"";
  const message="🐺 LONE WOLF HQ\n"+title+"\n"+(result.status==="approved"?"Одобрен / Схвалено"+points:"Отклонён / Відхилено");
  const response=await send("https://api.telegram.org/bot"+token+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:member.data.telegram_id,text:message}),signal:timeout()});
  if(!response.ok||!(await response.json()).ok){warn("MLBB review notification: Telegram rejected delivery");return false;}
  return true;
 }catch{warn("MLBB review notification: delivery failed");return false;}
}
