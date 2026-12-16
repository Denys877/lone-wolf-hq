// Local Russian checkers, 8x8. Positive white, negative black; 2 = king.
const LWCheckers=(()=>{
 const dirs=[[-1,-1],[-1,1],[1,-1],[1,1]];
 const inside=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
 const initial=()=>Array.from({length:64},(_,i)=>((i%8+Math.floor(i/8))%2===1)?(i<24?-1:i>=40?1:0):0);
 function moves(b,i,capture,blocked=[]){
  const p=b[i];if(!p)return [];const out=[];
  for(const [dr,dc] of dirs){
   if(!capture&&Math.abs(p)===1&&dr!==-Math.sign(p))continue;
   let r=Math.floor(i/8)+dr,c=i%8+dc,enemy=-1;
   while(inside(r,c)){
    const j=r*8+c;if(blocked.includes(j))break;
    if(b[j]){
     if(!capture||Math.sign(b[j])===Math.sign(p)||enemy!==-1)break;
     enemy=j;
    }else if(!capture||enemy!==-1){out.push({from:i,to:j,take:enemy});if(Math.abs(p)===1)break;}
    if(Math.abs(p)===1&&(!capture||enemy===-1||Math.abs(r-Math.floor(i/8))>=2))break;
    r+=dr;c+=dc;
   }
  }return out;
 }
 function legal(b,side){const own=b.map((p,i)=>Math.sign(p)===side?i:-1).filter(i=>i>=0);const caps=own.flatMap(i=>moves(b,i,true));return caps.length?caps:own.flatMap(i=>moves(b,i,false));}
 let mode=0, generation=0, pending=false,streakGeneration=-1;
 let b=initial(),side=1,selected=-1,chain=false,blocked=[],winner=0,quiet=0,draw=false,seen=new Map();
 function reset(){generation++;pending=false;b=initial();side=1;selected=-1;chain=false;blocked=[];winner=0;quiet=0;draw=false;seen=new Map([[b.join(',')+':'+side,1]]);render();}
 function available(){return winner||draw?[]:chain?moves(b,selected,true,blocked):legal(b,side);}
 function play(i){
  if(winner||draw)return;const opts=available(),m=opts.find(x=>x.from===selected&&x.to===i);
  if(!m){if(!chain&&opts.some(x=>x.from===i)){selected=i;render();}return;}
  const p=b[m.from];b[m.from]=0;b[i]=p;
  if(Math.abs(p)===1&&(side===1&&i<8||side===-1&&i>=56))b[i]=side*2;
  if(m.take>=0){blocked.push(m.take);selected=i;chain=true;if(moves(b,i,true,blocked).length){render();return;}}
  for(const j of blocked)b[j]=0;
  quiet=blocked.length||Math.abs(p)===1?0:quiet+1;blocked=[];chain=false;selected=-1;side=-side;
  if(!legal(b,side).length)winner=-side;
  const key=b.join(',')+':'+side;seen.set(key,(seen.get(key)||0)+1);if(!winner&&(seen.get(key)>=3||quiet>=30))draw=true;
  render();
 }
 function simulate(board,m,side,removed=[]){
 const next=board.slice(), taken=removed.slice();next[m.to]=next[m.from];next[m.from]=0;
 if(Math.abs(next[m.to])===1&&(side===1?m.to<8:m.to>=56))next[m.to]=side*2;
 if(m.take>=0)taken.push(m.take);
 const more=m.take>=0?moves(next,m.to,true,taken):[];
 return {next,taken,more};
 }
 function evaluate(board){let v=0;for(let i=0;i<64;i++){const p=board[i];if(!p)continue;const r=Math.floor(i/8),c=i%8,sign=-Math.sign(p);let value=Math.abs(p)===2?3.5:1+(p<0?r:7-r)*.045;value+=(r>=2&&r<=5&&c>=2&&c<=5)?.09:0;if(Math.abs(p)===1&&(p<0?r===0:r===7))value+=.12;for(const [dr,dc] of dirs){if(inside(r+dr,c+dc)&&Math.sign(board[(r+dr)*8+c+dc])===Math.sign(p))value+=.025;}v+=sign*value;}return v;}
 let deadline=0,nodesSearched=0;
 const timeout={};
 function score(board,m,side,removed,depth,alpha,beta){
 if((++nodesSearched&63)===0&&performance.now()>deadline)throw timeout;
 const {next,taken,more}=simulate(board,m,side,removed);
 if(more.length)return searchMoves(next,more,side,taken,depth,alpha,beta);
 for(const j of taken)next[j]=0;
 const opts=legal(next,-side);if(!opts.length)return side===-1?1000+depth:-1000-depth;
 if(depth<=0)return evaluate(next);
 return searchMoves(next,opts,-side,[],depth-1,alpha,beta);
 }
 function searchMoves(board,opts,side,removed,depth,alpha,beta){
 let best=side===-1?-Infinity:Infinity;
 for(const x of opts){const v=score(board,x,side,removed,depth,alpha,beta);
 if(side===-1){best=Math.max(best,v);alpha=Math.max(alpha,best);}else{best=Math.min(best,v);beta=Math.min(beta,best);}
 if(alpha>=beta)break;}return best;
 }
 function choose(opts){
 let bestMove=opts[Math.floor(Math.random()*opts.length)];if(mode===1)return bestMove;
 const maxDepth=[0,0,2,4,6,12][mode],budget=[0,0,100,180,300,550][mode];deadline=performance.now()+budget;nodesSearched=0;
 for(let depth=0;depth<=maxDepth;depth++){let best=-Infinity,candidate=bestMove;
 try{const ordered=[bestMove,...opts.filter(x=>x!==bestMove)];for(const x of ordered){if(performance.now()>deadline)throw timeout;const v=score(b,x,-1,blocked,depth,best,Infinity);if(v>best){best=v;candidate=x;}}bestMove=candidate;if(best>=1000)break;}catch(e){if(e!==timeout)throw e;break;}}
 return bestMove;
 }
 function schedule(){
 if(!mode||side!==-1||winner||draw||pending)return;
 pending=true;const token=generation;
 setTimeout(()=>{if(token!==generation)return;pending=false;if(!mode||side!==-1||winner||draw)return;
 const opts=available();if(!opts.length)return;
 const m=choose(opts);
 selected=m.from;play(m.to);
 },60);
 }
 function setMode(value){mode=[0,1,2,3,4,5].includes(Number(value))?Number(value):0;reset();}
 function render(){if((winner||draw)&&streakGeneration!==generation){streakGeneration=generation;window.lwTrainingStreak?.('checkers');window.lwGameEnd?.({winner:draw?null:winner===1?"w":"b",player:mode?"w":null,reason:draw?"draw":"checkers",again:reset});}
  const board=document.getElementById('checkers-board');if(!board)return;const opts=available();const targets=new Set(opts.filter(x=>x.from===selected).map(x=>x.to));if(board.children.length!==64)board.replaceChildren();
  for(let i=0;i<64;i++){const existing=board.children[i];const cell=existing||document.createElement('button');const dark=(i%8+Math.floor(i/8))%2===1;cell.className='lw-square '+(dark?'dark':'light');cell.disabled=!dark||(mode>0&&side===-1);cell.setAttribute('aria-label','abcdefgh'[i%8]+(8-Math.floor(i/8)));if(i===selected)cell.classList.add('selected');if(targets.has(i))cell.classList.add('target');const signature=b[i]+':'+blocked.includes(i);if(cell.dataset.piece!==signature){cell.dataset.piece=signature;cell.replaceChildren();if(b[i]){const piece=document.createElement('span');piece.className='lw-piece '+(b[i]>0?'white':'black');piece.textContent=Math.abs(b[i])===2?'♛':'';if(blocked.includes(i))piece.style.opacity='.25';cell.append(piece);}}cell.onclick=()=>{if(!mode||side===1)play(i);};if(!existing)board.append(cell);}
  schedule();
  const name=s=>s===1?tr('Белые','Білі'):tr('Чёрные','Чорні');
  document.getElementById('checkers-status').textContent=winner?name(winner)+tr(' победили',' перемогли'):draw?tr('Ничья','Нічия'):name(side)+tr(' — ход',' — хід')+(chain?tr(' · продолжите взятие',' · продовжіть взяття'):opts.some(x=>x.take>=0)?tr(' · взятие обязательно',' · взяття обов’язкове'):'');
 }
 return {initial,moves,legal,reset,render,setMode};
})();
function openCheckers(){show('checkers');LWCheckers.render();}
translations.push(['Игровая зона','Ігрова зона'],['Шашки','Шашки'],['Два игрока на одном устройстве','Два гравці на одному пристрої'],['Новая партия','Нова партія'],['Взятие обязательно. Дамка ходит по диагонали на любое расстояние.','Взяття обов’язкове. Дамка ходить по діагоналі на будь-яку відстань.']);
