// Experimental Node OCR adapter. Not deployed to Supabase Edge.
// Install tesseract.js@6.0.1 in an isolated Node worker before running.
import {createWorker} from "tesseract.js";
export async function recognizeHistoryText(bytes) {
 if (!(bytes instanceof Uint8Array)||bytes.length===0||bytes.length>5*1024*1024) throw Error("invalid_image_size");
 const worker=await createWorker("eng+rus");
 try {
  const {data}=await worker.recognize(Buffer.from(bytes));
  return {text:data.text,confidence:data.confidence,review_required:true};
 } finally {await worker.terminate();}
}
