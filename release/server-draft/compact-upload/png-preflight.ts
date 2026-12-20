import {validateImageHeader} from "./image-validation.ts";
import {validateDecodedImage} from "./image-policy.ts";
export function inspectPng(bytes:Uint8Array){
 validateImageHeader(bytes,"image/png");
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let offset=8,width=0,height=0,seenData=false;
 while(offset+12<=bytes.length){
  const n=view.getUint32(offset);
  if(n>bytes.length-offset-12)throw Error("truncated_png");
  const type=String.fromCharCode(...bytes.subarray(offset+4,offset+8));
  if(offset===8){
   if(type!=="IHDR"||n!==13)throw Error("invalid_png_header");
   width=view.getUint32(offset+8);height=view.getUint32(offset+12);
   validateDecodedImage(width,height,1);
  }else if(type==="IHDR")throw Error("duplicate_png_header");
  if(["acTL","fcTL","fdAT"].includes(type))throw Error("animated_image_not_allowed");
  if(type==="IDAT")seenData=true;
  offset+=n+12;
  if(type==="IEND"){
   if(n!==0||!seenData||offset!==bytes.length)throw Error("invalid_png_end");
   return {width,height,frames:1,mime:"image/png"};
  }
 }
 throw Error("missing_png_end");
}
