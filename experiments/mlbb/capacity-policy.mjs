// Pure capacity policy. Persist returned state only after successful alert delivery.
export function capacityPolicy({used,limit,previous=0,paused=false}){
 if(!Number.isSafeInteger(used)||used<0||!Number.isSafeInteger(limit)||limit<=0||![0,70,85,95].includes(previous)||typeof paused!=="boolean")throw Error("invalid_capacity");
 const percent=used/limit*100;
 const level=percent>=95?95:percent>=85?85:percent>=70?70:0;
 const stop=percent>=95||(paused&&percent>=85);
 const alert=level>previous?"warning":level<previous?"recovery":null;
 return {percent,level,paused:stop,alert};
}
