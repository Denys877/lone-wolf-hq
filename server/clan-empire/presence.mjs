import {createHash} from "node:crypto";
// Who is in the game right now. Kept in memory only: the alpha runs as one
// server process, and after a restart open games report again within a minute.
export const ONLINE_MS=150000;
export function createPresence({verifySession,invite=null,now=Date.now}){
 const seen=new Map(),key=proof=>createHash("sha256").update(proof).digest("hex");
 return Object.freeze({
  async ping({proof}){
   const {subject}=await verifySession(proof),t=now();
   seen.set(key(proof),{subject,at:t});
   for(const [k,v] of seen)if(t-v.at>ONLINE_MS)seen.delete(k);
   // One player with two devices is still one player. Only the number leaves.
   return {online:new Set([...seen.values()].map(v=>v.subject)).size,...(invite?{invite}:{})};
  },
  // For the list of players: stays inside the server, only marks names there.
  subjects(){const t=now();return [...new Set([...seen.values()].filter(v=>t-v.at<=ONLINE_MS).map(v=>v.subject))];},
  leave(proof){seen.delete(key(proof));}
 });
}
