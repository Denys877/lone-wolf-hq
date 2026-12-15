import {validateImageHeader} from "./image-validation.ts";
const png=new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,0]);
const jpeg=new Uint8Array([255,216,255,0,0,0,0,0,0,0,0,0]);
const webp=new Uint8Array([82,73,70,70,0,0,0,0,87,69,66,80]);
for(const [mime,bytes] of [["image/png",png],["image/jpeg",jpeg],["image/webp",webp]] as const) Deno.test("header "+mime,()=>validateImageHeader(bytes,mime));
for(const [name,bytes,mime] of [["short",png.slice(0,11),"image/png"],["oversize",new Uint8Array(5242881),"image/png"],["mismatch",png,"image/jpeg"],["unknown",png,"application/octet-stream"],["fake",new Uint8Array(12),"image/png"],["riff only",webp.map((v,i)=>i>=8?0:v),"image/webp"]] as const) Deno.test("reject "+name,()=>{let rejected=false;try{validateImageHeader(bytes,mime);}catch{rejected=true;}if(!rejected)throw Error("accepted invalid header");});
