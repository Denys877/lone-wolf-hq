// Pure policy; server must recheck under database locks.
export function canReview(actor,target,designatedOfficerId,locked,blocked){
 if(locked!==false||blocked!==false||!actor||!target||actor.is_active!==true||target.is_active!==true||actor.id==null||target.id==null||String(actor.id)===String(target.id))return false;
 if(actor.rank==="ALPHA")return true;
 if(actor.rank!=="OFFICER")return false;
 if(target.rank==="ALPHA")return designatedOfficerId!=null&&String(actor.id)===String(designatedOfficerId);
 return ["ELITA","VÉTÉRAN","RECRUE"].includes(target.rank);
}
