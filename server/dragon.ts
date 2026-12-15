// Deterministic replay verifier for ranked Dragon runs.
export function verifyDragon(seed:number,level:number,turns:number[]){
 if(!Number.isInteger(seed)||seed<0||seed>4294967295||!Number.isInteger(level)||level<1||level>5||!Array.isArray(turns)||turns.length<1||turns.length>20000)return null;
 const N=20;let snake=[{x:10,y:10},{x:9,y:10},{x:8,y:10}],obstacles:{x:number,y:number}[]=[],score=0,dir=0;
 const dirs=[[1,0],[0,1],[-1,0],[0,-1]],same=(a:any,b:any)=>a.x===b.x&&a.y===b.y;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 for(let i=0;i<(level-1)*3;i++){const p={x:Math.floor(random()*N),y:Math.floor(random()*N)};if(Math.abs(p.x-10)+Math.abs(p.y-10)>4&&!obstacles.some(q=>same(q,p)))obstacles.push(p);}
 function spawn(){const free=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++){const p={x,y};if(!snake.some(q=>same(q,p))&&!obstacles.some(q=>same(q,p)))free.push(p);}return free.length?free[Math.floor(random()*free.length)]:null;}
 let food=spawn();
 for(let i=0;i<turns.length;i++){const d=turns[i];if(!Number.isInteger(d)||d<0||d>3||(d+2)%4===dir)return null;dir=d;const p={x:snake[0].x+dirs[d][0],y:snake[0].y+dirs[d][1]},eat=food&&same(p,food);if(p.x<0||p.y<0||p.x>=N||p.y>=N||obstacles.some(q=>same(q,p))||snake.slice(0,eat?snake.length:-1).some(q=>same(q,p)))return i===turns.length-1?{score,steps:i+1}:null;snake.unshift(p);if(eat){score+=level*10;food=spawn();}else snake.pop();if(!food)return i===turns.length-1?{score,steps:i+1}:null;}
 return null;
}
