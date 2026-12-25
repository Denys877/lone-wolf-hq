const changes=new Set(["/addpoints","/removepoints","/award","/revokeaward","/addmember","/removemember","/restore","/bind","/unbind","/promote","/demote"]);
const staff=["ALPHA","OFFICER"];
// Commands that only show data, own language/notification choices and /cancel
// keep working in a lockdown. Wizard buttons and wizard text input do not.
export function isAdminChange(rank,rawText,command,callback){
 if(changes.has(command))return true;
 if(!staff.includes(rank)||command.startsWith("/"))return false;
 return callback?/^[awz]:/.test(rawText):true;
}
export async function accessDenied(db,actor,rawText,command,callback){
 if(!actor)return null;
 if(actor.rank!=="ALPHA"){
  const block=await db.from("fortress_blocks").select("until_at").eq("member_id",actor.id).gt("until_at",new Date().toISOString()).maybeSingle();
  if(block.error)throw block.error;
  if(block.data)return "blocked";
 }
 if(!isAdminChange(actor.rank,rawText,command,callback))return null;
 const lock=await db.from("fortress_state").select("locked").eq("id",1).single();
 if(lock.error)throw lock.error;
 return lock.data.locked===false?null:"lockdown";
}
