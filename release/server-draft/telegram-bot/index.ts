import {handleAppointmentCallback} from "./appointment-callback.mjs";
import { BOT_TOKEN, WEBHOOK_SECRET, supabase } from "./config.ts";
import { NAV, permanentNav, FOOTER, VERSION, ALPHA_COMMANDS, ADMIN_COMMANDS, CALLBACK_COMMANDS, rankTitle, btn, mainMenu, backMenu, adminMenu } from "./menus.ts";
import type { Button, Keyboard } from "./menus.ts";
import { telegram, sendMessage, answerCallback } from "./telegram.ts";
import { accessDenied } from "./access.mjs";
import { validId, databaseError } from "./validation.ts";
import { pointsWizard } from "./points.ts";
import { admin42 } from "./admin.ts";
import { medals, medal } from "./awards.ts";
Deno.serve(async (req) => {

  if (req.method !== "POST") {

    return new Response("Method not allowed", {
      status: 405
    });
  }

  if (
    !WEBHOOK_SECRET ||
    req.headers.get(
      "X-Telegram-Bot-Api-Secret-Token"
    ) !== WEBHOOK_SECRET
  ) {

    return new Response("Forbidden", {
      status: 403
    });
  }

  let chatId: number | undefined;
  let lang = 'ru';
  let editId:number|undefined;
  let previousPanel:number|undefined;
  let privateActor:number|undefined;
  let panelUpdate:number|undefined;
  let navMarkup:ReturnType<typeof permanentNav>|undefined;
  const clearButtons=async(id:number,msg:number)=>{try{await telegram("editMessageReplyMarkup",{chat_id:id,message_id:msg,reply_markup:{inline_keyboard:[]}});}catch{/* old or already cleared */}};
  const deliver:typeof sendMessage=async(id,text,keyboard)=>{
    if(editId&&Array.from(text).length<=1800){
      try{await telegram("editMessageText",{chat_id:id,message_id:editId,text,reply_markup:{inline_keyboard:keyboard??[]}});return editId;}catch(e){if(String(e).includes("message is not modified"))return editId;}
    }
    if(navMarkup){await telegram("sendMessage",{chat_id:id,text:lang==="uk"?"🐺 Відкрий штаб синьою кнопкою.":"🐺 Открой штаб синей кнопкой.",reply_markup:navMarkup});navMarkup=undefined;}
    const sent=await sendMessage(id,text,keyboard);
    if(sent&&privateActor&&panelUpdate!==undefined&&keyboard?.length){
      const {error}=await supabase.from("bot_current_panel").upsert({telegram_id:privateActor,message_id:sent,update_id:panelUpdate});
      if(!error){if(previousPanel&&previousPanel!==sent)await clearButtons(id,previousPanel);if(editId&&editId!==previousPanel&&editId!==sent)await clearButtons(id,editId);previousPanel=sent;editId=sent;}
      else console.error("Panel tracking failed",error.code);
    }
    return sent;
  };

  try {

    const update = await req.json();

    if(await handleAppointmentCallback(update,supabase,telegram))return new Response("OK");
    const callback = update.callback_query;

    const message = callback
      ? callback.message
      : update.message;

    const sender = callback
      ? callback.from
      : message?.from;

    if (callback?.id) {
      await answerCallback(callback.id);
    }

    if (!message?.chat || !sender) {
      return new Response("OK");
    }

    // SILENT GROUP: all interactive operations are private only.
    if (message.chat.type !== "private") return new Response("OK");

    let rawText = callback
      ? callback.data
      : message.text;

    if (typeof rawText !== "string") {
      return new Response("OK");
    }

    if (
      callback &&
      !CALLBACK_COMMANDS.includes(rawText) && !rawText.startsWith('w:') && !rawText.startsWith('a:') && !rawText.startsWith('z:')
    ) {
      return new Response("OK");
    }

    chatId = message.chat.id;
    if(callback&&message.chat.type==='private')editId=message.message_id;

    const actorId = sender.id;

    const isPrivate =
      message.chat.type === "private";

    const navCommand=isPrivate&&!callback?NAV.find(x=>x[0]===rawText||x[1]===rawText)?.[2]:undefined;
    if(navCommand)rawText=navCommand;
    const args = rawText.trim().split(/\s+/);

    const command = args.shift()!
      .split("@")[0]
      .toLowerCase();

    if (!command.startsWith("/") && !(isPrivate && (!callback || (rawText.startsWith("w:")||rawText.startsWith("a:")||rawText.startsWith("z:"))))) {
      return new Response("OK");
    }

    if (
      !Number.isSafeInteger(actorId) ||
      actorId <= 0 ||
      !Number.isSafeInteger(update.update_id) ||
      update.update_id < 0
    ) {

      return new Response("Bad request", {
        status: 400
      });
    }

    // Own Telegram ID is independent of membership, panel state and database availability.
    if(command==="/myid"){
      const uk=sender.language_code?.startsWith("uk"),en=sender.language_code?.startsWith("en");
      await sendMessage(chatId!, "🐺 LONE WOLF HQ\n\n🆔 Telegram ID: "+String(actorId)+"\n\n"+(uk?"Передай цей номер командиру для прив’язки профілю.":en?"Send this number to your commander to link your profile.":"Передай этот номер командиру для привязки профиля."));
      return new Response("OK");
    }
    if(isPrivate){
      privateActor=actorId;panelUpdate=update.update_id;
      const {data,error}=await supabase.from("bot_current_panel").select("message_id").eq("telegram_id",actorId).maybeSingle();
      if(error)throw error;
      previousPanel=data?.message_id;
      if(callback&&previousPanel&&editId!==previousPanel){
        if(rawText!=="/admin"&&rawText!=="/start"){await clearButtons(chatId!,message.message_id);return new Response("OK");}
      }
      if(callback&&(rawText==="/admin"||rawText==="/start")){
        // Enter from a main menu or an obsolete panel; internal back navigation stays in place.
        const currentText=String(message.text??"");
        if(rawText==="/start"||!previousPanel||editId!==previousPanel||/ОФИЦИАЛЬНЫЙ ШТАБ|ОФІЦІЙНИЙ ШТАБ/.test(currentText)){await clearButtons(chatId!,message.message_id);editId=undefined;}
      }
    }
    lang = sender.language_code?.startsWith('uk') ? 'uk' : 'ru';
    if(isPrivate){const {data,error}=await supabase.from("bot_language_preferences").select("language").eq("telegram_id",actorId).maybeSingle();if(error)throw error;if(data)lang=data.language;}
    if(command==="/language"||command==="/lang_uk"||command==="/lang_ru"){
      if(isPrivate&&(navCommand||command!=="/language")){
        const {data,error}=await supabase.from("Members").select("rank").eq("telegram_id",actorId).eq("is_active",true).maybeSingle();if(error)throw error;
        navMarkup=permanentNav(data?.rank??null,command==="/lang_uk"?"uk":command==="/lang_ru"?"ru":lang);editId=undefined;
      }
      if(!isPrivate){await deliver(chatId!,"🌐 Мова / Язык — відкрий особистий чат / открой личный чат.");return new Response("OK");}
      if(command!=="/language"){lang=command==="/lang_uk"?"uk":"ru";const {error}=await supabase.from("bot_language_preferences").upsert({telegram_id:actorId,language:lang});if(error)throw error;await deliver(chatId!,lang==="uk"?"🇺🇦 Українську мову обрано.":"🔴 Русский язык выбран.",backMenu(false,lang));}
      else await deliver(chatId!,"🌐 Мова / Язык",[[btn("🇺🇦 Українська","/lang_uk"),btn("🔴 Русский","/lang_ru")],...backMenu(false,lang)]);
      return new Response("OK");
    }
    let reply = "";

    let keyboard: Keyboard = backMenu(false,lang);

    let actor: {
      id: number;
      name: string;
      rank: string;
      is_active: boolean;
    } | null = null;

    // IDENTIFICATION

    if (isPrivate) {

      const { data, error } = await supabase
        .from("Members")
        .select("id, name, rank, is_active")
        .eq("telegram_id", actorId)
        .eq("is_active", true)
        .maybeSingle();

      if (error) throw error;

      actor = data;
    }

    // Same rules as the Mini App: a personal block applies to everyone but
    // ALPHA, and a lockdown stops changes for every rank. Errors fail closed.
    const denied=await accessDenied(supabase,actor,rawText,command,!!callback);
    if(denied){
      const uk=lang==="uk";
      await deliver(chatId!,denied==="blocked"
        ?(uk?"⛔ Доступ тимчасово обмежено.":"⛔ Доступ временно ограничен.")
        :(uk?"🛡 Штаб заблоковано. Зміни тимчасово вимкнено.":"🛡 Штаб заблокирован. Изменения временно отключены."),backMenu(false,lang));
      return new Response("OK");
    }

    if(command==="/notifications"||/^\/notice_(voice|games|mlbb|news|all)_(on|off)$/.test(command)){
      if(!actor){await deliver(chatId!,"Доступ только участникам / Лише для учасників",backMenu(false,lang));return new Response("OK");}
      const en=sender.language_code?.startsWith("en")&&lang!=="uk";const t=(ru:string,uk:string,eng:string)=>en?eng:lang==="uk"?uk:ru;
      const change=command.match(/^\/notice_(voice|games|mlbb|news|all)_(on|off)$/);
      if(change){const [,k,v]=change;const enabled=v==="on";if(k==="voice"||k==="all"){const q=await supabase.from("voice_notice_preferences").upsert({member_id:actor.id,enabled});if(q.error)throw q.error;}
      if(k!=="voice"){const q=await supabase.from("lw_notice_preferences").upsert({member_id:actor.id,...(k==="all"?{games:enabled,mlbb:enabled,news:enabled}:{[k]:enabled})});if(q.error)throw q.error;}}
      const [v,n]=await Promise.all([supabase.from("voice_notice_preferences").select("enabled").eq("member_id",actor.id).maybeSingle(),supabase.from("lw_notice_preferences").select("games,mlbb,news").eq("member_id",actor.id).maybeSingle()]);if(v.error||n.error)throw v.error??n.error;
      const items=[["voice",t("Голосовые комнаты","Голосові кімнати","Voice rooms"),v.data?.enabled!==false],["games",t("Приглашения в игры","Запрошення до ігор","Game invites"),n.data?.games!==false],["mlbb",t("Результаты MLBB","Результати MLBB","MLBB results"),n.data?.mlbb!==false],["news",t("Личные объявления","Особисті оголошення","Private announcements"),n.data?.news!==false]];
      const keys:Keyboard=items.map(([k,label,on])=>[btn((on?"🟢 ":"🔕 ")+label,"/notice_"+k+"_"+(on?"off":"on"))]);keys.push([btn(t("🔕 Выключить все","🔕 Вимкнути всі","🔕 Mute all"),"/notice_all_off")],[btn(t("🔔 Включить все","🔔 Увімкнути всі","🔔 Enable all"),"/notice_all_on")],...backMenu(false,lang));
      await deliver(chatId!,t("🔔 Личные уведомления. Нажми категорию для переключения. Сообщения группы и безопасности не отключаются.","🔔 Особисті сповіщення. Натисни категорію для перемикання. Повідомлення групи та безпеки не вимикаються.","🔔 Private notifications. Tap a category to toggle. Group and security messages are unaffected."),keys);return new Response("OK");
    }
    if(isPrivate&&actor?.rank==="ALPHA"){
      const t=(r:string,u:string)=>lang==="uk"?u:r;
      const table=()=>supabase.from("bot_award_drafts");
      const say=(v:string,k:Keyboard)=>deliver(chatId!,v,k);
      const back=[btn("⬅️","/admin")];
      const cancel=[btn(t("Отмена","Скасувати"),"/admin")];
      const confirm=(token:string)=>[[btn(t("✅ Подтвердить","✅ Підтвердити"),"z:ok:"+token),btn(t("Отмена","Скасувати"),"z:cancel:"+token)]];
      const clear=async()=>{const {error}=await table().delete().eq("actor_id",actorId);if(error)throw error;};
      if(rawText.startsWith("/")&&!rawText.startsWith("/award ")&&!rawText.startsWith("/revokeaward "))await clear();
      if(rawText==="/award"||rawText==="/revokeaward"||rawText.startsWith("z:")){
        for(const name of ["bot_admin_drafts","bot_points_drafts"]){const {error}=await supabase.from(name).delete().eq("actor_id",actorId);if(error)throw error;}
        if(rawText==="/award"||/^z:members:\d+$/.test(rawText)){
          const page=rawText==="/award"?0:Number(rawText.split(":")[2]);const {data,error,count}=await supabase.from("Members").select("id,name,rank",{count:"exact"}).eq("is_active",true).order("name").order("id").range(page*12,page*12+11);if(error)throw error;
          const rows:Keyboard=(data??[]).map(m=>[btn(m.name+" · "+rankTitle(m.rank),"z:m:"+m.id)]);const nav:Button[]=[];if(page>0)nav.push(btn("◀️","z:members:"+(page-1)));if((count??0)>(page+1)*12)nav.push(btn("▶️","z:members:"+(page+1)));if(nav.length)rows.push(nav);rows.push(back);await say(t("Выбери бойца","Обери бійця"),rows);
        }else if(/^z:m:\d+$/.test(rawText)){
          const id=Number(rawText.split(":")[2]);const {data,error}=await supabase.from("Members").select("name").eq("id",id).eq("is_active",true).single();if(error)throw error;await say(data.name+"\n"+t("Выбери награду","Обери нагороду"),[...Object.keys(medals).map(k=>[btn(medal(k,lang),"z:k:"+id+":"+k)]),[btn("⬅️","/award")]]);
        }else if(/^z:k:\d+:(week|month|loyalty|combat|team|aamon|loyalty_1)$/.test(rawText)){
          const [, ,id,kind]=rawText.split(":");const {error}=await table().upsert({actor_id:actorId,token:crypto.randomUUID(),payload:{action:"award",member_id:Number(id),kind},stage:"reason",expires_at:new Date(Date.now()+900000).toISOString()});if(error)throw error;await say(medal(kind,lang)+"\n"+t("Введи причину награждения","Введи причину нагородження"),[cancel]);
        }else if(rawText==="/revokeaward"||/^z:rev:\d+$/.test(rawText)){
          const page=rawText==="/revokeaward"?0:Number(rawText.split(":")[2]);const {data,error,count}=await supabase.from("clan_awards").select("id,kind,Members(name)",{count:"exact"}).is("revoked_at",null).order("id",{ascending:false}).range(page*10,page*10+9);if(error)throw error;
          const rows:Keyboard=(data??[]).map(a=>[btn("#"+a.id+" "+(a.Members as any)?.name+" · "+medal(a.kind,lang),"z:r:"+a.id)]);const nav:Button[]=[];if(page>0)nav.push(btn("◀️","z:rev:"+(page-1)));if((count??0)>(page+1)*10)nav.push(btn("▶️","z:rev:"+(page+1)));if(nav.length)rows.push(nav);rows.push(back);await say(t("Выбери награду для отзыва","Обери нагороду для відкликання"),rows);
        }else if(/^z:r:\d+$/.test(rawText)){
          const id=Number(rawText.split(":")[2]);const {data:a,error:e}=await supabase.from("clan_awards").select("kind,reason,Members(name)").eq("id",id).is("revoked_at",null).single();if(e)throw e;const token=crypto.randomUUID();const {error}=await table().upsert({actor_id:actorId,token,payload:{action:"revokeaward",award_id:id},stage:"confirm",expires_at:new Date(Date.now()+900000).toISOString()});if(error)throw error;await say(t("Отозвать награду?","Відкликати нагороду?")+"\n"+(a.Members as any)?.name+" · "+medal(a.kind,lang)+"\n"+a.reason,confirm(token));
        }else if(/^z:(ok|cancel):[0-9a-f-]{36}$/i.test(rawText)&&callback){
          const [,action,token]=rawText.split(":");if(action==="ok"){const {data,error}=await supabase.rpc("confirm_award_draft",{p_actor_id:actorId,p_token:token});if(error)throw error;await say(data.expired?t("Операция истекла","Операція прострочена"):t("✅ Операция выполнена","✅ Операцію виконано"),[back]);}else{const {error}=await table().delete().eq("actor_id",actorId).eq("token",token);if(error)throw error;await say(t("Отменено","Скасовано"),[back]);}
        }return new Response("OK");
      }
      if(!callback&&!rawText.startsWith("/")){
        const {data:d,error}=await table().select("*").eq("actor_id",actorId).eq("stage","reason").gt("expires_at",new Date().toISOString()).maybeSingle();if(error)throw error;
        if(d){const reason=rawText.trim();if(!reason||reason.length>500){await say(t("Причина: 1–500 символов","Причина: 1–500 символів"),[cancel]);return new Response("OK");}const {data:m,error:e}=await supabase.from("Members").select("name").eq("id",d.payload.member_id).eq("is_active",true).single();if(e)throw e;const {data,error:u}=await table().update({payload:{...d.payload,reason},stage:"confirm"}).eq("actor_id",actorId).eq("token",d.token).eq("stage","reason").select("token");if(u)throw u;if(data?.length)await say(t("Подтверди награждение","Підтвердь нагородження")+"\n"+m.name+"\n"+medal(d.payload.kind,lang)+"\n"+reason,confirm(d.token));return new Response("OK");}
      }
    }
    if(rawText.startsWith("z:"))return new Response("OK");
    if(isPrivate&&(command==="/start"||navCommand)){
      if(command==="/start") {navMarkup=permanentNav(actor?.rank??null,lang);editId=undefined;}
      if(navCommand){editId=undefined;
        const {error:e1}=await supabase.from("bot_admin_drafts").delete().eq("actor_id",actorId);if(e1)throw e1;
        const {error:e2}=await supabase.from("bot_points_drafts").delete().eq("actor_id",actorId);if(e2)throw e2;
      }
    }
    if(isPrivate&&actor&&["ALPHA","OFFICER"].includes(actor.rank)){
      if(rawText==="/addpoints"||rawText==="/removepoints"||rawText==="/admin"||rawText==="/start"){const {error}=await supabase.from("bot_admin_drafts").delete().eq("actor_id",actorId);if(error)throw error;}
      if(rawText==="a:new"||rawText.startsWith("a:do:")||rawText==="/admin"||rawText==="/start"){const {error}=await supabase.from("bot_points_drafts").delete().eq("actor_id",actorId);if(error)throw error;}
    }
    if(isPrivate && actor && ["ALPHA","OFFICER"].includes(actor.rank)){
      if(rawText.startsWith("a:")||(!callback&&!rawText.startsWith("/"))||rawText==="/cancel"){
        if(await admin42(actorId,actor.rank,chatId!,rawText,!!callback,update.update_id,lang,deliver))return new Response("OK");
      }
    }
    if(rawText.startsWith("a:"))return new Response("OK");
    if(isPrivate && actor && ["ALPHA","OFFICER"].includes(actor.rank) && (rawText.startsWith("w:") || !rawText.startsWith("/") || ["/addpoints","/removepoints","/cancel"].includes(rawText))) {
      if(await pointsWizard(actorId,actor.rank,chatId!,rawText,!!callback,update.update_id,lang,deliver)) return new Response("OK");
    }
    if(!command.startsWith("/")) return new Response("OK");
    // ADMINISTRATIVE ACCESS

    if (ADMIN_COMMANDS.includes(command)) {

      if (!isPrivate) {

        await deliver(
          chatId!,
          (lang==="uk"?"🔒 Використовуй адміністративні команди ":"🔒 Используй административные команды ") +
          (lang==="uk"?"в особистому чаті з ботом.":"в личном чате с ботом.")
        );

        return new Response("OK");
      }

      if (
        !actor ||
        !["ALPHA", "OFFICER"].includes(actor.rank)
      ) {

        await deliver(
          chatId!,
          (lang==="uk"?"⛔ Доступ заборонено.":"⛔ Доступ запрещён."),
          backMenu(false,lang)
        );

        return new Response("OK");
      }

      if (
        ALPHA_COMMANDS.includes(command) &&
        actor.rank !== "ALPHA"
      ) {

        await deliver(
          chatId!,
          (lang==="uk"?"⛔ Команда доступна лише НАЧАЛЬНИК.":"⛔ Команда доступна только НАЧАЛЬНИК."),
          backMenu(true,lang)
        );

        return new Response("OK");
      }

      keyboard = backMenu(true,lang);
    }

    switch (command) {

      // MAIN MENU

      case "/start":

        reply =
          `🐺 LONE WOLF HQ ${VERSION}\n` +
          "━━━━━━━━━━━━━━━━━━\n\n" +
          (lang==="uk"?"ОФІЦІЙНИЙ ШТАБ КЛАНУ\n\n":"ОФИЦИАЛЬНЫЙ ШТАБ КЛАНА\n\n") +
          (lang==="uk"?`Вітаємо, ${
            actor?.name ??
            sender.first_name ??
            "боец"
          }!\n\n`:`Добро пожаловать, ${
            actor?.name ??
            sender.first_name ??
            "боец"
          }!\n\n`);

        if (actor) {

          reply +=
            (lang==="uk"?`🎖 Звання: ${rankTitle(actor.rank)}\n`:`🎖 Звание: ${rankTitle(actor.rank)}\n`) +
            (lang==="uk"?"🟢 Статус: активний\n\n":"🟢 Статус: активен\n\n");

        } else if (isPrivate) {

          reply +=
            (lang==="uk"?"🔗 Telegram ще не прив’язано ":"🔗 Telegram пока не привязан ") +
            (lang==="uk"?"до активного профілю.\n\n":"к активному профилю.\n\n");
        }

        reply +=
          (lang==="uk"?"Обери потрібний розділ.\n\n":"Выбери необходимый раздел.\n\n") +
          FOOTER;

        keyboard = mainMenu(
          actor?.rank ?? null,
          isPrivate, lang
        );

        break;

      // HELP

      case "/help":

        reply =
          (lang==="uk"?"📋 ДОПОМОГА LONE WOLF HQ\n\n":"📋 ПОМОЩЬ LONE WOLF HQ\n\n") +
          (lang==="uk"?"/start — Головне меню\n":"/start — Главное меню\n") +
          (lang==="uk"?"/members — Особовий склад\n":"/members — Личный состав\n") +
          "/top — Рейтинг\n" +
          (lang==="uk"?"/profile — Мій профіль\n":"/profile — Мой профиль\n") +
          (lang==="uk"?"/ranks — Ієрархія\n":"/ranks — Иерархия\n") +
          "/stats — Статистика\n" +
          "/myid — Telegram ID\n" +
          (lang==="uk"?"/admin — Командування\n\n":"/admin — Командование\n\n") +
          (lang==="uk"?"Для прив’язки профілю надішли ":"Для привязки профиля отправь ") +
          (lang==="uk"?"командиру свій Telegram ID.\n\n":"командиру свой Telegram ID.\n\n") +
          FOOTER;

        break;

      // TELEGRAM ID

      case "/myid":

        if (!isPrivate) {

          reply =
            (lang==="uk"?"🔒 Використовуй /myid в особистому чаті.":"🔒 Используй /myid в личном чате.");

          break;
        }

        reply =
          "🐺 LONE WOLF HQ\n\n" +
          `👤 ${sender.first_name}\n` +
          `🆔 Telegram ID: ${actorId}\n\n` +
          (lang==="uk"?"Передай цей номер командиру ":"Передай этот номер командиру ") +
          (lang==="uk"?"для прив’язки профілю.":"для привязки профиля.");

        break;

      // MEMBERS

      case "/members": {

        const { data, error } = await supabase
          .from("Members")
          .select("id, name, rank, points")
          .eq("is_active", true)
          .order("name")
          .order("id");

        if (error) throw error;

        reply = (lang==="uk"?"🐺 СКЛАД LONE WOLF\n\n":"🐺 СОСТАВ LONE WOLF\n\n");

        reply += (data ?? []).map(m =>
          `ID: ${m.id} | ${m.name}\n` +
          `🎖 ${rankTitle(m.rank)} | ${m.points} pts`
        ).join("\n\n");

        reply +=
          (lang==="uk"?`\n\n👥 Усього: ${data?.length ?? 0}`:`\n\n👥 Всего: ${data?.length ?? 0}`);

        break;
      }

      // TOP 10

      case "/top": {

        const { data, error } = await supabase
          .from("Members")
          .select("name, rank, points")
          .eq("is_active", true)
          .order("points", {
            ascending: false
          })
          .order("name")
          .order("id")
          .limit(10);

        if (error) throw error;

        reply = "🏆 TOP 10 LONE WOLF\n\n";

        reply += (data ?? []).map((m, i) =>
          `${["🥇", "🥈", "🥉"][i] ?? `${i + 1}.`} ` +
          `${m.name} — ${m.points} pts`
        ).join("\n");

        break;
      }

      // RANKS

      case "/ranks":

        reply =
          (lang==="uk"?"🎖 ІЄРАРХІЯ LONE WOLF\n\n":"🎖 ИЕРАРХИЯ LONE WOLF\n\n") +
          "🐺 НАЧАЛЬНИК\n" +
          (lang==="uk"?"⚔️ OFFICER — Офіцер\n":"⚔️ OFFICER — Офицер\n") +
          (lang==="uk"?"💎 ELITA — Від 600 pts\n":"💎 ELITA — От 600 pts\n") +
          (lang==="uk"?"🎖 VÉTÉRAN — Від 100 pts\n":"🎖 VÉTÉRAN — От 100 pts\n") +
          (lang==="uk"?"🛡 RECRUE — Від 0 pts\n\n":"🛡 RECRUE — От 0 pts\n\n") +
          (lang==="uk"?"ELITA та VÉTÉRAN присвоюються ":"ELITA и VÉTÉRAN присваиваются ") +
          (lang==="uk"?"автоматично.\n\n":"автоматически.\n\n") +
          (lang==="uk"?"Офіцерів призначає НАЧАЛЬНИК.\n\n":"Офицеров назначает НАЧАЛЬНИК.\n\n") +
          FOOTER;

        break;

      // PROFILE

      case "/profile": {

        if (!isPrivate) {

          reply =
            (lang==="uk"?"🔒 Відкрий профіль в особистому чаті.":"🔒 Открой профиль в личном чате.");

          break;
        }

        const { data, error } = await supabase
          .from("Members")
          .select("id, name, rank, points, is_active")
          .eq("telegram_id", actorId)
          .maybeSingle();

        if (error) throw error;

        if (!data) {

          reply =
            (lang==="uk"?"⚠️ Telegram ще не прив’язано.\n\n":"⚠️ Telegram ещё не привязан.\n\n") +
            (lang==="uk"?"Використовуй /myid та передай ":"Используй /myid и передай ") +
            "номер командиру.";

          keyboard = [
            [btn((lang==="uk"?"🆔 Мій Telegram ID":"🆔 Мой Telegram ID"), "/myid")],
            ...backMenu(false,lang)
          ];

          break;
        }

        if (!data.is_active) {

          reply =
            (lang==="uk"?"📦 Твій профіль перебуває в архіві.\n":"📦 Твой профиль находится в архиве.\n") +
            (lang==="uk"?"Звернися до командира.":"Обратись к командиру.");

          break;
        }

        const points = data.points;

        reply =
          (lang==="uk"?"🐺 ОСОБИСТИЙ ПРОФІЛЬ\n":"🐺 ЛИЧНЫЙ ПРОФИЛЬ\n") +
          "━━━━━━━━━━━━━━━━━━\n\n" +
          (lang==="uk"?`👤 Ім’я: ${data.name}\n`:`👤 Имя: ${data.name}\n`) +
          `🆔 ID: ${data.id}\n` +
          (lang==="uk"?`🎖 Звання: ${rankTitle(data.rank)}\n`:`🎖 Звание: ${rankTitle(data.rank)}\n`) +
          (lang==="uk"?`🏆 Бали: ${points}\n`:`🏆 Очки: ${points}\n`) +
          (lang==="uk"?"🟢 Статус: активний\n":"🟢 Статус: активен\n");

        const awards=await supabase.from("clan_awards").select("kind,reason").eq("member_id",data.id).is("revoked_at",null).order("id",{ascending:false}).limit(10);if(awards.error)throw awards.error;reply+="\n\n"+(lang==="uk"?"Нагороди":"Награды")+":\n"+((awards.data??[]).map(a=>medal(a.kind,lang)+" · "+a.reason).join("\n")||"—");
        let target = 0;
        let nextRank = "";

        if (data.rank === "RECRUE") {
          target = 100;
          nextRank = "VÉTÉRAN";
        }

        if (data.rank === "VÉTÉRAN") {
          target = 600;
          nextRank = "ELITA";
        }

        if (target > 0) {

          const percent = Math.max(
            0,
            Math.min(
              100,
              Math.floor(points / target * 100)
            )
          );

          const filled = Math.floor(percent / 10);

          reply +=
            `\n📈 До ${nextRank}:\n` +
            "■".repeat(filled) +
            "□".repeat(10 - filled) +
            ` ${percent}%\n` +
            (lang==="uk"?`Залишилося: ${
              Math.max(0, target - points)
            } pts`:`Осталось: ${
              Math.max(0, target - points)
            } pts`);
        }

        if (data.rank === "ELITA") {

          reply +=
            (lang==="uk"?"\n💎 Найвище звання за балами.":"\n💎 Высшее звание по очкам.");
        }

        if (
          ["ALPHA", "OFFICER"].includes(data.rank)
        ) {

          reply += (lang==="uk"?"\n🛡 Член командування.":"\n🛡 Член командования.");

          keyboard = backMenu(true,lang);
        }

        break;
      }

      case "/awards": {
        if(!isPrivate||!actor){reply=lang==="uk"?"Доступ лише учасникам":"Доступ только участникам";break;}
        const {data,error}=await supabase.from("clan_awards").select("id,kind,reason,created_at,Members!inner(name,is_active)").eq("Members.is_active",true).is("revoked_at",null).order("id",{ascending:false}).limit(30);if(error)throw error;
        reply=(lang==="uk"?"🏅 ЗАЛА СЛАВИ":"🏅 ЗАЛ СЛАВЫ")+"\n\n"+((data??[]).map(a=>"#"+a.id+" · "+(a.Members as any).name+" · "+medal(a.kind,lang)+"\n"+a.reason).join("\n\n")||"—");break;
      }
      case "/award":
      case "/revokeaward": {
        const giving=command==="/award";const reason=args.slice(2).join(" ").trim();
        if(!validId(args[0])||(giving&&(!Object.hasOwn(medals,args[1])||!reason||reason.length>500))||(!giving&&args.length!==1)){
          reply=giving?(lang==="uk"?"Видача нагороди":"Выдача награды")+"\n/award ID week|month|loyalty|combat|team|aamon|loyalty_1 причина":(lang==="uk"?"Відкликання нагороди":"Отзыв награды")+"\n/revokeaward ID";
          keyboard=[[btn(lang==="uk"?"Склад":"Состав","/members"),btn(lang==="uk"?"Зала слави":"Зал славы","/awards")],...backMenu(true,lang)];break;
        }
        const payload=giving?{action:"award",member_id:Number(args[0]),kind:args[1],reason}:{action:"revokeaward",award_id:Number(args[0])};
        const token=crypto.randomUUID();const {error}=await supabase.from("bot_award_drafts").upsert({actor_id:actorId,token,payload,stage:"confirm",expires_at:new Date(Date.now()+900000).toISOString()});if(error)throw error;
        reply=(lang==="uk"?"Підтвердити?":"Подтвердить?")+"\n"+(giving?medal(args[1],lang)+" · ID "+args[0]+"\n"+reason:"#"+args[0]);
        keyboard=[[btn("✅","z:ok:"+token),btn("❌","z:cancel:"+token)]];break;
      }
      // STATISTICS

      case "/stats":
      case "/stats_week":
      case "/stats_month":
      case "/stats_all": {
        const t=(r:string,u:string)=>lang==="uk"?u:r;
        if(!isPrivate||!actor){reply=t("Статистика доступна участникам в личном чате.","Статистика доступна учасникам в особистому чаті.");break;}
        const period=command==="/stats_month"?"month":command==="/stats_all"?"all":"week";
        const {data,error}=await supabase.rpc("clan_stats_54");if(error)throw error;
        const rows=data.periods[period]??[];const sum=(k:string)=>rows.reduce((a:number,r:any)=>a+Number(r[k]),0);
        const fmt=(r:any)=>"+"+r.earned+" / −"+r.lost+" · "+t("итог","підсумок")+" "+(r.earned-r.lost);
        const own=rows.find((r:any)=>r.id===actor!.id);
        const candidate=(k:string)=>data.periods[k]?.find((r:any)=>r.earned>0)?.name??"—";
        reply="📊 LONE WOLF HQ 5.4\n"+(period==="week"?t("Неделя","Тиждень"):period==="month"?t("Месяц","Місяць"):t("Всё время","Увесь час"))+"\n\n"+t("Начислено","Нараховано")+": +"+sum("earned")+"\n"+t("Списано","Списано")+": −"+sum("lost")+"\n"+t("Операции","Операції")+": "+sum("operations")+"\n\n🏆 TOP 5\n"+(rows.filter((r:any)=>r.earned>0).slice(0,5).map((r:any,i:number)=>(i+1)+". "+r.name+" · "+fmt(r)).join("\n")||"—")+"\n\n"+t("Моя динамика","Моя динаміка")+": "+(own?fmt(own):"—")+"\n"+t("Кандидат недели","Кандидат тижня")+": "+candidate("week")+"\n"+t("Кандидат месяца","Кандидат місяця")+": "+candidate("month")+"\n\n"+["ALPHA","OFFICER","ELITA","VÉTÉRAN","RECRUE"].map(k=>rankTitle(k)+": "+rows.filter((r:any)=>r.rank===k).length).join("\n")+"\n\n"+t("Динамика клана (30 дней)","Динаміка клану (30 днів)")+"\n"+(data.daily.map((r:any)=>r.activity_date+": "+(r.net>0?"+":"")+r.net).join("\n")||"—");
        if(["ALPHA","OFFICER"].includes(actor.rank))reply+="\n\n"+t("Операции командования (всё время)","Операції командування (увесь час)")+"\n"+data.command.map((r:any)=>r.actor_name+": "+r.operations).join("\n");
        keyboard=[[btn(t("Неделя","Тиждень"),"/stats_week"),btn(t("Месяц","Місяць"),"/stats_month"),btn(t("Всё время","Увесь час"),"/stats_all")],...backMenu(false,lang)];break;
      }

      // ADMIN PANEL

      case "/admin":

        reply =
          (lang==="uk"?"🛡 КОМАНДУВАННЯ LONE WOLF\n":"🛡 КОМАНДОВАНИЕ LONE WOLF\n") +
          "━━━━━━━━━━━━━━━━━━\n\n" +
          `👤 ${actor!.name}\n` +
          `🎖 ${rankTitle(actor!.rank)}\n\n` +
          (
            actor!.rank === "ALPHA"
              ? (lang==="uk"?"🔓 Повний адміністративний доступ":"🔓 Полный административный доступ")
              : (lang==="uk"?"🔓 Офіцерський доступ":"🔓 Офицерский доступ")
          ) +
          (lang==="uk"?"\n\nОбери потрібну дію.\n\n":"\n\nВыбери необходимое действие.\n\n") +
          FOOTER;

        keyboard = adminMenu(actor!.rank,lang);

        break;

      // HISTORY

      case "/history": {

        if (!validId(args[0])) {

          reply =
            (lang==="uk"?"📜 ІСТОРІЯ ГРАВЦЯ\n\n":"📜 ИСТОРИЯ ИГРОКА\n\n") +
            (lang==="uk"?"Надішли команду з ID гравця:\n\n":"Отправь команду с ID игрока:\n\n") +
            "/history ID\n\n" +
            (lang==="uk"?"Приклад: /history 23":"Пример: /history 23");

          keyboard = [
            [btn((lang==="uk"?"👥 Список гравців":"👥 Список игроков"), "/members")],
            ...backMenu(true,lang)
          ];

          break;
        }

        const memberId = Number(args[0]);

        const { data, error } = await supabase
          .from("points_history")
          .select(
            "points, reason, actor_name, created_at"
          )
          .eq("member_id", memberId)
          .order("created_at", {
            ascending: false
          })
          .order("id", {
            ascending: false
          })
          .limit(10);

        if (error) throw error;

        reply =
          (lang==="uk"?`📜 ІСТОРІЯ ГРАВЦЯ №${memberId}\n\n`:`📜 ИСТОРИЯ ИГРОКА №${memberId}\n\n`);

        if (!data?.length) {

          reply += (lang==="uk"?"Історія поки порожня.":"История пока пуста.");

        } else {

          reply += data.map(h =>
            `${h.points > 0 ? "+" : ""}${h.points} pts\n` +
            `Причина: ${h.reason ?? "Не указана"}\n` +
            (lang==="uk"?`Хто: ${h.actor_name ?? "Manual update"}\n`:`Кто: ${h.actor_name ?? "Manual update"}\n`) +
            new Date(h.created_at).toLocaleString(
              "ru-RU",
              { timeZone: "Europe/Paris" }
            )
          ).join("\n\n");
        }

        break;
      }

      // POINTS MANAGEMENT

      case "/addpoints":
      case "/removepoints": {

        const adding =
          command === "/addpoints";

        const memberId = Number(args[0]);
        const amount = Number(args[1]);

        const reason =
          args.slice(2).join(" ").trim();

        if (
          !validId(args[0]) ||
          !validId(args[1]) ||
          amount > 2147483647 ||
          !reason ||
          reason.length > 500
        ) {

          reply =
            (
              adding
                ? (lang==="uk"?"➕ НАРАХУВАННЯ БАЛІВ":"➕ НАЧИСЛЕНИЕ ОЧКОВ")
                : (lang==="uk"?"➖ СПИСАННЯ БАЛІВ":"➖ СПИСАНИЕ ОЧКОВ")
            ) +
            (lang==="uk"?"\n\nНадішли команду:\n\n":"\n\nОтправь команду:\n\n") +
            (lang==="uk"?`${command} ID бали причина\n\n`:`${command} ID очки причина\n\n`) +
            (lang==="uk"?`Приклад:\n${command} 23 20 Перемога`:`Пример:\n${command} 23 20 Победа`);

          keyboard = [
            [btn((lang==="uk"?"👥 Список гравців":"👥 Список игроков"), "/members")],
            ...backMenu(true,lang)
          ];

          break;
        }

        const delta = adding
          ? amount
          : -amount;

        const { data, error } = await supabase.rpc(
          "process_points_update",
          {
            p_update_id: update.update_id,
            p_actor_id: actorId,
            p_member_id: memberId,
            p_delta: delta,
            p_reason: reason
          }
        );

        if (error) {

          console.error(
            "POINTS ERROR:",
            error.code,
            error.message
          );

          reply = databaseError(error.message,lang);

          break;
        }

        if (data?.duplicate) {

          reply =
            (lang==="uk"?"ℹ️ Цю операцію вже оброблено.":"ℹ️ Эта операция уже обработана.");

          break;
        }

        reply =
          "🐺 LONE WOLF HQ\n\n" +
          (
            adding
              ? (lang==="uk"?"✅ Бали нараховано\n\n":"✅ Очки начислены\n\n")
              : (lang==="uk"?"✅ Бали списано\n\n":"✅ Очки списаны\n\n")
          ) +
          (lang==="uk"?`👤 Гравець: ${data.name}\n`:`👤 Игрок: ${data.name}\n`) +
          (lang==="uk"?`Було: ${data.old_points} pts\n`:`Было: ${data.old_points} pts\n`) +
          (lang==="uk"?`Зміна: ${delta > 0 ? "+" : ""}${delta} pts\n`:`Изменение: ${delta > 0 ? "+" : ""}${delta} pts\n`) +
          `🏆 Баланс: ${data.points} pts\n` +
          (lang==="uk"?`🎖 Звання: ${rankTitle(data.rank)}\n\n`:`🎖 Звание: ${rankTitle(data.rank)}\n\n`) +
          `Причина: ${data.reason}\n` +
          (lang==="uk"?`Відповідальний: ${data.actor}`:`Ответственный: ${data.actor}`);

        break;
      }

      // ARCHIVE

      case "/archive": {

        const { data, error } = await supabase
          .from("Members")
          .select("id, name, rank, points, left_at")
          .eq("is_active", false)
          .order("left_at", {
            ascending: false
          });

        if (error) throw error;

        reply = (lang==="uk"?"📦 АРХІВ LONE WOLF\n\n":"📦 АРХИВ LONE WOLF\n\n");

        if (!data?.length) {

          reply += (lang==="uk"?"Архів поки порожній.":"Архив пока пуст.");

          break;
        }

        reply += data.map(m =>
          `🆔 ${m.id} | ${m.name}\n` +
          `🎖 ${rankTitle(m.rank)} | ${m.points} pts\n` +
          (lang==="uk"?`Дата виходу: ${
            m.left_at
              ? new Date(m.left_at).toLocaleDateString(
                  "ru-RU",
                  { timeZone: "Europe/Paris" }
                )
              : "Не вказано"
          }`:`Дата выхода: ${
            m.left_at
              ? new Date(m.left_at).toLocaleDateString(
                  "ru-RU",
                  { timeZone: "Europe/Paris" }
                )
              : "Не указана"
          }`)
        ).join("\n\n");

        reply +=
          (lang==="uk"?`\n\nУсього в архіві: ${data.length}`:`\n\nВсего в архиве: ${data.length}`);

        keyboard = [
          [btn((lang==="uk"?"♻️ Відновити":"♻️ Восстановить"), "/restore")],
          ...backMenu(true,lang)
        ];

        break;
      }

      // ALPHA COMMANDS

      case "/addmember":
      case "/removemember":
      case "/restore":
      case "/bind":
      case "/unbind":
      case "/promote":
      case "/demote": {

        let memberId: number | null = null;
        let name: string | null = null;
        let telegramId: number | null = null;

        const instructions: Record<string, string> = {

          "/addmember":
            (lang==="uk"?"➕ ДОДАВАННЯ УЧАСНИКА\n\n":"➕ ДОБАВЛЕНИЕ УЧАСТНИКА\n\n") +
            (lang==="uk"?"/addmember Ім’я":"/addmember Имя"),

          "/removemember":
            (lang==="uk"?"📦 ВИКЛЮЧЕННЯ УЧАСНИКА\n\n":"📦 ИСКЛЮЧЕНИЕ УЧАСТНИКА\n\n") +
            "/removemember ID\n\n" +
            (lang==="uk"?"Бали та історія зберігаються.":"Очки и история сохраняются."),

          "/restore":
            (lang==="uk"?"♻️ ВІДНОВЛЕННЯ\n\n":"♻️ ВОССТАНОВЛЕНИЕ\n\n") +
            "/restore ID",

          "/bind":
            (lang==="uk"?"🔗 ПРИВ’ЯЗКА TELEGRAM\n\n":"🔗 ПРИВЯЗКА TELEGRAM\n\n") +
            "/bind ID TelegramID",

          "/unbind":
            (lang==="uk"?"🔓 ВІДВ’ЯЗКА TELEGRAM\n\n":"🔓 ОТВЯЗКА TELEGRAM\n\n") +
            "/unbind ID",

          "/promote":
            (lang==="uk"?"🎖 ПРИЗНАЧЕННЯ ОФІЦЕРА\n\n":"🎖 НАЗНАЧЕНИЕ ОФИЦЕРА\n\n") +
            "/promote ID",

          "/demote":
            (lang==="uk"?"⬇️ ЗНЯТТЯ ОФІЦЕРА\n\n":"⬇️ СНЯТИЕ ОФИЦЕРА\n\n") +
            "/demote ID"
        };

        if (command === "/addmember") {

          name = args.join(" ").trim();

          if (
            !name || name.length < 2 ||
            name.length > 50
          ) {

            reply = instructions[command];

            break;
          }

        } else {

          if (!validId(args[0])) {

            reply = instructions[command];

            keyboard = [
              [btn((lang==="uk"?"👥 Список гравців":"👥 Список игроков"), "/members")],
              ...backMenu(true,lang)
            ];

            break;
          }

          memberId = Number(args[0]);
        }

        if (command === "/bind") {

          if (
            !validId(args[1]) ||
            args.length !== 2
          ) {

            reply = instructions[command];

            break;
          }

          telegramId = Number(args[1]);

        } else if (
          command !== "/addmember" &&
          args.length !== 1
        ) {

          reply = instructions[command];

          break;
        }

        const { data, error } = await supabase.rpc(
          "process_admin_update",
          {
            p_update_id: update.update_id,
            p_actor_id: actorId,
            p_action: command.slice(1),
            p_member_id: memberId,
            p_name: name,
            p_telegram_id: telegramId
          }
        );

        if (error) {

          console.error(
            "ADMIN ERROR:",
            error.code,
            error.message
          );

          reply = databaseError(error.message,lang);

          break;
        }

        if (data?.duplicate) {

          reply =
            (lang==="uk"?"ℹ️ Цю операцію вже оброблено.":"ℹ️ Эта операция уже обработана.");

          break;
        }

        reply =
          `🐺 LONE WOLF HQ ${VERSION}\n\n`;

        switch (command) {

          case "/addmember":

            reply +=
              (lang==="uk"?"✅ Нового учасника зареєстровано.\n\n":"✅ Новый участник зарегистрирован.\n\n") +
              `👤 ${data.name}\n` +
              `🆔 ID: ${data.id}\n` +
              `🎖 ${rankTitle(data.rank)}\n` +
              `🏆 ${data.points} pts\n` +
              (lang==="uk"?"🟢 Статус: активний":"🟢 Статус: активен");

            break;

          case "/removemember":

            reply +=
              (lang==="uk"?"✅ Учасника виключено.\n\n":"✅ Участник исключён.\n\n") +
              `👤 ${data.name}\n` +
              `🆔 ID: ${data.id}\n` +
              (lang==="uk"?"📦 Профіль в архіві.\n":"📦 Профиль в архиве.\n") +
              (lang==="uk"?"🔒 Адміністративний доступ закрито.\n":"🔒 Административный доступ закрыт.\n") +
              (lang==="uk"?"📜 Бали та історію збережено.":"📜 Очки и история сохранены.");

            break;

          case "/restore":

            reply +=
              (lang==="uk"?"✅ Учасника відновлено.\n\n":"✅ Участник восстановлен.\n\n") +
              `👤 ${data.name}\n` +
              `🆔 ID: ${data.id}\n` +
              `🎖 ${rankTitle(data.rank)}\n` +
              `🏆 ${data.points} pts\n` +
              (lang==="uk"?"🟢 Статус: активний\n\n":"🟢 Статус: активен\n\n") +
              (lang==="uk"?"Вітаємо з поверненням до зграї!":"Добро пожаловать обратно в стаю!");

            break;

          case "/bind":

            reply +=
              (lang==="uk"?"✅ Telegram прив’язано.\n\n":"✅ Telegram привязан.\n\n") +
              `👤 ${data.name}\n` +
              `🆔 ID: ${data.id}\n` +
              `🔗 Telegram ID: ${data.telegram_id}`;

            break;

          case "/unbind":

            reply +=
              (lang==="uk"?"✅ Telegram відв’язано.\n\n":"✅ Telegram отвязан.\n\n") +
              `👤 ${data.name}\n` +
              `🆔 ID: ${data.id}`;

            break;

          case "/promote":

            reply +=
              (lang==="uk"?"🎖 ПРИЗНАЧЕННЯ ОФІЦЕРА\n\n":"🎖 НАЗНАЧЕНИЕ ОФИЦЕРА\n\n") +
              `👤 ${data.name}\n` +
              `🆔 ID: ${data.id}\n` +
              (lang==="uk"?`Попереднє звання: ${data.old_rank}\n`:`Прежнее звание: ${data.old_rank}\n`) +
              (lang==="uk"?`Нове звання: ${data.new_rank}\n\n`:`Новое звание: ${data.new_rank}\n\n`) +
              (lang==="uk"?"🔓 Повноваження надано.":"🔓 Полномочия предоставлены.");

            break;

          case "/demote":

            reply +=
              (lang==="uk"?"✅ Офіцерські повноваження знято.\n\n":"✅ Офицерские полномочия сняты.\n\n") +
              `👤 ${data.name}\n` +
              `🆔 ID: ${data.id}\n` +
              (lang==="uk"?`🎖 Нове звання: ${data.new_rank}\n`:`🎖 Новое звание: ${data.new_rank}\n`) +
              (lang==="uk"?`🏆 Бали: ${data.points}`:`🏆 Очки: ${data.points}`);

            break;
        }

        reply += "\n\n" + FOOTER;

        break;
      }

      default:

        reply =
          (lang==="uk"?"Невідома команда.\n":"Неизвестная команда.\n") +
          (lang==="uk"?"Використовуй /help":"Используй /help");
    }

    if (reply && chatId !== undefined) {

      await deliver(
        chatId,
        reply,
        keyboard
      );
    }

    return new Response("OK");

  } catch (error) {

    console.error(
      "BOT ERROR:",
      error instanceof Error
        ? error.message
        : JSON.stringify(error)
    );

    if (chatId !== undefined) {

      try {

        await deliver(
          chatId,
          (lang==="uk"?"⚠️ Помилка виконання команди. ":"⚠️ Ошибка выполнения команды. ") +
          (lang==="uk"?"Перед повтором перевір результат.":"Перед повтором проверь результат."),
          backMenu(false,lang)
        );

      } catch {

        console.error("Notification failed");
      }
    }

    return new Response("OK");
  }
});
