async function voiceNoticeRequest(action,room="general",enabled){const r=await fetch("https://ncbsueoengjrqeovushl.supabase.co/functions/v1/voice-api",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,room,action,enabled}),signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error("notice");return r.json();}
async function voiceNoticeToggle(b){b.disabled=true;try{const current=await voiceNoticeRequest("notice_settings");const next=await voiceNoticeRequest("notice_settings","general",!current.enabled);b.textContent=next.enabled?tr("Telegram-уведомления: ВКЛ","Telegram-сповіщення: УВІМК"):tr("Telegram-уведомления: ВЫКЛ","Telegram-сповіщення: ВИМК");}catch{b.textContent=tr("Не удалось изменить уведомления","Не вдалося змінити сповіщення");}finally{b.disabled=false;}}
let voiceSdkPromise=null;
function voiceLoadSdk(){
 if(window.LivekitClient?.Room)return Promise.resolve(window.LivekitClient);
 if(voiceSdkPromise)return voiceSdkPromise;
 voiceSdkPromise=new Promise((resolve,reject)=>{
  const script=document.createElement("script");
  script.src="https://cdn.jsdelivr.net/npm/livekit-client@2.15.6/dist/livekit-client.umd.min.js";
  let timer;
  const fail=()=>{clearTimeout(timer);script.remove();reject(Error(tr("Не удалось загрузить голосовой модуль. Повторите попытку.","Не вдалося завантажити голосовий модуль. Спробуйте ще раз.")));};
  script.onload=()=>{clearTimeout(timer);if(window.LivekitClient?.Room)resolve(window.LivekitClient);else fail();};
  script.onerror=fail;timer=setTimeout(fail,20000);document.head.append(script);
 }).catch(e=>{voiceSdkPromise=null;throw e;});
 return voiceSdkPromise;
}
const voiceRooms=[["general","Общий канал","Загальний канал",30],["command","Командование","Командування",2],["alpha","Отряд ALPHA","Загін ALPHA",10],["bravo","Отряд BRAVO","Загін BRAVO",10],["charlie","Отряд CHARLIE","Загін CHARLIE",10],["training","Тренировочная","Тренувальна",10]];
let voiceRoom=null,voiceId=null,voiceBusy=false;
function voiceDeadline(p,ms=8000){let t;return Promise.race([p,new Promise((_,reject)=>{t=setTimeout(()=>reject(new DOMException("Voice timeout","TimeoutError")),ms);})]).finally(()=>clearTimeout(t));}
let voiceSoundContext=null,voiceSoundEnabled=true,voiceSoundVolume=0.75;
try{voiceSoundEnabled=localStorage.getItem("lw_voice_sound")!=="off";const v=localStorage.getItem("lw_voice_volume");if(localStorage.getItem("lw_voice_volume_default_v2")!=="1"){if(v===null||Number(v)===0.33||Number(v)===0.35)localStorage.setItem("lw_voice_volume","0.75");localStorage.setItem("lw_voice_volume_default_v2","1");}const saved=localStorage.getItem("lw_voice_volume");if(saved!==null&&Number.isFinite(Number(saved)))voiceSoundVolume=Math.max(0,Math.min(1,Number(saved)));}catch{}
function voiceSoundUnlock(){try{const C=window.AudioContext||window.webkitAudioContext;if(!C||!voiceSoundEnabled)return;if(!voiceSoundContext)voiceSoundContext=new C();if(voiceSoundContext.state!=="running"&&voiceSoundContext.state!=="closed")voiceSoundContext.resume().catch(()=>{});}catch{}}
async function voiceSound(kind){try{if(!voiceSoundEnabled||!voiceSoundVolume)return;voiceSoundUnlock();const c=voiceSoundContext;if(!c)return;if(c.state!=="running"){await Promise.race([c.resume().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,700))]);}if(c.state!=="running")return;const tones={join:[440,660],leave:[660,440],selfJoin:[392,523,659],selfLeave:[659,523,392]}[kind];if(!tones)return;const t=c.currentTime;tones.forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain(),a=t+i*0.075;o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(0.26*voiceSoundVolume,a+0.012);g.gain.exponentialRampToValueAtTime(0.0001,a+0.09);o.connect(g);g.connect(c.destination);o.start(a);o.stop(a+0.1);o.onended=()=>{o.disconnect();g.disconnect();};});}catch{}}

