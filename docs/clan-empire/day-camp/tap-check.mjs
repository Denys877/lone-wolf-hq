// every object of the camp is tapped where it is seen; then the screen is turned and all is tapped again
const want={hero:"hero",map:"map",lair:"lair",hunt:"hunt",guide:"guide",quests:"quests",clan:"clan",shop:"shop",daily:"daily",craft:"craft",bag:"bag"};
export default async({page,wait,shot,shut})=>{
 const turnTo=process.env.TURN?.split("x").map(Number);
 const round=async name=>{
  await wait(1500);await shut();
  const spots=await page.evaluate(()=>{const c=document.querySelector("#camp"),R=c.getBoundingClientRect();const vis=(x,y)=>{const e=document.elementFromPoint(x,y);return e;};
   return [...c.querySelectorAll(":scope>.camp-track>.camp-spot")].filter(b=>b.checkVisibility()).map(b=>{const r=b.getBoundingClientRect();let n=0,hits=[],all=0;for(let i=0;i<16;i++)for(let j=0;j<16;j++){const x=r.left+(i+.5)*r.width/16,y=r.top+(j+.5)*r.height/16;all++;if(x<1||y<1||x>innerWidth-1||y>innerHeight-1)continue;if(vis(x,y)===b){n++;hits.push([x,y]);}}
    const mx=hits.reduce((a,p)=>a+p[0],0)/n,my=hits.reduce((a,p)=>a+p[1],0)/n;hits.sort((p,q)=>Math.hypot(p[0]-mx,p[1]-my)-Math.hypot(q[0]-mx,q[1]-my));const xs=hits.map(p=>p[0]),ys=hits.map(p=>p[1]);
    return {id:b.dataset.spot,share:Math.round(n/all*100),w:Math.round(Math.max(...xs)-Math.min(...xs)+r.width/16),h:Math.round(Math.max(...ys)-Math.min(...ys)+r.height/16),at:hits[0]};});});
  const bad=[];
  for(const s of spots){
   if(!s.at){bad.push(s.id+" cannot be tapped");continue;}
   await page.mouse.click(...s.at);await wait(620);
   const got=await page.evaluate(()=>({view:document.body.dataset.view,card:!!document.querySelector("#camp>.camp-card:not([hidden])")}));
   const ok=want[s.id]?got.view===want[s.id]:got.card;if(!ok)bad.push(s.id+" -> "+JSON.stringify(got));
   if(got.card)await page.evaluate(()=>document.querySelector("#camp>.camp-card:not([hidden]) .world-close")?.click());
   await page.evaluate(async()=>{const m=await import("./home-scene.mjs");m.showView(document,"home");document.querySelectorAll("dialog").forEach(d=>d.close());});await wait(160);
  }
  console.log(name,await page.evaluate(()=>{const c=document.querySelector("#camp").getBoundingClientRect(),t=document.querySelector("#camp .camp-track").getBoundingClientRect();return Math.round(c.width)+"x"+Math.round(c.height)+" cover "+(t.left<=c.left+.5&&t.right>=c.right-.5&&t.bottom>=c.bottom-.5)+" "+document.querySelector("#camp .camp-back").dataset.path;}),spots.map(s=>s.id+":"+s.w+"x"+s.h).join(" "),"BAD",JSON.stringify(bad));
 };
 await round("as is");
 if(turnTo){const t0=Date.now();await page.setViewportSize({width:turnTo[0],height:turnTo[1]});await wait(60);await shot("turning");await wait(1200);await shut();await shot("turned");await round("turned");
  // and back: the first painting comes at once
  await page.setViewportSize({width:turnTo[1],height:turnTo[0]});await wait(900);await shot("back");}
};
