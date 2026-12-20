// Bound the entire stream read, even if a WebView stops sending chunks.
export async function readCompactEvidence(body,timeoutMs=15000,maxBytes=5242880){
 const reader=body.getReader(),buf=new Uint8Array(maxBytes);
 let n=0,timer;
 const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("upload_timeout")),timeoutMs);});
 try{
  while(true){
   const {done,value}=await Promise.race([reader.read(),deadline]);
   if(done)break;
   if(n+value.length>maxBytes)throw Error("invalid_size");
   buf.set(value,n);n+=value.length;
  }
  return buf.slice(0,n);
 }catch(e){try{void reader.cancel().catch(()=>{});}catch{}throw e;}
 finally{clearTimeout(timer);try{reader.releaseLock();}catch{}}
}
