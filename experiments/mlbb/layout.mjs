// Layout heuristic for the two observed landscape scoreboard variants.
// Input is decoded RGBA ImageData. Return candidate only, never verified identity.
export function highlightedRow({width:w,height:h,data}){
 if(w<640||h<300||w/h<2||w/h>2.5||data.length!==w*h*4)return null;
 const scores=Array.from({length:5},(_,i)=>{
 let sum=0,n=0;
 for(let y=Math.floor(h*(.27+i*.128));y<Math.floor(h*(.29+i*.128));y++)
 for(let x=Math.floor(w*.065);x<Math.floor(w*.08);x++){sum+=data[(y*w+x)*4+1];n++}
 return sum/n;
 });
 const ranked=scores.map((score,row)=>({score,row})).sort((a,b)=>b.score-a.score);
 if(ranked[0].score-ranked[1].score<20)return null;
 return {row:ranked[0].row,side:"left",requires_confirmation:true};
}
export function cropRegions(row){
 if(!Number.isInteger(row)||row<0||row>4)throw Error("invalid row");
 return {result:[.33,0,.34,.15],battleId:[.045,.965,.35,.035],player:[.185,.215+row*.128,.235,.055]};
}