const voiceStatus=v=>document.getElementById("voice-status").textContent=v;
function voiceArtIcon(kind){
 const paths={general:'M3 9l4-5 5 5 5-5 4 5-3 10-6 3-6-3z M7 12l2 2m8-2-2 2M10 17h4',alpha:'M3 3l7 5h4l7-5-2 13-7 6-7-6z M7 11l3 2m7-2-3 2M10 17h4',bravo:'M6 13c-5-3-4-8-1-8s4 5 1 8zm12 0c5-3 4-8 1-8s-4 5-1 8z M9 9c-3-5 0-8 2-5v5m4 0c3-5 0-8-2-5v5 M5 19c0-3 4-7 7-7s7 4 7 7-4 3-7 1-7 2-7-1z',charlie:'M5 3c5 2 9 2 14 0-1 10-5 16-11 19 3-7 1-13-3-19z',command:'M3 5l4 4 5-6 5 6 4-4-3 13H6z M6 21h12',training:'M4 3l16 16M20 3L4 19M3 15l6 6m6-18 6 6',afk:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12z',mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0z M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3 M8 22h8',mute:'M3 3l18 18 M9 5a3 3 0 0 1 6 0v7 M5 10v2a7 7 0 0 0 12 5 M12 19v3 M8 22h8',audio:'M3 9h4l5-5v16l-5-5H3z M16 8a6 6 0 0 1 0 8 M19 5a10 10 0 0 1 0 14',leave:'M10 3H4v18h6 M9 12h12m-5-5 5 5-5 5'};
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("fill","none");svg.setAttribute("stroke","currentColor");svg.setAttribute("stroke-width","1.75");svg.setAttribute("stroke-linecap","round");svg.setAttribute("stroke-linejoin","round");svg.setAttribute("aria-hidden","true");const path=document.createElementNS(svg.namespaceURI,"path");path.setAttribute("d",paths[kind]||paths.general);svg.append(path);return svg;
}
function voiceSoundSettings(){const toggle=document.getElementById("lw-voice-sound-toggle"),volume=document.getElementById("lw-voice-sound-volume"),label=document.getElementById("lw-voice-sound-percent");if(!toggle||!volume||!label)return;toggle.checked=voiceSoundEnabled;volume.value=String(Math.round(voiceSoundVolume*100));volume.disabled=!voiceSoundEnabled;label.textContent=volume.value+"%";document.getElementById("lw-voice-sound-label").textContent=tr("Звуки входа и выхода","Звуки входу та виходу");document.getElementById("lw-voice-volume-label").textContent=tr("Громкость уведомлений","Гучність сповіщень");document.getElementById("lw-voice-sound-preview").textContent=tr("Проверить звук","Перевірити звук");document.getElementById("lw-voice-sound-preview").disabled=!voiceSoundEnabled;}
function voiceSoundSet(enabled,volume){voiceSoundEnabled=!!enabled;voiceSoundVolume=Math.max(0,Math.min(1,Number(volume)||0));try{localStorage.setItem("lw_voice_sound",voiceSoundEnabled?"on":"off");localStorage.setItem("lw_voice_volume",String(voiceSoundVolume));}catch{}voiceSoundSettings();if(voiceSoundEnabled)voiceSoundUnlock();}
async function voiceSoundPreview(){voiceSoundUnlock();try{await voiceSoundContext?.resume();}catch{}voiceSound("join");}
let voiceCounts={},voicePresenceBusy=false;
async function voiceRefreshCounts(){if(voicePresenceBusy||document.hidden||!state?.me||!document.getElementById("voice-rooms")?.closest("section.active"))return;voicePresenceBusy=true;try{const d=await voiceNoticeRequest("presence");voiceCounts=d.counts||{};}catch{voiceCounts={};}finally{voicePresenceBusy=false;for(const [id,,,cap] of voiceRooms){const el=document.querySelector(`#voice-rooms [data-room="${id}"] small`);if(el)el.textContent=voiceRoom&&voiceId===id?(1+voiceRoom.remoteParticipants.size)+"/"+cap:Number.isInteger(voiceCounts[id])?voiceCounts[id]+"/"+cap:Number.isInteger(voiceCounts[id])?voiceCounts[id]+"/"+cap:tr("До ","До ")+cap;}}}
setInterval(voiceRefreshCounts,15000);
function voiceRender(){
 voiceSoundSettings();
 const el=document.getElementById("voice-rooms");el.replaceChildren();const reserve=document.getElementById("voice-reserve-rooms");if(reserve)reserve.replaceChildren();
 const connected=!!voiceRoom&&!voiceBusy;
 for(const [id,ru,uk,cap] of voiceRooms){if(id==="command"&&!["ALPHA","OFFICER"].includes(state?.me?.rank))continue;
 const b=document.createElement("button");b.className="lw-voice-channel";b.dataset.room=id;b.disabled=voiceBusy||voiceId===id;b.onclick=()=>voiceJoin(id);
 const emblem=document.createElement("span");emblem.className="lw-channel-emblem";emblem.append(voiceArtIcon(id));
 const label=document.createElement("span");label.className="lw-channel-label";const name=document.createElement("strong");name.textContent=tr(ru,uk);const detail=document.createElement("small");detail.textContent=connected&&voiceId===id?(1+voiceRoom.remoteParticipants.size)+"/"+cap:tr("До ","До ")+cap;label.append(name,detail);
 const action=document.createElement("span");action.className="lw-channel-action";action.textContent=voiceId===id?tr("Выбран","Обрано"):tr("Войти","Увійти");b.append(emblem,label,action);el.append(b);
 const ext=document.createElement("button");ext.textContent=tr(ru,uk);ext.disabled=voiceBusy;ext.onclick=()=>voiceExternal(id);if(reserve)reserve.append(ext);}
 const mic=document.getElementById("voice-mic");const enabled=!!voiceRoom?.localParticipant.isMicrophoneEnabled;mic.disabled=!voiceRoom||voiceBusy||voiceId==="afk";mic.dataset.enabled=String(enabled);mic.replaceChildren(voiceArtIcon(enabled?"mic":"mute"));mic.setAttribute("aria-label",enabled?tr("Выключить микрофон","Вимкнути мікрофон"):tr("Включить микрофон","Увімкнути мікрофон"));
 const controls=document.getElementById("lw-voice-controls");controls.hidden=!voiceRoom;for(const [id,kind,ru,uk] of [["lw-voice-audio","audio","Выбрать динамик","Обрати динамік"],["lw-voice-leave","leave","Выйти","Вийти"]]){const b=document.getElementById(id);b.replaceChildren(voiceArtIcon(kind));b.setAttribute("aria-label",tr(ru,uk));b.disabled=voiceBusy;}
 const people=document.getElementById("voice-people");people.replaceChildren();if(voiceRoom){for(const p of [voiceRoom.localParticipant,...voiceRoom.remoteParticipants.values()]){const e=document.createElement("div");e.className="lw-voice-person";e.dataset.identity=p.identity;e.dataset.speaking=String(!!p.isSpeaking);const avatar=document.createElement("span");avatar.className="lw-voice-avatar";avatar.textContent=Array.from(p.name||p.identity||"?").slice(0,2).join("").toUpperCase();const name=document.createElement("strong");name.textContent=p.name||p.identity;const icon=voiceArtIcon(p.isMicrophoneEnabled||p.isSpeaking?"mic":"mute");icon.dataset.voiceMic="1";icon.dataset.enabled=String(!!(p.isMicrophoneEnabled||p.isSpeaking));icon.setAttribute("aria-label",(p.isMicrophoneEnabled||p.isSpeaking)?tr("Микрофон включён","Мікрофон увімкнено"):tr("Микрофон выключен","Мікрофон вимкнено"));e.append(avatar,name,icon);if(p!==voiceRoom.localParticipant&&["ALPHA","OFFICER"].includes(state?.me?.rank)){const target=state.members?.find(m=>"member-"+m.id===p.identity);if(target?.rank!=="ALPHA"&&!(state.me.rank==="OFFICER"&&target?.rank==="OFFICER")){const kick=document.createElement("button");kick.textContent=tr("Кик","Кік");kick.style.cssText="color:#e5484d;padding:6px 10px;min-width:0;width:auto";kick.disabled=voiceBusy;kick.onclick=()=>voiceKick(p.identity,p.name||p.identity);e.append(kick);}}people.append(e);}}
}
function voiceSpeaking(r){if(voiceRoom!==r)return;const participants=new Map([r.localParticipant,...r.remoteParticipants.values()].map(p=>[p.identity,p]));for(const e of document.querySelectorAll("#voice-people .lw-voice-person")){const p=participants.get(e.dataset.identity);if(!p)continue;e.dataset.speaking=String(!!p.isSpeaking);const enabled=!!(p.isMicrophoneEnabled||p.isSpeaking);const old=e.querySelector("[data-voice-mic]");if(old&&old.dataset.enabled!==String(enabled)){const icon=voiceArtIcon(enabled?"mic":"mute");icon.dataset.voiceMic="1";icon.dataset.enabled=String(enabled);icon.setAttribute("aria-label",enabled?tr("Микрофон включён","Мікрофон увімкнено"):tr("Микрофон выключен","Мікрофон вимкнено"));old.replaceWith(icon);}}}
async function voiceDisconnect(){const r=voiceRoom;voiceRoom=null;voiceId=null;if(r)try{await voiceDeadline(r.disconnect(),5000);}catch{}document.getElementById("voice-audio").replaceChildren();}
async function voiceLeave(){if(voiceBusy)return;voiceSoundUnlock();const hadRoom=!!voiceRoom;voiceBusy=true;try{await voiceDisconnect();if(hadRoom)voiceSound('selfLeave');voiceStatus(tr("Отключено","Відключено"));}finally{voiceBusy=false;voiceRender();}}
async function voiceJoin(id){if(voiceBusy)return;voiceSoundUnlock();voiceBusy=true;voiceRender();try{
 await voiceDisconnect();voiceStatus(tr("Подключение…","Підключення…"));
 const L=await voiceLoadSdk();
 const res=await fetch("https://ncbsueoengjrqeovushl.supabase.co/functions/v1/voice-api",{method:"POST",headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(20000),body:JSON.stringify({initData:tg.initData,room:id})});const d=await res.json();if(!res.ok)throw Error(d.error||"server");
 const r=new L.Room({audioCaptureDefaults:{noiseSuppression:true,echoCancellation:true,autoGainControl:true,channelCount:1}});voiceRoom=r;voiceId=id;let soundReady=false,reconnecting=false;
 r.on(L.RoomEvent.ParticipantConnected,()=>{if(voiceRoom===r&&soundReady&&!reconnecting)voiceSound('join');});
 r.on(L.RoomEvent.ParticipantDisconnected,()=>{if(voiceRoom===r&&soundReady&&!reconnecting)voiceSound('leave');});
 r.on(L.RoomEvent.TrackSubscribed,(track)=>{if(voiceRoom===r&&track.kind==="audio"){const el=track.attach();el.autoplay=true;document.getElementById("voice-audio").append(el);voiceRender();}});
 r.on(L.RoomEvent.TrackUnsubscribed,track=>{track.detach().forEach(e=>e.remove());if(voiceRoom===r)voiceRender();});
 for(const event of [L.RoomEvent.ParticipantConnected,L.RoomEvent.ParticipantDisconnected,L.RoomEvent.TrackMuted,L.RoomEvent.TrackUnmuted,L.RoomEvent.TrackPublished,L.RoomEvent.TrackUnpublished,L.RoomEvent.LocalTrackPublished,L.RoomEvent.LocalTrackUnpublished].filter(Boolean))r.on(event,()=>{if(voiceRoom===r)voiceRender();});
 r.on(L.RoomEvent.ActiveSpeakersChanged,()=>voiceSpeaking(r));
 r.on(L.RoomEvent.Reconnecting,()=>{reconnecting=true;if(voiceRoom===r)voiceStatus(tr("Переподключение…","Перепідключення…"));});
 r.on(L.RoomEvent.Reconnected,()=>{reconnecting=false;if(voiceRoom===r){voiceStatus(tr("Связь восстановлена","Зв’язок відновлено"));voiceRender();}});
 r.on(L.RoomEvent.Disconnected,()=>{if(voiceRoom===r){voiceRoom=null;voiceId=null;document.getElementById("voice-audio").replaceChildren();voiceStatus(tr("Связь завершена","Зв’язок завершено"));voiceRender();}});
 await voiceDeadline(r.connect(d.url,d.token),20000);if(voiceRoom!==r)throw Error("disconnected");try{await voiceDeadline(r.startAudio(),4000);}catch{}if(voiceRoom!==r)throw Error("disconnected");soundReady=true;setTimeout(()=>{if(voiceRoom===r)voiceSound("selfJoin");},250);if(["general","alpha","bravo","charlie","training"].includes(id))setTimeout(()=>{if(voiceRoom===r)voiceNoticeRequest("connected",id).catch(()=>{});},1200);voiceStatus(tr("Подключено · микрофон выключен","Підключено · мікрофон вимкнено"));
 }catch(e){await voiceDisconnect();voiceStatus(voiceError(e));}finally{voiceBusy=false;voiceRender();}}

