import {noise} from "./map-land.mjs";
// Mist in the woods and sparks over a mine at work: they tell nothing and may be left out.
// A few sparks over a mine where a squad is seen at work.
export function drawSparks(c,p,stamp){
 c.save();c.globalCompositeOperation="lighter";
 for(let n=0;n<7;n++){const f=(stamp/1500+n*.37)%1,a=noise(n*7+Math.floor(stamp/1500+n*.37)*3,5)*6.3;c.globalAlpha=(1-f)*.9;c.fillStyle=n%2?"#ffb04a":"#ffe2a0";const x=p.x-6+Math.cos(a)*30*f,y=p.y+16-52*f+40*f*f;c.fillRect(x,y,2.6,2.6);}
 c.restore();
}
// Thin mist between the trees. It drifts only while the map is being drawn anyway.
let mist=null;const STEP=460;
export function mistIn({x0,x1,y0,y1},drift){
 const list=[];
 for(let j=Math.floor(y0/STEP);j<=Math.floor(y1/STEP);j++)for(let i=Math.floor(x0/STEP);i<=Math.floor(x1/STEP);i++){
  const x=(i+.2+noise(i*3,j*5)*.6)*STEP,y=(j+.2+noise(i*7,j*3)*.6)*STEP;
  if(Math.sin(x/210)+Math.cos(y/250+x/480)>.55)list.push({x:x+Math.sin(drift/9000+i+j*2)*70,y:y+Math.sin(drift/13000+i*3)*14,r:190+40*noise(i,j)});
 }
 return list.slice(0,12);
}
export function drawMist(c,doc,q){
 if(!mist){
  mist=doc.createElement("canvas");mist.width=128;mist.height=56;const g=mist.getContext("2d"),m=g.createImageData(128,56);
  for(let y=0;y<56;y++)for(let x=0;x<128;x++){const e=Math.max(0,1-Math.hypot((x-64)/64,(y-28)/28)),k=(y*128+x)*4;m.data[k]=176;m.data[k+1]=196;m.data[k+2]=214;m.data[k+3]=e*(noise(x/15,y/8)*.7+noise(x/6+9,y/4)*.3)*120;}
  g.putImageData(m,0,0);
 }
 c.drawImage(mist,q.x-q.r,q.y-q.r*.42,2*q.r,q.r*.84);
}
