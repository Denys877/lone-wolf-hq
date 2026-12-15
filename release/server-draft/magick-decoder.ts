import {ImageMagick,initializeImageMagick} from "npm:@imagemagick/magick-wasm@0.0.30";
import {inspectImage} from "./image-preflight.ts";
import {validateImage,type ImageInfo} from "./image-decoder.ts";
let initialization:Promise<void>|undefined;
async function init(){
 initialization??=(async()=>{await initializeImageMagick(await Deno.readFile(new URL("magick.wasm",import.meta.resolve("npm:@imagemagick/magick-wasm@0.0.30"))));})();
 await initialization;
}
// Draft only: runtime resource limits and malformed-image behavior require verification.
export async function validateWithMagick(bytes:Uint8Array,mime:string){
 const snapshot=bytes.slice();
 await validateImage(snapshot,mime,{
 inspect:async b=>inspectImage(b,mime),
 decode:async b=>{
 await init();
 return ImageMagick.read(b,img=>{
 const format=String(img.format).toUpperCase();
 const actual=({PNG:"image/png",JPEG:"image/jpeg",WEBP:"image/webp"} as Record<string,string>)[format];
 if(!actual)throw Error("unsupported_decoded_format");
 return {width:img.width,height:img.height,frames:1,mime:actual} satisfies ImageInfo;
 });
 }
 });
}