async function voiceCopy(){
 const field=document.getElementById("voice-copy-field");if(!field.value)return;
 try{await navigator.clipboard.writeText(field.value);voiceStatus("Ссылка скопирована. Откройте Safari вручную в течение 90 секунд.");}
 catch{field.hidden=false;field.style.display="block";field.focus();field.select();voiceStatus("Скопируйте ссылку из поля вручную.");}
}
async function voiceExternal(id){
 if(voiceBusy)return;voiceBusy=true;voiceRender();
 try{await voiceDisconnect();const res=await fetch("https://ncbsueoengjrqeovushl.supabase.co/functions/v1/voice-api",{method:"POST",headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(20000),body:JSON.stringify({initData:tg.initData,room:id,external:true})});const d=await res.json();if(!res.ok)throw Error(d.error);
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
 let expired=false;const capture=navigator.mediaDevices.getUserMedia({audio:true,video:false}).then(s=>{if(expired)s.getTracks().forEach(t=>t.stop());return s;});try{stream=await voiceDeadline(capture,12000);}catch(e){expired=true;throw e;}
 el.textContent=tr("Микрофон доступен ✓","Мікрофон доступний ✓");
 }catch(e){el.textContent=voiceError(e);}
 finally{stream?.getTracks().forEach(t=>t.stop());voiceBusy=false;voiceRender();}
}
async function voiceMic(){if(!voiceRoom||voiceBusy||voiceId==="afk")return;voiceBusy=true;voiceRender();try{await voiceDeadline(voiceRoom.localParticipant.setMicrophoneEnabled(!voiceRoom.localParticipant.isMicrophoneEnabled),10000);voiceStatus(voiceRoom.localParticipant.isMicrophoneEnabled?tr("Микрофон включён","Мікрофон увімкнено"):tr("Микрофон выключен","Мікрофон вимкнено"));}catch(e){voiceStatus(voiceError(e));}finally{voiceBusy=false;voiceRender();}}
async function voiceAudio(){voiceSoundUnlock();if(!voiceRoom)return;try{await voiceRoom.startAudio();const media=navigator.mediaDevices;if(typeof media?.selectAudioOutput!=="function"||typeof voiceRoom.switchActiveDevice!=="function"){voiceStatus(tr("Выбор динамика недоступен в Telegram. Используйте аудиовыход iOS, если доступен.","Вибір динаміка недоступний у Telegram. Скористайтеся аудіовиходом iOS, якщо доступний."));return;}const output=await media.selectAudioOutput();await voiceRoom.switchActiveDevice("audiooutput",output.deviceId);voiceStatus(tr("Аудиовыход выбран: ","Аудіовихід обрано: ")+(output.label||output.deviceId));}catch(e){voiceStatus(tr("Не удалось переключить аудиовыход","Не вдалося перемкнути аудіовихід"));}}

