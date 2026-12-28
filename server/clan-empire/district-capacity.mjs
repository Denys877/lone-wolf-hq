// Run: node district-capacity.mjs random|tight|slots 160,200 — how many homes a district really holds.
// Real capacity of the green belt. Zones scale: green 1/4 of the side, red the middle 1/4.
const D=4,rng=s=>()=>(s=s*48271%2147483647)/2147483647;
function run(S,mode,seed,{rocks,sites,metric="cheb",points=1}){
 const r=rng(seed*7919+13);for(let i=0;i<20;i++)r();
 const G=S/4,N=S*S,ring=c=>{const x=c%S,y=c/S|0;return Math.min(x,y,S-1-x,S-1-y);},green=c=>ring(c)<G;
 const busy=new Uint8Array(N),near=(c,d,f)=>{const x=c%S,y=c/S|0;for(let j=Math.max(0,y-d);j<=Math.min(S-1,y+d);j++)for(let i=Math.max(0,x-d);i<=Math.min(S-1,x+d);i++)f(j*S+i,i-x,j-y);};
 const slot=c=>c%S%D===2&&(c/S|0)%D===2;
 const all=[];for(let c=0;c<N;c++)if(green(c))all.push(c);
 const obst=new Uint8Array(N);let put=0,tries=0;const want=rocks+sites;
 // Obstacles never touch each other. In the "slots" plan they never touch a place for a home.
 while(put<want&&tries++<4e6){const c=all[r()*all.length|0];if(mode==="slots"&&!(c%S%D===0||(c/S|0)%D===0))continue;let ok=true;near(c,1,q=>{if(obst[q])ok=false;});if(!ok)continue;obst[c]=1;put++;}
 for(let c=0;c<N;c++)if(obst[c])near(c,points-1,q=>{busy[q]=1;});
 let open=all.filter(c=>!busy[c]&&(mode!=="slots"||slot(c)));const at0=open.length,homes=[];
 const bad=(dx,dy)=>metric==="cheb"?true:dx*dx+dy*dy<D*D;
 const block=c=>near(c,D-1,(q,dx,dy)=>{if(bad(dx,dy))busy[q]=1;});
 const count={};const alive=()=>open.reduce((n,c)=>n+!busy[c],0);
 for(;;){
  let c=-1;
  if(mode==="tight"&&homes.length){ // of 40 random open cells the one that wastes the least ground
   let best=1e9;for(let k=0;k<40;k++){const q=open[r()*open.length|0];if(busy[q])continue;let n=0;near(q,D-1,(z,dx,dy)=>{if(bad(dx,dy)&&green(z)&&!busy[z])n++;});if(n<best){best=n;c=q;}}
  }else for(let k=0;k<60&&c<0;k++){const q=open[r()*open.length|0];if(!busy[q])c=q;}
  if(c<0){open=open.filter(q=>!busy[q]);if(!open.length)break;continue;}
  homes.push(c);block(c);
  if([100,250,500,750,1000].includes(homes.length))count[homes.length]=alive();
 }
 return {put,at0,max:homes.length,count};
}
const avg=l=>Math.round(l.reduce((a,b)=>a+b,0)/l.length),mode=process.argv[2];
for(const S of process.argv[3].split(",").map(Number)){
 const f=(S/160)**2;
 for(const [name,o] of [["empty land",{rocks:0,sites:0}],["400 rocks+1500 sites, home may touch",{rocks:Math.round(400*f),sites:1500,points:1}],["400 rocks+1500 sites, one cell apart",{rocks:Math.round(400*f),sites:1500,points:2}]])for(const metric of ["cheb","euclid"]){
  if(mode==="slots"&&(metric==="euclid"||o.points===2))continue;
  const R=[1,2,3,4,5].map(s=>run(S,mode,s,{...o,metric}));
  console.log(`${S} ${mode} ${metric} | ${name} | max ${R.map(x=>x.max).join("/")} avg ${avg(R.map(x=>x.max))} | free cells at 100..1000: ${[100,250,500,750,1000].map(k=>R.every(x=>k in x.count)?avg(R.map(x=>x.count[k])):"-").join(" ")}`+(R[0].put<o.rocks+o.sites?" (obstacles only "+R[0].put+")":""));
 }
}
