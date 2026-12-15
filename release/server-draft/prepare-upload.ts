import {validateMatch} from "./match-validation.ts";
import {validateImageHeader} from "./image-validation.ts";
import {validateWithMagick} from "./magick-decoder.ts";

// Called only after authentication and bounded request parsing.
// No database or storage side effects.
export async function prepareUpload(input:unknown,bytes:Uint8Array,mime:string){
 const match=validateMatch(input);
 validateImageHeader(bytes,mime);
 const evidence=bytes.slice();
 await validateWithMagick(evidence,mime);
 const digest=await crypto.subtle.digest("SHA-256",evidence);
 const evidence_sha256=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
 return {match,evidence,mime,evidence_sha256,byte_count:evidence.length};
}
