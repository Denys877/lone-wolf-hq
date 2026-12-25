import {createClient} from 'npm:@supabase/supabase-js@2.49.4';
Deno.serve(async req=>{
 const token=req.headers.get('x-cleanup-token')||'';
 const url=Deno.env.get('SUPABASE_URL');
 if(req.method!=='POST'||!/^[0-9a-f]{64}$/.test(token)||url!=='https://ncbsueoengjrqeovushl.supabase.co')return new Response(null,{status:403});
 const db=createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:paths,error}=await db.rpc('hq_cleanup_take',{p_token:token});
 if(error)return new Response('take failed',{status:500});
 if(!Array.isArray(paths))return new Response(null,{status:403});
 if(!paths.every(p=>typeof p==='string'&&/^([0-9]+\/[0-9a-f-]{36}|(compact|history)\/[0-9]+\/[0-9a-f]{64})$/.test(p)))return new Response('invalid path',{status:500});
 let failed=false;
 for(let i=0;i<paths.length;i+=40){
 const {error}=await db.storage.from('mlbb-evidence').remove(paths.slice(i,i+40));
 if(error){failed=true;break;}
 }
 const result=await db.rpc('hq_cleanup_finish');
 return Response.json({selected:paths.length,confirmed:result.data,failed,code:result.error?.code},{status:failed||result.error?500:200});
});
