// Actual loopback HTTP transport for isolated integration only. Not a public deployment.
import {createServer} from "node:http";
import {Readable} from "node:stream";
export async function startLocalHttp({handle}){
 if(typeof handle!=="function")throw Error("invalid_server_configuration");
 const server=createServer({requestTimeout:15000,headersTimeout:5000,keepAliveTimeout:1000,maxHeaderSize:16384},async(req,res)=>{
  try{
   if(typeof req.url!=="string"||!req.url.startsWith("/")||req.url.startsWith("//")||req.url.includes("\\")){res.writeHead(400);res.end();return;}
   const method=req.method,headers=new Headers();
   for(const [k,v] of Object.entries(req.headers))if(v!==undefined)headers.set(k,Array.isArray(v)?v.join(", "):v);
   const request=new Request("https://api.example"+req.url,{method,headers,...(["GET","HEAD"].includes(method)?{}:{body:Readable.toWeb(req),duplex:"half"})});
   const response=await handle(request,{rateKey:req.socket.remoteAddress??"loopback"});
   const body=Buffer.from(await response.arrayBuffer());
   res.writeHead(response.status,Object.fromEntries(response.headers));res.end(body);
  }catch{if(!res.headersSent)res.writeHead(503,{"Content-Type":"application/json","Cache-Control":"no-store"});res.end('{"error":"service_unavailable"}');}
 });
 await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
 return Object.freeze({origin:"http://127.0.0.1:"+server.address().port,close:()=>new Promise((resolve,reject)=>{server.close(e=>e?reject(e):resolve());server.closeAllConnections();})});
}
