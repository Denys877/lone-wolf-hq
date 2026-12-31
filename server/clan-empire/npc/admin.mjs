import {randomBytes} from "node:crypto";
import {progression,DEFAULT_RULES} from "../rules.mjs";
import {cleanLair,settleLair} from "../lair/rules.mjs";
import {LEVELS,levelOfAnger} from "./memory.mjs";
import {might} from "./guard.mjs";
import {NPC_PREFIX,NUMBERS,ROSTER,newWolf,npcSettings,settingsPatch,wolfPatch} from "./settings.mjs";
// The panel of the owner. The page is never trusted: who asks is decided by the session,
// and the list of owners lives only in the environment of the server.
const invalid=()=>{throw Error("invalid_request");};
const VIEWS=["log","battles","bag","foes"];
function wolfView(w,now){
 let s=null;try{const lair=cleanLair(w.state);s=lair&&settleLair(lair,now);}catch{}
 const a=s?.army,ends=[a?.march,a?.raid,a?.strike,a?.guard].filter(Boolean),away=ends.filter(k=>k.end>now),fight=a?.strike&&a.strike.there<=now&&a.strike.leave>now;
 const {state,worn,xp,base,max,name,hunting,...rest}=w;
 return {...rest,name:name.startsWith(NPC_PREFIX)?name.slice(NPC_PREFIX.length):name,level:progression(xp,{...DEFAULT_RULES,xpBase:base,maxLevel:max}).level,power:might({state,xp,base,max,worn},now),wood:s?.wood??0,
  buildings:s?{...s.levels}:null,home:s?.map?.home??null,build:s?.build?{id:s.build.id,to:s.build.to,end:s.build.end}:null,
  doing:rest.status!=="active"?rest.status:fight||hunting?"battle":rest.mode==="recovery"?"recovery":away.length?"expedition":rest.mode==="rest"?"rest":"free"};
}
export function createNpcAdmin({store,admins=[],scheduler=null,random=Math.random}){
 const owners=new Set(admins),isAdmin=subject=>owners.has(subject);
 async function list(){
  const page=await store.list(),settings=npcSettings(await store.settings()),wolves=page.wolves.map(w=>wolfView(w,page.now)),live=wolves.filter(w=>w.status!=="archived"),n=what=>live.filter(w=>w.doing===what).length;
  return {settings,limits:NUMBERS,now:page.now,players:page.players,wolves,
   stats:{total:live.length,active:live.filter(w=>w.status==="active").length,resting:n("rest"),expeditions:n("expedition"),battle:n("battle"),recovering:n("recovery"),actions:page.day.acts,watched:page.day.dry,attacks:page.raids,wins:page.day.won,losses:page.day.lost,errors:page.day.errors,ms:page.day.ms}};
 }
 const edit=async(no,patch,note)=>{if(!await store.edit(no,patch,note))throw Error("npc_unknown");};
 const wait=i=>(i+1)*90000+random()*180000;
 const ACTIONS={
  list:async()=>{},
  async save({patch}){
   const clean=settingsPatch(patch);if(!clean)invalid();
   if(clean.enabled===false)scheduler?.halt();
   await store.save(clean,Object.entries(clean).map(([k,v])=>k+"="+v).join(", "));
   if(npcSettings(await store.settings()).enabled)scheduler?.soon();
  },
  // Everything at once and first of all in the memory of the server: nobody begins anything new.
  async stop(){scheduler?.halt();await store.save({enabled:false},"остановка всех");},
  // The ten of the pack; whoever already exists is left as it is.
  async create({wolf}){
   const settings=npcSettings(await store.settings()),make=async(w,i)=>{const r=await store.create(w,settings.most);if(r?.error)throw Error("npc_limit");return i;};
   if(wolf===undefined){const list=ROSTER.slice(0,settings.initial);for(const [i,w] of list.entries())await make(newWolf(w,wait(i)),i);return;}
   const made=wolf&&typeof wolf==="object"?newWolf({...wolf,slug:"own-"+randomBytes(4).toString("hex")},wait(0)):null;if(!made)invalid();
   await make(made,0);
  },
  async edit({no,patch}){const clean=wolfPatch(patch);if(!Number.isInteger(no)||!clean)invalid();await edit(no,clean,Object.keys(clean).join(", "));},
  async status({no,status}){
   if(no===null&&["active","paused"].includes(status))await store.edit(null,{status},status);
   else if(Number.isInteger(no)&&["active","paused","archived"].includes(status))await edit(no,{status},status);
   else invalid();
  }
 };
 return Object.freeze({isAdmin,async act(subject,{action,data}){
  if(!isAdmin(subject))throw Error("npc_forbidden");
  let args;try{args=JSON.parse(data);}catch{invalid();}
  if(args===null||typeof args!=="object"||Array.isArray(args))invalid();
  if(action==="view"){
   const {no,kind}=args;if(!Number.isInteger(no)||!VIEWS.includes(kind))invalid();
   const rows=await store.view(no,kind);if(rows===null||rows===undefined)throw Error("npc_unknown");
   return {no,kind,rows:kind==="foes"?rows.map(r=>({...r,level:LEVELS[levelOfAnger(r.hostility)][1]})):rows};
  }
  if(!Object.hasOwn(ACTIONS,action))invalid();
  await ACTIONS[action](args);
  return list();
 }});
}
