import {validateDecodedImage} from "./image-policy.ts";
for(const [w,h] of [[1920,1080],[4000,4000],[1,16000]]) Deno.test("accept "+w+"x"+h,()=>validateDecodedImage(w,h,1));
for(const [name,w,h,f] of [["pixel limit",4001,4000,1],["axis limit",16001,1,1],["zero",0,100,1],["negative",-1,100,1],["fraction",1.5,100,1],["infinite",Infinity,100,1],["NaN",NaN,100,1],["animation",100,100,2],["no frames",100,100,0]] as const) Deno.test("reject "+name,()=>{let rejected=false;try{validateDecodedImage(w,h,f);}catch{rejected=true;}if(!rejected)throw Error("invalid image accepted");});
