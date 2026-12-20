// Asset inventory, not an image generator. Strict mode is required before release.
import {readFileSync,existsSync} from "node:fs";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import vm from "node:vm";
const root=fileURLToPath(new URL("../",import.meta.url));
const sandbox={window:{}};
vm.runInNewContext(readFileSync(resolve(root,"js/estate-catalog.js"),"utf8"),sandbox);
const expected=sandbox.window.LWEstateCatalog.flatMap(b=>b.levels.map(l=>l.artwork));
if(expected.length!==40||new Set(expected).size!==40)throw Error("Expected 40 distinct artwork slots");
const missing=[],invalid=[],hashes=new Map();
for(const name of expected){
 const path=resolve(root,name.split("?")[0]);
 if(!existsSync(path)){missing.push(name);continue;}
 const b=readFileSync(path);
 if(process.argv.includes("--allow-legacy-png")&&name.endsWith(".png")){
  if(b.length<24||b.subarray(0,8).toString("hex")!=="89504e470d0a1a0a"){invalid.push(name+": invalid PNG");continue;}
  const hash=createHash("sha256").update(b).digest("hex");
  if(hashes.has(hash))invalid.push(name+": duplicate of "+hashes.get(hash));else hashes.set(hash,name);
  console.log("LEGACY PNG "+name+" "+b.length+" bytes");continue;
 }
 if(b.length<20||b.toString("ascii",0,4)!=="RIFF"||b.toString("ascii",8,12)!=="WEBP"||b.readUInt32LE(4)+8!==b.length){invalid.push(name+": invalid WebP container");continue;}
 const hash=createHash("sha256").update(b).digest("hex");
 if(hashes.has(hash))invalid.push(name+": duplicate of "+hashes.get(hash));else hashes.set(hash,name);
 if(b.length>1024*1024)invalid.push(name+": exceeds 1 MiB mobile budget");
}
console.log("Artwork slots present: "+(expected.length-missing.length)+"/"+expected.length);
for(const name of missing)console.log("MISSING "+name);
for(const error of invalid)console.error("INVALID "+error);
if(invalid.length||(process.argv.includes("--require-all")&&missing.length))process.exitCode=1;
