// Inject a local OCR function accepting (canvas, numeric).
// No external network or OCR engine bundled in this module.
export async function scanScoreboard(image,row,recognize){
 if(!Number.isInteger(row)||row<0||row>4)throw Error("row");
 const w=image.width,h=image.height;
 async function read(box,numeric){
 const [x,y,x2,y2]=box.map((v,i)=>Math.floor(v*(i%2?h:w)));
 const c=document.createElement("canvas");c.width=(x2-x)*4;c.height=(y2-y)*4;
 const ctx=c.getContext("2d");ctx.drawImage(image,x,y,x2-x,y2-y,0,0,c.width,c.height);
 const p=ctx.getImageData(0,0,c.width,c.height);let lo=255,hi=0;
 for(let i=0;i<p.data.length;i+=4){const v=Math.round(.299*p.data[i]+.587*p.data[i+1]+.114*p.data[i+2]);p.data[i]=v;lo=Math.min(lo,v);hi=Math.max(hi,v)}
 for(let i=0;i<p.data.length;i+=4){const v=hi>lo?Math.round(255*(p.data[i]-lo)/(hi-lo)):0;p.data[i]=p.data[i+1]=p.data[i+2]=v}ctx.putImageData(p,0,0);
 return String(await recognize(c,numeric)).trim();
 }
 const result=await read([.39,.025,.61,.13],false);
 const id=await read([.09,.97,.22,.999],true);
 const kda=[];for(const x of [.318,.338,.358]){const v=await read([x-.009,.218+row*.128,x+.009,.26+row*.128],true);kda.push(/^\d{1,3}$/.test(v)?Number(v):null)}
 const win=/VICTORY/i.test(result),loss=/DEFEAT/i.test(result);
 return {win:win===loss?null:win,battle_id:/^\d{10,30}$/.test(id)?id:null,kills:kda[0],deaths:kda[1],assists:kda[2],requires_confirmation:true};
}
