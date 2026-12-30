// The server starts a new day at midnight UTC and a new week on Monday. A player
// reads that moment on their own clock.
export function localReset(language,week=false,now=Date.now(),timeZone){
 const day=86400000,next=(Math.floor(now/day)+1)*day,ahead=week?(8-new Date(next).getUTCDay())%7:0;
 return new Date(next+ahead*day).toLocaleString(language==="ar"?"ar-u-nu-latn":language,{...(week?{weekday:"long"}:{}),hour:"2-digit",minute:"2-digit",hour12:false,hourCycle:"h23",timeZone});
}