function voiceError(e){const name=String(e?.name||"");const msg=String(e?.message||e);if(name==="TimeoutError"||name==="AbortError")return tr("Время ожидания истекло. Проверьте интернет и повторите попытку.","Час очікування минув. Перевірте інтернет і спробуйте ще раз.");if(msg==="lockdown"||msg==="temporarily_blocked")return tr("Голосовой доступ ограничен системой FORTRESS.","Голосовий доступ обмежено системою FORTRESS.");if(name==="NotAllowedError"||/permission|denied|notallowed/i.test(msg))return tr("Нет доступа к микрофону. Открой профиль бота → Allow access to → Microphone, затем перезапусти штаб.","Немає доступу до мікрофона. Відкрий профіль бота → Allow access to → Microphone, потім перезапусти штаб.");if(name==="NotReadableError")return tr("Микрофон занят или недоступен. Закрой другие голосовые приложения.","Мікрофон зайнятий або недоступний. Закрий інші голосові застосунки.");return tr("Ошибка связи: ","Помилка зв’язку: ")+msg.slice(0,120);}

async function voiceKick(identity,name){if(voiceBusy||!voiceRoom||!voiceId)return;if(!confirm(tr("Исключить из комнаты: ","Виключити з кімнати: ")+name+"?"))return;const room=voiceId;voiceBusy=true;voiceRender();try{const r=await fetch("https://ncbsueoengjrqeovushl.supabase.co/functions/v1/voice-api",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg.initData,room,action:"kick",identity}),signal:AbortSignal.timeout(15000)});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||"kick_failed");voiceStatus(tr("Исключён: ","Виключено: ")+name);}catch(e){voiceStatus(voiceError(e));}finally{voiceBusy=false;voiceRender();}}
