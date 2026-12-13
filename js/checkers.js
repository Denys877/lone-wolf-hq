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
 let b=initial(),side=1,selected=-1,chain=false,blocked=[],winner=0,quiet=0,draw=false,seen=new Map();
 function reset(){b=initial();side=1;selected=-1;chain=false;blocked=[];winner=0;quiet=0;draw=false;seen=new Map([[b.join(',')+':'+side,1]]);render();}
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
 function render(){
  const board=document.getElementById('checkers-board');if(!board)return;board.replaceChildren();const opts=available();
  for(let i=0;i<64;i++){const cell=document.createElement('button');const dark=(i%8+Math.floor(i/8))%2===1;cell.className='lw-square '+(dark?'dark':'light');cell.disabled=!dark;cell.setAttribute('aria-label','abcdefgh'[i%8]+(8-Math.floor(i/8)));if(i===selected)cell.classList.add('selected');if(opts.some(x=>x.from===selected&&x.to===i))cell.classList.add('target');if(b[i]){const piece=document.createElement('span');piece.className='lw-piece '+(b[i]>0?'white':'black');piece.textContent=Math.abs(b[i])===2?'♛':'';if(blocked.includes(i))piece.style.opacity='.25';cell.append(piece);}cell.onclick=()=>play(i);board.append(cell);}
  const name=s=>s===1?tr('Белые','Білі'):tr('Чёрные','Чорні');
  document.getElementById('checkers-status').textContent=winner?name(winner)+tr(' победили',' перемогли'):draw?tr('Ничья','Нічия'):name(side)+tr(' — ход',' — хід')+(chain?tr(' · продолжите взятие',' · продовжіть взяття'):opts.some(x=>x.take>=0)?tr(' · взятие обязательно',' · взяття обов’язкове'):'');
 }
 return {initial,moves,legal,reset,render};
})();
function openCheckers(){show('checkers');LWCheckers.render();}
translations.push(['Игровая зона','Ігрова зона'],['Шашки','Шашки'],['Два игрока на одном устройстве','Два гравці на одному пристрої'],['Новая партия','Нова партія'],['Взятие обязательно. Дамка ходит по диагонали на любое расстояние.','Взяття обов’язкове. Дамка ходить по діагоналі на будь-яку відстань.']);
