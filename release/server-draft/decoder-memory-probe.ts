import {validateWithMagick} from "./magick-decoder.ts";
const path=Deno.args[0],mime=Deno.args[1];
if(!path||!mime)throw Error("usage: decoder-memory-probe.ts file mime");
const before=Deno.memoryUsage();
const bytes=await Deno.readFile(path);
const start=performance.now();
await validateWithMagick(bytes,mime);
console.log(JSON.stringify({mime,bytes:bytes.length,elapsed_ms:Math.round(performance.now()-start),before,after:Deno.memoryUsage()}));
