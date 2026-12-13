const voiceRooms=[["general","Общий канал","Загальний канал",30],["command","Командование","Командування",10],["alpha","Отряд ALPHA","Загін ALPHA",10],["bravo","Отряд BRAVO","Загін BRAVO",10],["charlie","Отряд CHARLIE","Загін CHARLIE",10],["training","Тренировочная","Тренувальна",10],["afk","AFK","AFK",30]];
let voiceRoom=null,voiceId=null,voiceBusy=false;
const voiceStatus=v=>document.getElementById("voice-status").textContent=v;
function voiceRender(){
 const el=document.getElementById("voice-rooms");el.replaceChildren();const reserve=document.getElementById("voice-reserve-rooms");if(reserve)reserve.replaceChildren();
 for(const [id,ru,uk,cap] of voiceRooms){if(id==="command"&&!["ALPHA","OFFICER"].includes(state?.me?.rank))continue;const b=document.createElement("button");b.textContent=(id==="command"?"🔒 ":"🔊 ")+tr(ru,uk)+" · "+cap;b.disabled=voiceBusy||voiceId===id;b.onclick=()=>voiceJoin(id);el.append(b);const ext=document.createElement("button");ext.textContent="🌐 "+tr(ru,uk);ext.disabled=voiceBusy;ext.onclick=()=>voiceExternal(id);if(reserve)reserve.append(ext);}
 const mic=document.getElementById("voice-mic");mic.disabled=!voiceRoom||voiceBusy||voiceId==="afk";mic.style.background=voiceRoom?.localParticipant.isMicrophoneEnabled?"#214b32":"#332323";mic.textContent=voiceRoom?.localParticipant.isMicrophoneEnabled?"🎙 "+tr("Выключить микрофон","Вимкнути мікрофон"):"🔇 "+tr("Включить микрофон","Увімкнути мікрофон");
 const people=document.getElementById("voice-people");people.replaceChildren();if(voiceRoom){for(const p of [voiceRoom.localParticipant,...voiceRoom.remoteParticipants.values()]){const e=document.createElement("p");e.textContent=(p.isSpeaking?"🟢 ":"⚪ ")+(p.name||p.identity)+(p.isMicrophoneEnabled?" 🎙":" 🔇");people.append(e);}}
}
async function voiceDisconnect(){const r=voiceRoom;voiceRoom=null;voiceId=null;if(r)await r.disconnect();document.getElementById("voice-audio").replaceChildren();}
async function voiceLeave(){if(voiceBusy)return;voiceBusy=true;try{await voiceDisconnect();voiceStatus(tr("Отключено","Відключено"));}finally{voiceBusy=false;voiceRender();}}
async function voiceJoin(id){if(voiceBusy)return;voiceBusy=true;voiceRender();try{
 await voiceDisconnect();voiceStatus(tr("Подключение…","Підключення…"));
 if(!window.LivekitClient)throw Error("sdk");
 const res=await fetch("https://ncbsueoengjrqeovushl.supabase.co/functions/v1/voice-api",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,room:id})});const d=await res.json();if(!res.ok)throw Error(d.error||"server");
 const L=window.LivekitClient;const r=new L.Room();voiceRoom=r;voiceId=id;
 r.on(L.RoomEvent.TrackSubscribed,(track)=>{if(track.kind==="audio"){const el=track.attach();el.autoplay=true;document.getElementById("voice-audio").append(el);}});
 r.on(L.RoomEvent.TrackUnsubscribed,track=>track.detach().forEach(e=>e.remove()));
 for(const event of [L.RoomEvent.ParticipantConnected,L.RoomEvent.ParticipantDisconnected,L.RoomEvent.ActiveSpeakersChanged,L.RoomEvent.TrackMuted,L.RoomEvent.TrackUnmuted,L.RoomEvent.LocalTrackPublished,L.RoomEvent.LocalTrackUnpublished])r.on(event,voiceRender);
 r.on(L.RoomEvent.Reconnecting,()=>{if(voiceRoom===r)voiceStatus(tr("Переподключение…","Перепідключення…"));});
 r.on(L.RoomEvent.Reconnected,()=>{if(voiceRoom===r){voiceStatus(tr("Связь восстановлена","Зв’язок відновлено"));voiceRender();}});
 r.on(L.RoomEvent.Disconnected,()=>{if(voiceRoom===r){voiceRoom=null;voiceId=null;document.getElementById("voice-audio").replaceChildren();voiceStatus(tr("Связь завершена","Зв’язок завершено"));voiceRender();}});
 await r.connect(d.url,d.token);try{await r.startAudio();}catch{}voiceStatus(tr("Подключено · микрофон выключен","Підключено · мікрофон вимкнено"));
 }catch(e){await voiceDisconnect();voiceStatus(voiceError(e));}finally{voiceBusy=false;voiceRender();}}

