export function mountDragon(root,lang="ru"){
const ua=lang==="ua",tr=(r,u)=>ua?u:r,N=20;
let snake,dir,next,food,score,level=1,timer,active=false,seed,steps=0,obstacles=[],record=0;
const el=(tag,t)=>{const e=document.createElement(tag);if(t)e.textContent=t;return e;};
const select=el("select"),status=el("p"),canvas=el("canvas"),start=el("button",tr("Начать игру","Почати гру")),controls=el("div");
canvas.width=400;canvas.height=400;canvas.style.cssText="width:100%;aspect-ratio:1;border:1px solid #8a7040;border-radius:12px;touch-action:none";controls.style.cssText="display:grid;grid-template-columns:repeat(3,1fr);gap:6px";
[tr("Оруженосец","Зброєносець"),tr("Рыцарь","Лицар"),tr("Барон","Барон"),tr("Король","Король"),tr("Легендарный дракон","Легендарний дракон")].forEach((v,i)=>{const o=el("option",v);o.value=i+1;select.append(o);});
root.replaceChildren(select,status,canvas,start,controls);
const ctx=canvas.getContext("2d");const same=(a,b)=>a.x===b.x&&a.y===b.y;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
function spawn(){const free=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!snake.some(p=>p.x===x&&p.y===y)&&!obstacles.some(p=>p.x===x&&p.y===y))free.push({x,y});return free.length?free[Math.floor(random()*free.length)]:null;}
function draw(){for(let y=0;y<N;y++)for(let x=0;x<N;x++){ctx.fillStyle=(x+y)%2?"#20232a":"#292a2d";ctx.fillRect(x*20,y*20,20,20);ctx.strokeStyle="#343238";ctx.strokeRect(x*20,y*20,20,20);}for(const p of obstacles){ctx.fillStyle="#543b32";ctx.fillRect(p.x*20+1,p.y*20+1,18,18);ctx.strokeStyle="#b07849";ctx.strokeRect(p.x*20+3,p.y*20+3,14,14);}if(food){ctx.fillStyle="#d9b36a";ctx.beginPath();ctx.arc(food.x*20+10,food.y*20+10,7,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#fff0ad";ctx.stroke();}snake.forEach((p,i)=>{ctx.fillStyle=i===0?"#f1ce7b":"#92743c";ctx.fillRect(p.x*20+2,p.y*20+2,16,16);if(i===0){ctx.fillStyle="#16181c";ctx.fillRect(p.x*20+5,p.y*20+5,3,3);ctx.fillRect(p.x*20+12,p.y*20+5,3,3);}});status.textContent=tr("Золото: ","Золото: ")+score+" · "+tr("Рекорд: ","Рекорд: ")+record;}
function stop(){active=false;clearInterval(timer);select.disabled=false;start.disabled=false;}
function finish(){stop();if(score>record){record=score;try{localStorage.setItem('lw_dragon_record_'+level,String(record));}catch{}}status.textContent=tr("Игра окончена · золото: ","Гру завершено · золото: ")+score+" · "+tr("Рекорд: ","Рекорд: ")+record;}
function tick(){dir=next;steps++;const p={x:snake[0].x+dir.x,y:snake[0].y+dir.y};const eat=food&&same(p,food);if(p.x<0||p.y<0||p.x>=N||p.y>=N||obstacles.some(q=>same(q,p))||snake.slice(0,eat?snake.length:-1).some(q=>same(q,p))){finish();return;}snake.unshift(p);if(eat){score+=level*10;food=spawn();}else snake.pop();draw();if(!food)finish();}
function reset(){stop();level=Number(select.value);seed=crypto.getRandomValues(new Uint32Array(1))[0];snake=[{x:10,y:10},{x:9,y:10},{x:8,y:10}];dir=next={x:1,y:0};score=0;steps=0;obstacles=[];record=0;try{record=Number(localStorage.getItem('lw_dragon_record_'+level))||0;}catch{}for(let i=0;i<(level-1)*3;i++){const p={x:Math.floor(random()*N),y:Math.floor(random()*N)};if(Math.abs(p.x-10)+Math.abs(p.y-10)>4&&!obstacles.some(q=>same(q,p)))obstacles.push(p);}food=spawn();draw();}
function turn(x,y){if(active&&x!==-dir.x&&y!==-dir.y)next={x,y};else if(active&&x===0&&dir.x!==0)next={x,y};else if(active&&y===0&&dir.y!==0)next={x,y};}
for(const [label,x,y] of [["",0,0],["↑",0,-1],["",0,0],["←",-1,0],["↓",0,1],["→",1,0]]){const b=el("button",label);b.disabled=!label;b.onclick=()=>turn(x,y);controls.append(b);}
let touch;canvas.addEventListener("pointerdown",e=>{touch=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);});canvas.addEventListener("pointerup",e=>{if(!touch)return;const x=e.clientX-touch[0],y=e.clientY-touch[1];touch=null;if(Math.max(Math.abs(x),Math.abs(y))<10)return;Math.abs(x)>Math.abs(y)?turn(Math.sign(x),0):turn(0,Math.sign(y));});
start.onclick=()=>{reset();active=true;select.disabled=true;start.disabled=true;timer=setInterval(tick,[0,240,190,150,115,85][level]);};reset();return stop;
}
