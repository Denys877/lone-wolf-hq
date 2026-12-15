import {inspectWebp} from "./webp-preflight.ts";
const webp=Uint8Array.from(atob("UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoCAAIAAUAmJaACdLoB+AADsAD+8ut//NgVzXPv9//S4P0uD9Lg/9KQAAA="),c=>c.charCodeAt(0));
Deno.test("WebP real dimensions",()=>{const r=inspectWebp(webp);if(r.width!==2||r.height!==2||r.frames!==1)throw Error("wrong metadata");});
const huge=webp.slice();new DataView(huge.buffer).setUint16(26,16001,true);
const anim=webp.slice();anim.set([65,78,73,77],12);
const badLength=webp.slice();new DataView(badLength.buffer).setUint32(16,0xffffffff,true);
const badSignature=webp.slice();badSignature[23]=0;
for(const [name,b] of [["truncated",webp.slice(0,-1)],["oversized",huge],["animation",anim],["chunk length",badLength],["invalid VP8 signature",badSignature]] as const)Deno.test("WebP reject "+name,()=>{let rejected=false;try{inspectWebp(b);}catch{rejected=true;}if(!rejected)throw Error("accepted invalid WebP");});
