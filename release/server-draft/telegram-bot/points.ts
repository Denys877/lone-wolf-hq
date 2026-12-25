import { supabase } from "./config.ts";
import { btn, backMenu, rankTitle } from "./menus.ts";
import type { Keyboard } from "./menus.ts";
import { sendMessage } from "./telegram.ts";
import { validId, databaseError } from "./validation.ts";
async function pointsWizard(actorId:number, rank:string, chatId:number, raw:string, callback:boolean, updateId:number, lang='ru', deliver=sendMessage) {
 const table=()=>supabase.from("bot_points_drafts");
 const say=(t:string,k:Keyboard=backMenu(true,lang))=>deliver(chatId,t,k);
 const start=raw==="/addpoints"||raw==="/removepoints";
 if(start){
  const token=crypto.randomUUID();
  const {error}=await table().upsert({actor_id:actorId,token,direction:raw==="/addpoints"?1:-1,stage:"member",member_id:null,amount:null,reason:null,expires_at:new Date(Date.now()+900000).toISOString()});
  if(error)throw error;
  const {data,error:e}=await supabase.from("Members").select("id,name,rank,points").eq("is_active",true).order("name");
  if(e)throw e;
  const rows:Keyboard=(data??[]).filter(m=>rank==="ALPHA"||!["ALPHA","OFFICER"].includes(m.rank)).map(m=>[btn(m.name+" · "+m.points+" pts","w:"+token+":m:"+m.id)]);
  rows.push([btn((lang==="uk"?"Скасувати":"Отмена"),"w:"+token+":x")]);
  await say((lang==="uk"?"Обери гравця:":"Выбери игрока:"),rows);return true;
 }
 const {data:d,error}=await table().select("*").eq("actor_id",actorId).gt("expires_at",new Date().toISOString()).maybeSingle();
 if(error)throw error;
 if(!d){if(callback&&raw.startsWith("w:")){await say((lang==="uk"?"Термін операції минув. Почни знову.":"Операция истекла. Начни заново."));return true;}return false;}
 const prefix="w:"+d.token+":";
 const cancel=[btn((lang==="uk"?"Скасувати":"Отмена"),prefix+"x")];
 const back=[btn(lang==="uk"?"⬅️ Назад":"⬅️ Назад",prefix+"b")];
 if(callback&&!raw.startsWith(prefix)){if(raw.startsWith("w:")){await say((lang==="uk"?"Ця кнопка застаріла.":"Эта кнопка устарела."));return true;}return false;}
 const action=callback?raw.slice(prefix.length):"";
 if(action==="x"||raw==="/cancel"){await table().delete().eq("actor_id",actorId).eq("token",d.token);await say((lang==="uk"?"Операцію скасовано.":"Операция отменена."));return true;}
 if(!callback&&raw.startsWith("/"))return false;
 const change=async(values:Record<string,unknown>)=>{const {data,error}=await table().update(values).eq("actor_id",actorId).eq("token",d.token).eq("stage",d.stage).select("actor_id");if(error)throw error;return !!data?.length;};
 if(action==="b"){if(d.stage==="member"||d.stage==="amount"){return await pointsWizard(actorId,rank,chatId,d.direction===1?"/addpoints":"/removepoints",false,updateId,lang,deliver);} const target=d.stage==="confirm"||d.stage==="custom_reason"?"reason":"amount"; if(await change({stage:target,reason:null,...(target==="amount"?{amount:null}:{})})){if(target==="reason")await say(lang==="uk"?"Обери причину:":"Выбери причину:",[[btn(lang==="uk"?"Перемога":"Победа",prefix+"r:0"),btn(lang==="uk"?"Активність":"Активность",prefix+"r:1")],[btn(lang==="uk"?"Порушення правил":"Нарушение правил",prefix+"r:2"),btn(lang==="uk"?"Інша причина":"Другая причина",prefix+"r:c")],back,cancel]);else await say(lang==="uk"?"Обери кількість балів:":"Выбери количество очков:",[[10,20,50,100].map(n=>btn(String(d.direction*n),prefix+"a:"+n)),[btn(lang==="uk"?"Інша кількість":"Другое количество",prefix+"a:c")],back,cancel]);}return true;}
 const reasons=async()=>say((lang==="uk"?"Обери причину:":"Выбери причину:"),[[btn((lang==="uk"?"Перемога":"Победа"),prefix+"r:0"),btn((lang==="uk"?"Активність":"Активность"),prefix+"r:1")],[btn((lang==="uk"?"Порушення правил":"Нарушение правил"),prefix+"r:2"),btn((lang==="uk"?"Інша причина":"Другая причина"),prefix+"r:c")],back,cancel]);
 const confirm=async(reason:string)=>{const {data:m,error}=await supabase.from("Members").select("name,points").eq("id",d.member_id).eq("is_active",true).single();if(error)throw error;if(await change({reason,stage:"confirm"}))await say((lang==="uk"?"Підтвердь операцію:\nГравець: ":"Подтверди операцию:\nИгрок: ")+m.name+(lang==="uk"?"\nЗміна: ":"\nИзменение: ")+(d.direction*d.amount)+(lang==="uk"?" pts\nПоточний баланс: ":" pts\nТекущий баланс: ")+m.points+(lang==="uk"?"\nПричина: ":"\nПричина: ")+reason,[[btn((lang==="uk"?"Підтвердити":"Подтвердить"),prefix+"ok")],back,cancel]);};
 if(d.stage==="member"&&/^m:\d+$/.test(action)){
 const id=Number(action.slice(2));const {data:m,error}=await supabase.from("Members").select("id,rank").eq("id",id).eq("is_active",true).maybeSingle();if(error)throw error;if(!m||(rank!=="ALPHA"&&["ALPHA","OFFICER"].includes(m.rank))){await say((lang==="uk"?"Недостатньо повноважень.":"Недостаточно полномочий."));return true;}
 if(await change({member_id:id,stage:"amount"}))await say((lang==="uk"?"Обери кількість балів:":"Выбери количество очков:"),[[10,20,50,100].map(n=>btn(String(d.direction*n),prefix+"a:"+n)),[btn((lang==="uk"?"Інша кількість":"Другое количество"),prefix+"a:c")],back,cancel]);return true;
 }
 if(d.stage==="amount"&&action==="a:c"){if(await change({stage:"custom"}))await say((lang==="uk"?"Введи додатну кількість балів:":"Введи положительное количество очков:"),[back,cancel]);return true;}
 if((d.stage==="amount"&&/^a:(10|20|50|100)$/.test(action))||(d.stage==="custom"&&!callback)){
 const value=callback?action.slice(2):raw.trim();const n=Number(value);if(!validId(value)||n>2147483647){await say((lang==="uk"?"Введи ціле додатне число.":"Введи целое положительное число."),[back,cancel]);return true;}if(await change({amount:n,stage:"reason"}))await reasons();return true;
 }
 if(d.stage==="reason"&&action==="r:c"){if(await change({stage:"custom_reason"}))await say((lang==="uk"?"Введи причину (до 500 символів):":"Введи причину (до 500 символов):"),[back,cancel]);return true;}
 if(d.stage==="reason"&&/^r:[012]$/.test(action)){await confirm([(lang==="uk"?"Перемога":"Победа"),(lang==="uk"?"Активність":"Активность"),(lang==="uk"?"Порушення правил":"Нарушение правил")][Number(action.slice(2))]);return true;}
 if(d.stage==="custom_reason"&&!callback){const reason=raw.trim();if(!reason||reason.length>500){await say((lang==="uk"?"Причина має містити 1–500 символів.":"Причина должна содержать 1–500 символов."),[back,cancel]);return true;}await confirm(reason);return true;}
 if(d.stage==="confirm"&&action==="ok"){const {data,error}=await supabase.rpc("confirm_points_draft",{p_actor_id:actorId,p_token:d.token,p_update_id:updateId});if(error){await say(databaseError(error.message,lang),[back,cancel]);return true;}if(data.expired||data.duplicate){await say((lang==="uk"?"Операцію вже оброблено або її термін минув.":"Операция уже обработана или истекла."));return true;}await say((lang==="uk"?"✅ Операцію виконано\nГравець: ":"✅ Операция выполнена\nИгрок: ")+data.name+(lang==="uk"?"\nЗміна: ":"\nИзменение: ")+data.delta+" pts\nБаланс: "+data.points+(lang==="uk"?" pts\nЗвання: ":" pts\nЗвание: ")+rankTitle(data.rank)+(lang==="uk"?"\nПричина: ":"\nПричина: ")+data.reason);return true;}
 if(callback&&raw.startsWith("w:")){await say((lang==="uk"?"Кнопка застаріла. Почни нову операцію.":"Кнопка устарела. Начни новую операцию."));return true;}return false;
}


export { pointsWizard };