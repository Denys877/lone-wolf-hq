// No background polling. No local progress writes. Only server snapshots are rendered.
// Reset on logout/account switch; discard stale results from the previous identity.
export function createRegistrationController({client,onState}){
 if(typeof client?.read!=="function"||typeof client?.register!=="function"||typeof onState!=="function")throw Error("invalid_configuration");
 let state=Object.freeze({phase:"idle",character:null,error:null}),generation=0,busy=false;
 const set=(phase,character=null,error=null)=>{state=Object.freeze({phase,character,error});onState(state);};
 async function run(action,nickname,form){
  if(busy)return;
  if(action==="register"&&state.phase!=="new")return;
  const g=generation;busy=true;set("loading");
  try{
   const p=await (action==="read"?client.read():client.register(nickname,form));
   if(g!==generation)return;
   if(p===null&&action==="register")throw Error("invalid_response");
   set(p===null?"new":"ready",p);
  }catch(e){
   if(g!==generation)return;
   const code=["authentication_required","rate_limited","invalid_nickname","invalid_form","invalid_request","invalid_response","service_unavailable"].includes(e?.message)?e.message:"service_unavailable";
   if(action==="register"&&["invalid_nickname","invalid_form","invalid_request"].includes(code))set("new",null,code);
   else set("error",null,code);
  }finally{if(g===generation)busy=false;}
 }
 return Object.freeze({load:()=>run("read"),register:(n,form)=>run("register",n,form),reset(){generation++;busy=false;set("idle");},getState:()=>state});
}
