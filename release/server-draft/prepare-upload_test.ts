import {prepareUpload} from "./prepare-upload.ts";
const png=()=>Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg=="),c=>c.charCodeAt(0));
const match={battle_id:"123456",kills:3,deaths:2,assists:7,win:true,mvp:false};
Deno.test("prepare valid upload and preserve original evidence",async()=>{
 const bytes=png();const result=await prepareUpload(match,bytes,"image/png");
 if(result.match.hero!=="UNKNOWN"||result.byte_count!==bytes.length||result.mime!=="image/png")throw Error("metadata mismatch");
 if(result.evidence_sha256!=="be21aef17f0baf04b1bf148f8a23bda4e879b346a64637fdd711bea012e646a8")throw Error("hash mismatch");
 bytes.fill(0);if(result.evidence[0]!==137)throw Error("evidence alias");
});
async function rejects(fn:()=>Promise<unknown>){try{await fn()}catch{return}throw Error("expected rejection")}
Deno.test("reject invalid match",()=>rejects(()=>prepareUpload({...match,battle_id:"bad"},png(),"image/png")));
Deno.test("reject wrong MIME",()=>rejects(()=>prepareUpload(match,png(),"image/jpeg")));
Deno.test("reject oversized evidence",()=>rejects(()=>prepareUpload(match,new Uint8Array(5242881),"image/png")));
Deno.test("reject truncated evidence",()=>rejects(()=>prepareUpload(match,png().slice(0,30),"image/png")));
