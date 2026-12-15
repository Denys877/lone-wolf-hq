export function rolloutStatus(mode:unknown,rank:unknown):number {
 if(mode==="disabled")return 503;
 if(mode==="alpha_only")return rank==="ALPHA"?200:403;
 if(mode==="enabled")return typeof rank==="string"&&rank.length>0?200:403;
 return 503;
}
