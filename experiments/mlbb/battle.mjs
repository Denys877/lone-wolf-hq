// Called only after existing Telegram authentication, active membership,
// FORTRESS checks and rate gate. Never expose as standalone endpoint.
export async function battle(db,me,a,locked,age){
 const fail=(error,status=400)=>({data:{error},status});
 const ok=data=>({data,status:200});
 if(locked!==false)return fail("lockdown",423);
 if(!a||typeof a!=="object")return fail("invalid");
 const admin=["ALPHA","OFFICER"].includes(me.rank);
 const fields="id,member_id,battle_id,hero,kills,deaths,assists,win,mvp,status,created_at,reviewed_at,reviewer_id";
 if(a.type==="list"||a.type==="queue"){
  if(a.type==="queue"&&!admin)return fail("forbidden",403);
  let q=db.from("mlbb_battles").select(fields);
  q=a.type==="list"?q.eq("member_id",me.id):q.eq("status","pending");
  const r=await q.order("created_at",{ascending:false}).limit(50);
  if(r.error)throw r.error;return ok({battles:r.data});
 }
 if(!Number.isFinite(age)||age>900||age< -60)return fail("telegram_auth",401);
 if(a.type==="submit"){
  const {battle_id,hero,kills,deaths,assists,win,mvp}=a;
  if(typeof battle_id!=="string"||!/^\d{1,30}$/.test(battle_id)||typeof hero!=="string"||!hero.trim()||hero.length>80||![kills,deaths,assists].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=999)||typeof win!=="boolean"||typeof mvp!=="boolean")return fail("invalid");
  const i=await db.from("mlbb_identity").select("member_id").eq("member_id",me.id).maybeSingle();
  if(i.error)throw i.error;if(!i.data)return fail("mlbb_not_linked",403);
  const r=await db.from("mlbb_battles").insert({member_id:me.id,battle_id,hero:hero.trim(),kills,deaths,assists,win,mvp,status:"pending"}).select(fields).single();
  if(r.error?.code==="23505")return fail("duplicate",409);
  if(r.error)throw r.error;return ok({battle:r.data});
 }
 if(a.type==="review"){
  if(!admin)return fail("forbidden",403);
  if(typeof a.id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(a.id)||!["approved","rejected"].includes(a.status))return fail("invalid");
  const r=await db.from("mlbb_battles").update({status:a.status,reviewer_id:me.id,reviewed_at:new Date().toISOString()}).eq("id",a.id).eq("status","pending").neq("member_id",me.id).select(fields).maybeSingle();
  if(r.error)throw r.error;if(!r.data)return fail("conflict",409);return ok({battle:r.data});
 }
 return fail("invalid");
}
