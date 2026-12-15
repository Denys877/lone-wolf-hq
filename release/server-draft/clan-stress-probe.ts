// Run locally with Deno; credentials are supplied through environment variables.
const url="https://muuljcthjwwcmahyryry.supabase.co/functions/v1/decoder-release9-probe";
const jwt=Deno.env.get("TEST_LAB_JWT"),secret=Deno.env.get("GUARDIAN_TEST_SECRET");
if(!jwt||!secret)throw Error("Missing test credentials");
const results=await Promise.all(Array.from({length:5},async(_,i)=>{
 const start=performance.now();
 try{
 const r=await fetch(url,{method:"POST",headers:{Authorization:"Bearer "+jwt,"x-guardian-secret":secret,"Content-Type":"application/json"},body:"{}",signal:AbortSignal.timeout(20000)});
 const b=await r.json();
 return {index:i+1,status:r.status,ok:r.ok&&b.ok===true&&b.dry_run===true,request_id:b.request_id,started_at:b.started_at,finished_at:b.finished_at,elapsed_ms:Math.round(performance.now()-start)};
 }catch{return {index:i+1,ok:false,error:"request_failed"};}
}));
console.log(JSON.stringify(results,null,2));
if(!results.every(r=>r.ok))Deno.exit(1);
