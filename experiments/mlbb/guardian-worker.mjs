import {capacityPolicy} from "./capacity-policy.mjs";
// Single worker lease required. Pause state is persisted before notification.
export async function guardianTick({measure,readState,savePause,sendAlert,acknowledge}){
 const state=await readState();
 const {used,limit}=await measure();
 const next=capacityPolicy({used,limit,previous:state.notifiedLevel,paused:state.paused});
 await savePause(next.paused,{used,limit});
 if(next.alert){
 const delivered=await sendAlert({kind:next.alert,level:next.level,percent:next.percent,used,limit,paused:next.paused});
 if(delivered!==true)return {...next,delivery:"retry"};
 await acknowledge(next.level);
 }
 return {...next,delivery:next.alert?"sent":"none"};
}
