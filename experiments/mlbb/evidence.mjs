// Browser-side evidence preparation only; server must independently validate bytes.
export async function prepareEvidence(file){
 if(!file||!Number.isSafeInteger(file.size)||file.size<12||file.size>5*1024*1024)throw Error("file_size");
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(bytes.length!==file.size)throw Error("file_size");
 const png=[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v);
 const jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 const webp=String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,12))==="WEBP";
 const mime=png?"image/png":jpeg?"image/jpeg":webp?"image/webp":null;
 if(!mime||file.type!==mime)throw Error("file_type");
 const digest=await crypto.subtle.digest("SHA-256",bytes);
 return {blob:new Blob([bytes],{type:mime}),mime,size:bytes.length,sha256:Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,"0")).join("")};
}
export function mountEvidence(root,{language="ru",onReady}){
 const uk=language==="uk",t=(r,u)=>uk?u:r;
 const input=document.createElement("input");input.type="file";input.accept="image/png,image/jpeg,image/webp";
 const status=document.createElement("p");status.setAttribute("role","status");
 const preview=document.createElement("img");preview.alt=t("Предпросмотр","Попередній перегляд");preview.style.maxWidth="100%";preview.hidden=true;
 let url=null,revision=0;
 const clear=()=>{if(url)URL.revokeObjectURL(url);url=null;preview.removeAttribute("src");preview.hidden=true;};
 input.onchange=async()=>{const rev=++revision;clear();onReady(null);status.textContent="";const file=input.files?.[0];if(!file)return;
 try{const evidence=await prepareEvidence(file);if(rev!==revision)return;url=URL.createObjectURL(evidence.blob);preview.src=url;await preview.decode();if(rev!==revision)return;if(preview.naturalWidth*preview.naturalHeight>16000000)throw Error("dimensions");preview.hidden=false;onReady(evidence);status.textContent=t("Файл подготовлен. Ещё не отправлен.","Файл підготовлено. Ще не надіслано.");}
 catch{if(rev!==revision)return;clear();onReady(null);status.textContent=t("Выберите корректный PNG, JPEG или WebP до 5 МБ.","Виберіть коректний PNG, JPEG або WebP до 5 МБ.");}};
 root.append(input,status,preview);return ()=>{revision++;clear();input.onchange=null;onReady(null);input.remove();status.remove();preview.remove()};
}
