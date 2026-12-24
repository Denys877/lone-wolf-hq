import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {STAGES,stageImagePath} from "./appearance.mjs";
test("33 unique WebP assets are square, alpha-enabled and mobile-budget compliant",()=>{
 const hashes=new Set();
 for(let id=1;id<=STAGES.length;id++)for(const size of [1024,512,256]){
  const filename=stageImagePath(id,size),bytes=readFileSync(new URL(filename,import.meta.url));
  assert.equal(bytes.subarray(0,4).toString(),"RIFF",filename);
  assert.equal(bytes.subarray(8,12).toString(),"WEBP",filename);
  assert.equal(bytes.subarray(12,16).toString(),"VP8X",filename);
  assert.ok(bytes[20]&0x10,filename+" has alpha");
  assert.equal(bytes.readUIntLE(24,3)+1,size,filename);
  assert.equal(bytes.readUIntLE(27,3)+1,size,filename);
  if(size===512)assert.ok(bytes.length<=150000,filename+" mobile budget");
  hashes.add(createHash("sha256").update(bytes).digest("hex"));
 }
 assert.equal(hashes.size,33);
});
