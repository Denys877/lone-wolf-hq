import {validateImageHeader} from "./image-validation.ts";
import {validateDecodedImage} from "./image-policy.ts";
export function inspectJpeg(bytes:Uint8Array){
 validateImageHeader(bytes,"image/jpeg");
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let p=2,width=0,height=0,scans=0;
 while(p<bytes.length){
  if(bytes[p++]!==255)throw Error("invalid_jpeg_marker");
  while(p<bytes.length&&bytes[p]===255)p++;
  const marker=bytes[p++];
  if(marker===217){if(!scans||p!==bytes.length)throw Error("invalid_jpeg_end");return {width,height,frames:1,mime:"image/jpeg"};}
  if(marker===216||marker===0||marker===1||(marker>=208&&marker<=215))throw Error("invalid_jpeg_marker");
  if(p+2>bytes.length)throw Error("truncated_jpeg");
  const n=v.getUint16(p);
  if(n<2||n>bytes.length-p)throw Error("truncated_jpeg");
  if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)){
   if(width||n<8||![192,193,194].includes(marker))throw Error("unsupported_jpeg_frame");
   height=v.getUint16(p+3);width=v.getUint16(p+5);
   validateDecodedImage(width,height,1);
   if(n!==8+3*bytes[p+7])throw Error("invalid_jpeg_frame");
  }
  if(marker===218){
   if(!width||n<6||n!==6+2*bytes[p+2]||++scans>256)throw Error("invalid_jpeg_scan");
   p+=n;
   while(p<bytes.length){
    if(bytes[p]!==255){p++;continue;}
    const start=p++;while(p<bytes.length&&bytes[p]===255)p++;
    if(p>=bytes.length)throw Error("truncated_jpeg_scan");
    const m=bytes[p];if(m===0||(m>=208&&m<=215)){p++;continue;}
    p=start;break;
   }
   continue;
  }
  p+=n;
 }
 throw Error("missing_jpeg_scan");
}
