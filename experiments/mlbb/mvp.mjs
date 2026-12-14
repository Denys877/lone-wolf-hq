// Candidate only: red MVP ribbon in the highlighted player's medal region.
export function mvpCandidate({width:w,height:h,data},row){
 if(!Number.isInteger(row)||row<0||row>4||w<640||h<300||data.length!==w*h*4)return null;
 const ratio=w/h,compact=ratio>=1.55&&ratio<1.8;
 if(!compact&&(ratio<2||ratio>2.5))return null;
 const y=(compact?.285:.255)+row*(compact?.1155:.128);
 let red=0,n=0;
 for(let j=Math.floor(h*y);j<Math.floor(h*(y+.035));j++)
 for(let i=Math.floor(w*.435);i<Math.floor(w*.473);i++){
 const k=(j*w+i)*4,r=data[k],g=data[k+1],b=data[k+2];
 if(r>100&&r>g*1.35&&r>b*1.25)red++;
 n++;
 }
 const score=red/n;
 return {mvp:score>=.25?true:score<=.10?false:null,score,requires_confirmation:true};
}
