// Draws the land of the small map from the very data of the big one: node smallmap.mjs OUT.ppm, then WebP by cwebp or Pillow.
import {writeFileSync} from "node:fs";
const app=new URL("../../release/clan-empire-preview/",import.meta.url).href,[G,W,P,M]=await Promise.all(["map-ground.mjs","map-water.mjs","map-peaks.mjs","map-world.mjs"].map(f=>import(app+f)));
const N=600,K=G.WORLD/N,wood=new Float32Array(N*N),out=Buffer.alloc(N*N*3);
const blob=(a,x,y,r,v)=>{const X=x/K,Y=y/K,R=r/K;for(let j=Math.max(0,Math.floor(Y-R));j<=Math.min(N-1,Y+R);j++)for(let i=Math.max(0,Math.floor(X-R));i<=Math.min(N-1,X+R);i++){const d=Math.hypot(i-X,j-Y)/R;if(d<1)a[j*N+i]=Math.max(a[j*N+i],v*(1-d*d));}};
const count=Math.round((M.SIZE/M.SECTOR)**2);for(let s=0;s<count;s++)for(const n of G.natureOf(s))if(["firs","trees"].includes(n.k))blob(wood,n.x,n.y-40,230,1);
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),noise=(i,j)=>{const v=Math.sin(i*127.1+j*311.7)*43758.5453;return v-Math.floor(v);};
for(let j=0;j<N;j++)for(let i=0;i<N;i++){
 const k=j*N+i,q=noise(i>>2,j>>2)*.4+.3,big=.5+.5*Math.sin(i/31)*Math.cos(j/27+i/60);let c=mix([74,88,48],[92,100,56],q*.6+big*.4);
 const w=wood[k],up=w-(wood[Math.max(0,k-N-1)]??0);if(w>.3)c=mix(c,mix([34,60,34],[46,76,42],Math.min(1,Math.max(0,.45+up*1.5+q*.3-.15))),Math.min(.62,w*1.1));
 const d=Math.max(...[[0,0],[.8,0],[-.8,0],[0,.8],[0,-.8]].map(([x,y])=>W.depthAt((i+.5+x)*K,(j+.5+y)*K)));if(d>-10)c=d>-6?mix([72,140,164],[34,88,120],Math.min(1,Math.max(0,d)/90)):mix(c,[150,136,98],Math.min(1,(26+d)/26)*.75);
 for(let n=0;n<3;n++)out[k*3+n]=Math.max(0,Math.min(255,c[n]));
}
// Mountains: two or three cones each, lit from the left, with snow on the high ones.
// The picture is small: lonely rocks are left out, the ranges are drawn larger.
const range=P.peaks.filter(p=>P.peaks.filter(q=>Math.hypot(q.x-p.x,q.y-p.y)<1100).length>3);
for(const p of range.sort((a,b)=>a.y-b.y)){const w=p.w/K*1.15;for(const [dx,dy,q] of [[-.36,-.12,.72],[.38,-.1,.66],[0,0,1]]){const cx=p.x/K+dx*w,cy=p.y/K+dy*w,h=Math.max(5,w*.95*q),half=Math.max(4,w*.6*q);
 for(let j=Math.floor(cy-h);j<=cy;j++){const v=(j-cy+h)/h,r=half*v*(.9+.2*noise(j,3));for(let i=Math.floor(cx-r);i<=cx+r;i++){if(i<0||j<0||i>=N||j>=N)continue;const u=(i-cx)/half+(noise(i>>1,j>>1)-.5)*.22,snow=v<.3&&q===1,c=u<.04?(snow?[214,220,226]:mix([150,150,152],[104,104,106],v)):(snow?[128,138,156]:mix([74,77,88],[48,52,56],v)),n=(noise(i,j)-.5)*16;for(let m=0;m<3;m++)out[(j*N+i)*3+m]=Math.max(0,Math.min(255,c[m]+n));}}}}
writeFileSync(process.argv[2],Buffer.concat([Buffer.from(`P6\n${N} ${N}\n255\n`),out]));
