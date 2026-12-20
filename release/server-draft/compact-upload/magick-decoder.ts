import {ImageMagick,initializeImageMagick} from "npm:@imagemagick/magick-wasm@0.0.30";
import {validateImageHeader} from "./image-validation.ts";
import {inspectImage} from "./image-preflight.ts";
import {validateImage,type ImageInfo} from "./image-decoder.ts";
let initialization:Promise<void>|undefined;
async function init(){
 initialization??=(async()=>{await initializeImageMagick(await Deno.readFile(new URL("magick.wasm",import.meta.resolve("npm:@imagemagick/magick-wasm@0.0.30"))));})();
 try{await initialization;}catch(e){initialization=undefined;console.warn('MLBB decoder initialization failed',e instanceof Error?e.name:'unknown');throw e;}
}
// Draft only: runtime resource limits and malformed-image behavior require verification.
export async function validateWithMagick(bytes:Uint8Array,mime:string){
 validateImageHeader(bytes,mime);
 const snapshot=bytes.slice();
 await validateImage(snapshot,mime,{
 inspect:async b=>inspectImage(b,mime),
 decode:async b=>{
 await init();
 return ImageMagick.readCollection(b,images=>{
 if(images.length!==1)throw Error("animated_image_not_allowed");
 const img=images[0];
 const format=String(img.format).toUpperCase();
 const actual=({PNG:"image/png",JPEG:"image/jpeg",WEBP:"image/webp"} as Record<string,string>)[format];
 if(!actual)throw Error("unsupported_decoded_format");
 return {width:img.width,height:img.height,frames:images.length,mime:actual} satisfies ImageInfo;
 });
 }
 });
}
