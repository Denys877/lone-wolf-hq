import {inspectPng} from "./png-preflight.ts";
import {inspectJpeg} from "./jpeg-preflight.ts";
import {inspectWebp} from "./webp-preflight.ts";
import type {ImageInfo} from "./image-decoder.ts";
export function inspectImage(bytes:Uint8Array,mime:string):ImageInfo{
 switch(mime){
 case "image/png":return inspectPng(bytes);
 case "image/jpeg":return inspectJpeg(bytes);
 case "image/webp":return inspectWebp(bytes);
 default:throw Error("unsupported_image_format");
 }
}
