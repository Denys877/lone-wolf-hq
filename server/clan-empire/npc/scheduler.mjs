import {randomUUID} from "node:crypto";
import {npcSettings} from "./settings.mjs";
// One timer for the whole pack. It asks the database whose time has come, wakes a few
// wolves one after another and goes back to sleep. It never keeps the server awake:
// when nobody plays, Render stops the process and the wolves simply sleep with it.
const LEASE=120000,CLEAN=6*3600000,OFF=5;
export function createNpcScheduler({store,live,clock=Date.now,random=Math.random,later=(f,ms)=>{const t=setTimeout(f,ms);t.unref?.();return t;},cancel=clearTimeout,report=console.error}){
 let timer=null,closed=true,busy=null,cleaned=0,halted=false;
 async function pass(){
  const settings=npcSettings(await store.settings());
  if(!settings.enabled||halted)return {settings,woken:0};
  const lease=randomUUID(),wolves=await store.due(lease,settings.batch,LEASE);
  let woken=0;
  for(const wolf of wolves){
   if(halted)break;
   try{await live(wolf,lease,settings);woken++;}catch{report("NPC_WOLF_FAILED");}
  }
  if(clock()-cleaned>CLEAN){cleaned=clock();await store.clean(settings.logDays);}
  return {settings,woken};
 }
 // Two passes never overlap in one server; between two servers the database decides.
 const once=()=>busy??=pass().finally(()=>{busy=null;});
 function plan(ms){if(!closed){cancel(timer);timer=later(tick,ms);}}
 async function tick(){
  let next=60000;
  try{const {settings}=await once();next=settings.tick*1000*(settings.enabled?1:OFF);}
  catch{report("NPC_PASS_FAILED");}
  plan(next);
 }
 return Object.freeze({
  // The first look comes when the page of whoever woke the server is already loaded.
  start(){if(closed){closed=false;halted=false;plan(20000+random()*20000);}},
  soon(){halted=false;plan(3000);},
  halt(){halted=true;},
  once,
  async stop(){closed=true;halted=true;cancel(timer);try{await busy;}catch{}}
 });
}
