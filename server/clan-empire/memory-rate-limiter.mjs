// Request limits of the single test server process, counted per clock minute.
// The database limiter allows 300 requests a minute for everybody together,
// which is too few for fifty players at once; this one needs no migration.
export const PLAYER_LIMIT=60,GLOBAL_LIMIT=6000;
export function createMemoryRateLimiter({now=Date.now,player=PLAYER_LIMIT,global=GLOBAL_LIMIT}={}){
 let minute=-1,all=0;const hits=new Map();
 return async({key})=>{
  const m=Math.floor(now()/60000);
  if(m!==minute){minute=m;all=0;hits.clear();}
  const n=hits.get(key)??0;
  // A refused request costs nobody else anything.
  if(n>=player||all>=global)return false;
  hits.set(key,n+1);all++;return true;
 };
}
