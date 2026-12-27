import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {PAINTED,STAGES,stageImagePath} from "./appearance.mjs";
function dimensions(bytes){
 const chunk=bytes.subarray(12,16).toString();
 if(chunk==="VP8X")return [bytes.readUIntLE(24,3)+1,bytes.readUIntLE(27,3)+1];
 if(chunk==="VP8 "){
  assert.deepEqual([...bytes.subarray(23,26)],[0x9d,1,0x2a]);
  return [bytes.readUInt16LE(26)&0x3fff,bytes.readUInt16LE(28)&0x3fff];
 }
 if(chunk==="VP8L"){assert.equal(bytes[20],0x2f);const v=bytes.readUInt32LE(21);return [(v&0x3fff)+1,((v>>>14)&0x3fff)+1];}
 throw Error("unknown WebP format");
}
test("66 distinct 2:3 WebP assets for both forms, within mobile budget",()=>{
 const hashes=new Set();
 for(const form of PAINTED)for(let id=1;id<=STAGES.length;id++)for(const size of [724,512,256]){
  const filename=stageImagePath(id,size,form),bytes=readFileSync(new URL(filename,import.meta.url));
  assert.equal(bytes.subarray(0,4).toString(),"RIFF",filename);
  assert.equal(bytes.subarray(8,12).toString(),"WEBP",filename);
  assert.deepEqual(dimensions(bytes),[size,size*3/2],filename);
  if(size===512)assert.ok(bytes.length<=150000,filename+" mobile budget");
  hashes.add(createHash("sha256").update(bytes).digest("hex"));
 }
 assert.equal(hashes.size,66);
});
