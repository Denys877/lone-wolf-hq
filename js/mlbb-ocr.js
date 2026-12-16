/* Draft parser: no OCR runtime or network dependency yet. */
function lwParseBattleId(text) {
 if(typeof text!=="string" || text.length>100000) return null;
 const matches=new Set();
 const pattern=/(?:^|\n)\s*(?:Battle\s*ID|Match\s*ID|Боевой\s*ID|Бойовий\s*ID|ID\s*(?:du\s+match|de\s+la\s+partie|du\s+combat)|ID\s*матча|ID\s*матчу|ID\s*боя|ID\s*бою)\s*[:：#]?\s*([0-9](?:[ \t]*[0-9]){0,29})(?![ \t]*[0-9])[ \t]*(?=\r?\n|$)/giu;
 for(const match of text.matchAll(pattern)) matches.add(match[1].replace(/[ \t]/g,""));
 return matches.size===1?[...matches][0]:null;
}

let lwOcrRuntimePromise;
function lwLoadOcrRuntime(){
 if(typeof globalThis.Tesseract?.createWorker==="function")return Promise.resolve();
 if(lwOcrRuntimePromise)return lwOcrRuntimePromise;
 lwOcrRuntimePromise=new Promise((resolve,reject)=>{
  const script=document.createElement("script");
  script.src="https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
  let timer;
  const finish=ok=>{clearTimeout(timer);script.onload=script.onerror=null;if(ok&&typeof globalThis.Tesseract?.createWorker==="function")resolve();else{script.remove();reject(new Error("ocr_unavailable"));}};
  script.onload=()=>finish(true);script.onerror=()=>finish(false);
  timer=setTimeout(()=>finish(false),30000);document.head.appendChild(script);
 }).catch(error=>{lwOcrRuntimePromise=undefined;throw error;});
 return lwOcrRuntimePromise;
}

async function lwRecognizeMatch(file, onProgress=()=>{}) {
 if(!(file instanceof Blob)||file.size<12||file.size>5242880||!["image/png","image/jpeg","image/webp"].includes(file.type)) throw new Error("invalid_image");
 await lwLoadOcrRuntime();
 let worker;
 try {
  worker=await globalThis.Tesseract.createWorker("eng+rus+ukr+fra",1,{logger:m=>{
   if(m.status==="recognizing text"&&Number.isFinite(m.progress)) onProgress(Math.max(0,Math.min(1,m.progress)));
  }});
  const result=await worker.recognize(file);
  return {...lwParseMatchText(result.data.text),lines:result.data.text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)};
 } finally {
  if(worker) await worker.terminate();
 }
}

function lwParseMatchText(text){const lines=text.split(/\r?\n/).map(x=>x.trim());const win=lines.some(x=>/^(VICTORY|ПОБЕДА|ПЕРЕМОГА|VICTOIRE)$/iu.test(x));const loss=lines.some(x=>/^(DEFEAT|ПОРАЖЕНИЕ|ПОРАЗКА|DÉFAITE)$/iu.test(x));return {id:lwParseBattleId(text),result:win===loss?null:win?"win":"loss",kda:lwParseExplicitKda(text)};}
async function lwRecognizeBattleId(file,onProgress){return (await lwRecognizeMatch(file,onProgress)).id;}

function lwParseExplicitKda(text){const found=new Set();for(const m of text.matchAll(/(?:^|\n)[ \t]*(?:KDA|KILLS\s*\/\s*DEATHS\s*\/\s*ASSISTS)[ \t]*[:：]?[ \t]*(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{1,2})[ \t]*(?=\r?\n|$)/giu))found.add([m[1],m[2],m[3]].map(Number).join("/"));return found.size===1?[...found][0].split("/").map(Number):null;}

function lwNicknameSeen(lines,nickname){const norm=x=>x.normalize("NFC").trim().toLowerCase().replace(/\s+/gu," ");if(typeof nickname!=="string"||!nickname.trim()||!Array.isArray(lines))return false;const n=norm(nickname);return lines.some(x=>{if(typeof x!=="string")return false;const line=norm(x).replace(/^(?:[♂♀]\s*)?lw\s+/u,"");if(line===n)return true;if(n.length<3||!line.startsWith(n))return false;return /^\s+\d{1,2}(?:\s*\/\s*|\s+)\d{1,2}(?:\s*\/\s*|\s+)\d{1,2}(?:\s|$)/u.test(line.slice(n.length));});}

function lwPlayerKda(lines,nickname){
 if(typeof nickname!=="string"||nickname.trim().length<3||!Array.isArray(lines))return null;
 const norm=x=>x.normalize("NFC").trim().toLowerCase().replace(/\s+/gu," ");
 const n=norm(nickname),found=[];
 for(const x of lines){if(typeof x!=="string")continue;
 const line=norm(x).replace(/^(?:[♂♀]\s*)?lw\s+/u,"");
 if(!line.startsWith(n))continue;
 const m=line.slice(n.length).match(/^\s+(\d{1,2})\s+(\d{1,2})\s+(\d{1,2})\s+(\d{3,6})(?=\s|$)/u);
 if(m)found.push(m.slice(1,4).map(Number));
 }
 return found.length===1?found[0]:null;
}
