import {validateImageHeader} from "./image-validation.ts";
import {validateDecodedImage} from "./image-policy.ts";
export function inspectWebp(bytes:Uint8Array){
 validateImageHeader(bytes,"image/webp");
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(v.getUint32(4,true)!==bytes.length-8)throw Error("invalid_webp_length");
 let p=12,w=0,h=0,cw=0,ch=0;
 while(p+8<=bytes.length){
  const type=String.fromCharCode(...bytes.subarray(p,p+4)),n=v.getUint32(p+4,true),s=p+8;
  if(n>bytes.length-s||s+n+(n%2)>bytes.length)throw Error("truncated_webp");
  if(type==="ANIM"||type==="ANMF")throw Error("animated_image_not_allowed");
  if(type==="VP8X"){
   if(p!==12||n!==10||(bytes[s]&2))throw Error("invalid_webp_extended");
   cw=1+bytes[s+4]+256*bytes[s+5]+65536*bytes[s+6];ch=1+bytes[s+7]+256*bytes[s+8]+65536*bytes[s+9];
   validateDecodedImage(cw,ch,1);
  }
  if(type==="VP8 "||type==="VP8L"){
   if(w)throw Error("duplicate_webp_image");
   if(type==="VP8 "){
    if(n<10||(bytes[s]&1)||bytes[s+3]!==157||bytes[s+4]!==1||bytes[s+5]!==42)throw Error("invalid_vp8");
    w=v.getUint16(s+6,true)&16383;h=v.getUint16(s+8,true)&16383;
   }else{
    if(n<5||bytes[s]!==47)throw Error("invalid_vp8l");
    const bits=v.getUint32(s+1,true);if(bits>>>29)throw Error("invalid_vp8l_version");
    w=1+(bits&16383);h=1+((bits>>>14)&16383);
   }
   validateDecodedImage(w,h,1);
  }
  p=s+n+(n%2);
 }
 if(p!==bytes.length||!w||(cw&&(cw!==w||ch!==h)))throw Error("invalid_webp_structure");
 return {width:w,height:h,frames:1,mime:"image/webp"};
}
