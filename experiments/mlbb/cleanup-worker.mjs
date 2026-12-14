import {cleanupPlan} from "./cleanup-policy.mjs";
// Worker receives server-selected rows; only mark deleted after Storage API succeeds.
export async function cleanEvidence(db,rows,now,markDeleted){
 const results=[];
 for(const item of cleanupPlan(rows,now)){
 if(item.action!=="delete_evidence"){results.push({...item,status:"needs_expiry"});continue}
 try{
 const r=await db.storage.from("mlbb-evidence").remove([item.path]);
 if(r.error)throw Error("storage_failed");
 await markDeleted(item.id,item.path);
 results.push({id:item.id,status:"deleted"});
 }catch{results.push({id:item.id,status:"retry"});}
 }
 return results;
}
