// Worker helper: only server-generated batch paths, never client-supplied paths.
export async function cleanupHistory(db) {
 const {data,error}=await db.from("mlbb_history_cleanup_due").select("id,evidence_path").limit(20);
 if(error) throw error;
 const results=[];
 for(const row of data??[]){
  if(!new RegExp("^history/[0-9]+/"+row.id+"$").test(row.evidence_path)){results.push({id:row.id,ok:false,stage:"path"});continue;}
  const removed=await db.storage.from("mlbb-evidence").remove([row.evidence_path]);
  if(removed.error){results.push({id:row.id,ok:false,stage:"remove"});continue;}
  const confirmed=await db.rpc("mlbb_history_cleanup_confirm",{p_batch:row.id,p_path:row.evidence_path});
  results.push({id:row.id,ok:!confirmed.error&&confirmed.data===true,stage:"confirm"});
 }
 return results;
}
