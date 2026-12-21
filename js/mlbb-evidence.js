/* MLBB upload compatibility. Never change original bytes or trust a filename.
   The server still validates structure, decoding, dimensions and duplicates. */
const LW_EVIDENCE_MAX=5242880;
const LW_EVIDENCE_ACCEPT="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp";
async function lwReadEvidence(file){
 if(!file||!Number.isSafeInteger(file.size)||file.size<12||file.size>LW_EVIDENCE_MAX)throw Error("invalid_size");
 let bytes;
 if(typeof file.arrayBuffer==="function"){
  try{bytes=await file.arrayBuffer();}catch{/* Older WebViews may need FileReader. */}
 }
 if(!bytes){
  try{bytes=await new Promise((resolve,reject)=>{
   const reader=new FileReader();
   const timer=setTimeout(()=>{reject(Error("file_read_failed"));try{reader.abort();}catch{}},15000);
   reader.onload=()=>{clearTimeout(timer);resolve(reader.result);};
   reader.onerror=reader.onabort=()=>{clearTimeout(timer);reject(Error("file_read_failed"));};
   try{reader.readAsArrayBuffer(file);}catch(e){clearTimeout(timer);reject(e);}
  });}catch{throw Error("file_read_failed");}
 }
 if(!(bytes instanceof ArrayBuffer)||bytes.byteLength!==file.size)throw Error("file_read_failed");
 const b=new Uint8Array(bytes);
 const at=(offset,values)=>values.every((v,i)=>b[offset+i]===v);
 let mime;
 if(at(0,[137,80,78,71,13,10,26,10]))mime="image/png";
 else if(at(0,[255,216,255]))mime="image/jpeg";
 else if(at(0,[82,73,70,70])&&at(8,[87,69,66,80]))mime="image/webp";
 else throw Error("invalid_image_signature");
 return {bytes,mime};
}
