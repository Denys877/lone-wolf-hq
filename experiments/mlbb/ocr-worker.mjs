// Local OCR worker adapter. Caller supplies a pinned, trusted Tesseract build.
export function createLocalOCR(createWorker,options={}){
 let busy=false;
 return async function scan(image,row,scanScoreboard){
 if(busy)throw Error("ocr_busy");
 busy=true;let worker,expired=false,timer;
 const task=async()=>{
 worker=await createWorker("eng",1,options);
 if(expired){await worker.terminate();throw Error("ocr_timeout")}
 return await scanScoreboard(image,row,async(canvas,numeric)=>{
 if(expired)throw Error("ocr_timeout");
 await worker.setParameters({tessedit_pageseg_mode:"7",tessedit_char_whitelist:numeric?"0123456789":""});
 const r=await worker.recognize(canvas);return r.data.text;
 });
 };
 const pending=task();
 try{return await Promise.race([pending,new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(Error("ocr_timeout"))},60000)})])}
 finally{clearTimeout(timer);try{if(worker&&!expired)await worker.terminate();else if(worker&&expired)await worker.terminate()}finally{if(expired&&!worker){pending.catch(()=>{}).finally(()=>{busy=false})}else busy=false}}
 };
}
