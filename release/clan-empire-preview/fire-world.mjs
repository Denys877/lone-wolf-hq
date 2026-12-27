// What the camp fire may tell, shared by the server and the screen.
export const MEMORIES=Object.freeze(["hunt","den","leader","raid","boss","clan","world"]);
export const VOICES=Object.freeze(["founded","joined","left","lead","gift","den","leader","raid","beast","world"]);
export const VOICE_LIMIT=10;
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const at=n=>Number.isSafeInteger(n)&&n>0;
const only=(v,keys)=>Object.keys(v).every(k=>keys.includes(k));
// "at" is null for something that happened before anybody wrote down the day;
// "first" is false when an earlier time may have gone unrecorded.
const isMemory=m=>plain(m)&&only(m,["kind","detail","at","first"])&&MEMORIES.includes(m.kind)&&typeof m.detail==="string"&&(m.at===null||at(m.at))&&typeof m.first==="boolean";
const isVoice=v=>plain(v)&&only(v,["name","kind","detail","at"])&&VOICES.includes(v.kind)&&typeof v.name==="string"&&v.name.length>0&&typeof v.detail==="string"&&at(v.at);
export const isFirePage=p=>plain(p)&&only(p,["memories","clan","voices"])&&(p.clan===null||typeof p.clan==="string")&&Array.isArray(p.memories)&&p.memories.every(isMemory)&&new Set(p.memories.map(m=>m.kind)).size===p.memories.length&&
 Array.isArray(p.voices)&&p.voices.length<=VOICE_LIMIT&&p.voices.every(isVoice)&&(p.clan!==null||!p.voices.length);
