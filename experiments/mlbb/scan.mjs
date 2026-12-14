// Inject a local OCR function accepting (canvas, numeric).
// No external network or OCR engine bundled in this module.
export function scanRegions(w,h,row){
 if(!Number.isInteger(row)||row<0||row>4||w<640||h<300)throw Error("layout");
 const ratio=w/h,compact=ratio>=1.55&&ratio<1.8;
 if(!compact&&(ratio<2||ratio>2.5))throw Error("layout");
 const y=(compact?.251:.222)+row*(compact?.1155:.128);
 const centers=compact?[.317,.341,.366]:[.322,.342,.362];
 return {result:[.38,.025,.62,.13],id:compact?[.068,.975,.20,.999]:[.11,.975,.225,.999],kda:centers.map(x=>[x-.010,y,x+.010,y+.035])};
}
export async function scanScoreboard(image,row,recognize){
 if(!Number.isInteger(row)||row<0||row>4)throw Error("row");
 const w=image.width,h=image.height,regions=scanRegions(w,h,row);
 async function read(box,numeric){
 const [x,y,x2,y2]=box.map((v,i)=>Math.floor(v*(i%2?h:w)));
 const c=document.createElement("canvas");c.width=(x2-x)*4;c.height=(y2-y)*4;
 const ctx=c.getContext("2d");ctx.drawImage(image,x,y,x2-x,y2-y,0,0,c.width,c.height);
 const p=ctx.getImageData(0,0,c.width,c.height);let lo=255,hi=0;
 for(let i=0;i<p.data.length;i+=4){const v=Math.round(.299*p.data[i]+.587*p.data[i+1]+.114*p.data[i+2]);p.data[i]=v;lo=Math.min(lo,v);hi=Math.max(hi,v)}
 for(let i=0;i<p.data.length;i+=4){const v=hi>lo?Math.round(255*(p.data[i]-lo)/(hi-lo)):0;p.data[i]=p.data[i+1]=p.data[i+2]=v}ctx.putImageData(p,0,0);
 return String(await recognize(c,numeric)).trim();
 }
 const result=await read(regions.result,false);
 const id=await read(regions.id,true);
 const kda=[];for(const box of regions.kda){const v=await read(box,true);kda.push(/^\d{1,3}$/.test(v)?Number(v):null)}
 const win=/VICTORY/i.test(result),loss=/DEFEAT/i.test(result);
 return {win:win===loss?null:win,battle_id:/^\d{10,30}$/.test(id)?id:null,kills:kda[0],deaths:kda[1],assists:kda[2],requires_confirmation:true};
}
