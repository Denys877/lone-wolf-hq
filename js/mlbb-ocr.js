/* Draft parser: no OCR runtime or network dependency yet. */
function lwParseBattleId(text) {
 if(typeof text!=="string" || text.length>100000) return null;
 const matches=new Set();
 const pattern=/(?:^|\n)\s*(?:Battle\s*ID|Match\s*ID|ID\s*(?:du\s+match|de\s+la\s+partie|du\s+combat)|ID\s*матча|ID\s*матчу|ID\s*боя|ID\s*бою)\s*[:：#]?\s*([0-9]{1,30})[ \t]*(?=\r?\n|$)/giu;
 for(const match of text.matchAll(pattern)) matches.add(match[1]);
 return matches.size===1?[...matches][0]:null;
}

/* Runtime adapter. The pinned Tesseract bundle must be supplied separately. */
async function lwRecognizeBattleId(file, onProgress=()=>{}) {
 if(!(file instanceof Blob)||file.size<12||file.size>5242880||!["image/png","image/jpeg","image/webp"].includes(file.type)) throw new Error("invalid_image");
 if(typeof globalThis.Tesseract?.createWorker!=="function") throw new Error("ocr_unavailable");
 let worker;
 try {
  worker=await globalThis.Tesseract.createWorker("eng+rus+ukr+fra",1,{logger:m=>{
   if(m.status==="recognizing text"&&Number.isFinite(m.progress)) onProgress(Math.max(0,Math.min(1,m.progress)));
  }});
  const result=await worker.recognize(file);
  return lwParseBattleId(result.data.text);
 } finally {
  if(worker) await worker.terminate();
 }
}