async function voiceCopy(){
 const field=document.getElementById("voice-copy-field");if(!field.value)return;
 try{await navigator.clipboard.writeText(field.value);voiceStatus("Ссылка скопирована. Откройте Safari вручную в течение 90 секунд.");}
 catch{field.hidden=false;field.style.display="block";field.focus();field.select();voiceStatus("Скопируйте ссылку из поля вручную.");}
}
async function voiceExternal(id){
 if(voiceBusy)return;voiceBusy=true;voiceRender();
 try{await voiceDisconnect();const res=await fetch("https://ncbsueoengjrqeovushl.supabase.co/functions/v1/voice-api",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,room:id,external:true})});const d=await res.json();if(!res.ok)throw Error(d.error);
 const a=document.getElementById("voice-external-link");a.href="https://denys877.github.io/lone-wolf-hq/voice.html#"+encodeURIComponent(d.pass);a.hidden=false;const copy=document.getElementById("voice-copy");copy.hidden=false;copy.style.display="block";const field=document.getElementById("voice-copy-field");field.value=a.href;field.hidden=true;field.style.display="none";a.onclick=e=>{e.preventDefault();tg.openLink(a.href);a.hidden=true;a.removeAttribute("href");};voiceStatus(tr("Пропуск готов на 90 секунд. Нажмите открыть браузер.","Перепустка готова на 90 секунд. Відкрийте браузер."));
 }catch(e){voiceStatus("External voice: "+e.message);}finally{voiceBusy=false;voiceRender();}
}
async function voiceTestMic(){
 const el=document.getElementById("voice-diagnostic");
 if(voiceBusy)return;
 if(voiceRoom?.localParticipant.isMicrophoneEnabled){el.textContent="Выключите микрофон перед тестом";return;}
 voiceBusy=true;voiceRender();
 let stream;
 try{
 el.textContent="HTTPS: "+window.isSecureContext+"\nMediaDevices: "+Boolean(navigator.mediaDevices?.getUserMedia)+"\n";
 if(!navigator.mediaDevices?.getUserMedia)throw Error("getUserMedia unavailable");
 stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
 el.textContent=tr("Микрофон доступен ✓","Мікрофон доступний ✓");
 }catch(e){el.textContent=voiceError(e);}
 finally{stream?.getTracks().forEach(t=>t.stop());voiceBusy=false;voiceRender();}
}
async function voiceMic(){if(!voiceRoom||voiceBusy||voiceId==="afk")return;voiceBusy=true;voiceRender();try{await voiceRoom.localParticipant.setMicrophoneEnabled(!voiceRoom.localParticipant.isMicrophoneEnabled);voiceStatus(voiceRoom.localParticipant.isMicrophoneEnabled?tr("Микрофон включён","Мікрофон увімкнено"):tr("Микрофон выключен","Мікрофон вимкнено"));}catch(e){voiceStatus(voiceError(e));}finally{voiceBusy=false;voiceRender();}}
async function voiceAudio(){try{await voiceRoom?.startAudio();}catch{voiceStatus(tr("Не удалось включить звук","Не вдалося увімкнути звук"));}}

function voiceError(e){const name=String(e?.name||"");const msg=String(e?.message||e);if(name==="NotAllowedError"||/permission|denied|notallowed/i.test(msg))return tr("Нет доступа к микрофону. Открой профиль бота → Allow access to → Microphone, затем перезапусти штаб.","Немає доступу до мікрофона. Відкрий профіль бота → Allow access to → Microphone, потім перезапусти штаб.");if(name==="NotReadableError")return tr("Микрофон занят или недоступен. Закрой другие голосовые приложения.","Мікрофон зайнятий або недоступний. Закрий інші голосові застосунки.");return tr("Ошибка связи: ","Помилка зв’язку: ")+msg.slice(0,120);}
