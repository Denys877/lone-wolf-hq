// Signature and size checks only; full image decoding is required before storage.
export async function validateEvidence(bytes,digest= b=>globalThis.crypto.subtle.digest("SHA-256",b)){
 if(!(bytes instanceof Uint8Array)||bytes.length<12||bytes.length>5*1024*1024)throw Error("invalid_size");
 const b=bytes;
 const png=[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v);
 const jpg=b[0]===255&&b[1]===216&&b[2]===255;
 const webp=[82,73,70,70].every((v,i)=>b[i]===v)&&[87,69,66,80].every((v,i)=>b[i+8]===v);
 if(!png&&!jpg&&!webp)throw Error("invalid_format");
 const hash=Array.from(new Uint8Array(await digest(b)),v=>v.toString(16).padStart(2,"0")).join("");
 if(hash.length!==64)throw Error("invalid_digest");
 return {sha256:hash,mime:png?"image/png":jpg?"image/jpeg":"image/webp",size:b.length};
}
