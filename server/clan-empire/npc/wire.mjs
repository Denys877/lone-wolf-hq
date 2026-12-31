import {createNpcAdmin} from "./admin.mjs";
import {createNpcRunner} from "./runner.mjs";
import {createNpcScheduler} from "./scheduler.mjs";
import {createNpcStore} from "./store.mjs";
// Everything the rest of the server knows about its own wolves. Before the migration, or
// with ALPHA_NPC=off, the game runs exactly as if they had never been written.
export const NOBODY=Object.freeze({quiet:new Set(),people:null,isAdmin:()=>false,act:null});
export function createNpcs({roleQuery,available,admins=[],origin,random,clock}){
 const store=createNpcStore(roleQuery),quiet=new Set();
 let scheduler=null;
 const remote={halt:()=>scheduler?.halt(),soon:()=>scheduler?.soon()},admin=createNpcAdmin({store,admins,scheduler:remote});
 const people=async()=>await available()?store.players():null;
 return Object.freeze({
  store,people,
  hooks:Object.freeze({quiet,people,isAdmin:admin.isAdmin,act:async(subject,a)=>{if(admin.isAdmin(subject)&&!await available())throw Error("npc_unknown");return admin.act(subject,a);}}),
  // handle: the finished api of the game, called from inside the process.
  begin(handle,options={}){
   const live=createNpcRunner({store,handle,origin,quiet,...(random?{random}:{}),...(clock?{clock}:{})});
   scheduler=createNpcScheduler({store,live,...(clock?{clock}:{}),...options});
   return scheduler;
  }
 });
}
