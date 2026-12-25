import { supabase } from "./config.ts";
import { btn, rankTitle } from "./menus.ts";
import type { Button, Keyboard } from "./menus.ts";
import { sendMessage } from "./telegram.ts";
import { validId, databaseError } from "./validation.ts";
async function admin42(actorId:number,rank:string,chatId:number,raw:string,callback:boolean,updateId:number,lang:string,deliver:typeof sendMessage){
 const t=(ru:string,uk:string)=>lang==="uk"?uk:ru;
 const say=(text:string,k:Keyboard)=>deliver(chatId,text,k);
 const b=(ru:string,uk:string,cmd:string)=>btn(t(ru,uk),cmd);
 const back=(cmd="/admin")=>[b("⬅️ Назад","⬅️ Назад",cmd)];
 const table=()=>supabase.from("bot_admin_drafts");
 const isAlpha=rank==="ALPHA";
 const actions:Record<string,[string,string]>={addmember:["Добавить участника","Додати учасника"],removemember:["Исключить участника","Виключити учасника"],restore:["Восстановить участника","Відновити учасника"],bind:["Привязать Telegram","Прив’язати Telegram"],unbind:["Отвязать Telegram","Відв’язати Telegram"],promote:["Назначить офицера","Призначити офіцера"],demote:["Снять офицера","Зняти офіцера"]};
 const title=(a:string)=>t(...actions[a]);
 const draftMenu=(token:string)=>[[b("✅ Подтвердить","✅ Підтвердити","a:"+token+":ok")],[b("⬅️ Назад / отмена","⬅️ Назад / скасувати","a:"+token+":x")]];
 const list=async(archived:boolean,history:boolean,page:number)=>{
  const {data,error,count}=await supabase.from("Members").select("id,name,rank,points",{count:"exact"}).eq("is_active",!archived).order("name").order("id").range(page*12,page*12+11);if(error)throw error;
  const rows:Keyboard=(data??[]).map(m=>[btn(m.name+" · "+rankTitle(m.rank)+" · "+m.points,"a:"+(history?"history":"member")+":"+m.id)]);
  const nav:Button[]=[];const prefix="a:list:"+(archived?"archive":history?"history":"active")+":";
  if(page>0)nav.push(btn("◀️",prefix+(page-1)));if((count??0)>(page+1)*12)nav.push(btn("▶️",prefix+(page+1)));if(nav.length)rows.push(nav);
  if(isAlpha&&!archived&&!history)rows.push([b("➕ Добавить участника","➕ Додати учасника","a:new")]);rows.push(back());
  await say("🐺 LONE WOLF HQ • "+t(history?"История игроков":archived?"Архив":"Личный состав",history?"Історія гравців":archived?"Архів":"Особовий склад")+"\n━━━━━━━━━━━━━━━━━━\n"+t("Выбери участника","Обери учасника"),rows);
 };
 const card=async(id:number)=>{
  const {data:m,error}=await supabase.from("Members").select("id,name,rank,points,is_active,telegram_id").eq("id",id).maybeSingle();if(error)throw error;if(!m||(!isAlpha&&!m.is_active)){await say(t("Участник не найден","Учасника не знайдено"),[back()]);return;}
  const rows:Keyboard=[[b("📜 История","📜 Історія","a:history:"+id)]];
  if(isAlpha&&m.rank!=="ALPHA"){if(m.is_active){rows.push([b("🔗 Привязать Telegram","🔗 Прив’язати Telegram","a:do:bind:"+id),b("🔓 Отвязать","🔓 Відв’язати","a:do:unbind:"+id)],[b(m.rank==="OFFICER"?"⬇️ Снять офицера":"🎖 Назначить офицера",m.rank==="OFFICER"?"⬇️ Зняти офіцера":"🎖 Призначити офіцера","a:do:"+(m.rank==="OFFICER"?"demote":"promote")+":"+id)],[b("📦 Исключить","📦 Виключити","a:do:removemember:"+id)]);}else rows.push([b("♻️ Восстановить","♻️ Відновити","a:do:restore:"+id)]);}
  rows.push(back("a:list:"+(m.is_active?"active":"archive")+":0"));
  await say("👤 "+m.name+"\n━━━━━━━━━━━━━━━━━━\nID: "+m.id+"\n🎖 "+rankTitle(m.rank)+"\n🏆 "+m.points+" pts\n"+(m.is_active?t("🟢 Активен","🟢 Активний"):t("📦 Архив","📦 Архів"))+(isAlpha?"\nTelegram: "+(m.telegram_id??"—"):""),rows);
 };
 if(raw==="a:points"){await say(t("🏆 Управление очками","🏆 Керування балами"),[[b("➕ Начислить","➕ Нарахувати","/addpoints"),b("➖ Списать","➖ Списати","/removepoints")],back()]);return true;}
 if(/^a:list:(active|archive|history):\d+$/.test(raw)){const [, ,mode,page]=raw.split(":");if(mode==="archive"&&!isAlpha){await say(t("Доступ запрещён","Доступ заборонено"),[back()]);return true;}await list(mode==="archive",mode==="history",Math.min(1000,Number(page)));return true;}
 if(/^a:member:\d+$/.test(raw)){await card(Number(raw.split(":")[2]));return true;}
 if(/^a:history:\d+$/.test(raw)){const id=Number(raw.split(":")[2]);if(!isAlpha){const {data:m,error:e}=await supabase.from("Members").select("id").eq("id",id).eq("is_active",true).maybeSingle();if(e)throw e;if(!m){await say(t("Доступ запрещён","Доступ заборонено"),[back()]);return true;}}const {data,error}=await supabase.from("points_history").select("points,reason,actor_name,created_at").eq("member_id",id).order("created_at",{ascending:false}).order("id",{ascending:false}).limit(10);if(error)throw error;await say(t("📜 История игрока","📜 Історія гравця")+" #"+id+"\n\n"+((data??[]).map(h=>(h.points>0?"+":"")+h.points+" pts · "+(h.reason??"—")+"\n"+(h.actor_name??"—")+" · "+new Date(h.created_at).toLocaleString(lang==="uk"?"uk-UA":"ru-RU",{timeZone:"Europe/Paris"})).join("\n\n")||t("История пока пуста.","Історія поки порожня.")),[back("a:member:"+id)]);return true;}
 if(!isAlpha)return raw.startsWith("a:");
 if(raw==="a:new"||/^a:do:(removemember|restore|bind|unbind|promote|demote):\d+$/.test(raw)){
  const action=raw==="a:new"?"addmember":raw.split(":")[2];const id=raw==="a:new"?null:Number(raw.split(":")[3]);let name=null;
  if(id!==null){const {data:m,error}=await supabase.from("Members").select("name,rank").eq("id",id).maybeSingle();if(error)throw error;if(!m||m.rank==="ALPHA"){await say(t("Операция запрещена","Операцію заборонено"),[back()]);return true;}name=m.name;}
  const token=crypto.randomUUID();const stage=["bind","addmember"].includes(action)?"input":"confirm";
  const {error}=await table().upsert({actor_id:actorId,token,action,member_id:id,name:action==="addmember"?null:name,telegram_id:null,stage,expires_at:new Date(Date.now()+900000).toISOString()});if(error)throw error;
  if(stage==="input")await say(title(action)+"\n"+(action==="bind"?t("Введи Telegram ID участника","Введи Telegram ID учасника"):t("Введи имя участника (2–50 символов)","Введи ім’я учасника (2–50 символів)")),[back("a:"+token+":x")]);else await say("⚠️ "+title(action)+"\n👤 "+name+(action==="removemember"?"\n"+t("Очки и история сохранятся в архиве.","Бали та історія збережуться в архіві."):""),draftMenu(token));return true;
 }
 if(!raw.startsWith("a:")&&(callback||raw.startsWith("/")&&raw!=="/cancel"))return false;
 const {data:d,error}=await table().select("*").eq("actor_id",actorId).gt("expires_at",new Date().toISOString()).maybeSingle();if(error)throw error;
 if(!d){if(raw.startsWith("a:")){await say(t("Кнопка устарела","Кнопка застаріла"),[back()]);return true;}return false;}
 if(raw==="a:"+d.token+":x"||raw==="/cancel"){await table().delete().eq("actor_id",actorId).eq("token",d.token);if(d.member_id)await card(d.member_id);else await list(false,false,0);return true;}
 if(raw==="a:"+d.token+":ok"&&d.stage==="confirm"){const {data,error}=await supabase.rpc("confirm_admin_draft",{p_actor_id:actorId,p_token:d.token,p_update_id:updateId});if(error){await say(databaseError(error.message,lang),draftMenu(d.token));return true;}await say(data.expired||data.duplicate?t("Операция уже обработана или истекла","Операцію вже оброблено або її термін минув"):t("✅ Операция выполнена","✅ Операцію виконано"),[back(d.member_id?"a:member:"+d.member_id:"a:list:active:0")]);return true;}
 if(!callback&&d.stage==="input"){const value=raw.trim();if(d.action==="bind"?!validId(value):value.length<2||value.length>50){await say(t("Некорректное значение. Попробуй снова.","Некоректне значення. Спробуй ще раз."),[back("a:"+d.token+":x")]);return true;}const {data,error}=await table().update({stage:"confirm",...(d.action==="bind"?{telegram_id:Number(value)}:{name:value})}).eq("actor_id",actorId).eq("token",d.token).eq("stage","input").select("actor_id");if(error)throw error;if(data?.length)await say("⚠️ "+title(d.action)+"\n"+(d.action==="bind"?d.name+" → "+value:value),draftMenu(d.token));return true;}
 return raw.startsWith("a:");
}

export { admin42 };