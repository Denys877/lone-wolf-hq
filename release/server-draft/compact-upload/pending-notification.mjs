export function eligibleReviewers(reviewers,cfg,author,muted,kind){
 const same=(a,b)=>a!=null&&b!=null&&String(a)===String(b);
 return reviewers.filter(m=>m.telegram_id&&!same(m.id,author.id)&&!muted.has(String(m.id))&&(m.rank==="ALPHA"||(m.rank==="OFFICER"&&(same(m.id,cfg.secretary_id)||(same(m.id,cfg.officer_id)&&(kind==="compact"||author.rank!=="OFFICER"))))));
}
export async function notifyPending(db,token,kind,memberId,reportId,send=fetch){
 if(!token)return;
 const table={single:"mlbb_battles",compact:"mlbb_compact_report",history:"mlbb_history_batch"}[kind];
 if(!table)throw Error("invalid kind");
 const status=kind==="history"?"review_status":"status";
 const [cfg,report,author,reviewers,prefs]=await Promise.all([
 db.from("mlbb_review_config").select("officer_id,secretary_id").eq("id",1).single(),
 db.from(table).select(status+",member_id").eq("id",reportId).single(),
 db.from("Members").select("id,name,rank").eq("id",memberId).eq("is_active",true).single(),
 db.from("Members").select("id,rank,telegram_id").eq("is_active",true).not("telegram_id","is",null).in("rank",["ALPHA","OFFICER"]),
 db.from("lw_notice_preferences").select("member_id").eq("mlbb",false)]);
 if([cfg,report,author,reviewers,prefs].some(r=>r.error))throw Error("notice lookup");
 if(report.data[status]!=="pending"||String(report.data.member_id)!==String(memberId))return;
 const eligible=eligibleReviewers(reviewers.data,cfg.data,author.data,new Set(prefs.data.map(x=>String(x.member_id))),kind);
 const outcomes=await Promise.allSettled(eligible.map(async m=>{
 const res=await send("https://api.telegram.org/bot"+token+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(5000),body:JSON.stringify({chat_id:m.telegram_id,text:"⚔️ LONE WOLF HQ · MLBB\n"+author.data.name+"\nНовый скриншот ожидает проверки / Новий скриншот очікує перевірки",reply_markup:{inline_keyboard:[[{text:"HQ · MLBB",web_app:{url:"https://denys877.github.io/lone-wolf-hq/"}}]]}})});
 if(!res.ok||!(await res.json()).ok)throw Error("telegram");
 }));
 console.log("MLBB review notice",JSON.stringify({kind,eligible:eligible.length,sent:outcomes.filter(x=>x.status==="fulfilled").length}));
}
