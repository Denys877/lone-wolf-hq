import {validateImageHeader} from "./image-validation.ts";
import {validateDecodedImage} from "./image-policy.ts";
export type ImageInfo = {width:number;height:number;frames:number;mime:string};
export interface BoundedImageDecoder {
 // Implementation must enforce resource limits during inspection and decoding.
 inspect(bytes:Uint8Array):Promise<ImageInfo>;
 decode(bytes:Uint8Array):Promise<ImageInfo>;
}
export async function validateImage(bytes:Uint8Array,mime:string,decoder:BoundedImageDecoder):Promise<void>{
 validateImageHeader(bytes,mime);
 const before=await decoder.inspect(bytes);
 validateDecodedImage(before.width,before.height,before.frames);
 if(before.mime!==mime)throw Error("decoded_format_mismatch");
 const after=await decoder.decode(bytes);
 validateDecodedImage(after.width,after.height,after.frames);
 if(after.mime!==mime||after.width!==before.width||after.height!==before.height||after.frames!==before.frames)throw Error("decoded_metadata_mismatch");
}
