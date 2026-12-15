import {createChessGame} from "./chess-engine.js";
export async function mountChess(root){
 const {game,computer}=await createChessGame();
 let selected=null,level=0,generation=0,pending=false; let worker=null;try{worker=new Worker(new URL("./chess-worker.js?v=933",import.meta.url),{type:"module"});}catch{}
 const glyph={k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
 const status=document.createElement("p"),board=document.createElement("div"),mode=document.createElement("select"),reset=document.createElement("button"),promotion=document.createElement("div");
 board.className="lw-chess-board";status.setAttribute("role","status");
 ["2 игрока","Easy","Medium","Hard","Expert","Legendary"].forEach((label,i)=>{const o=document.createElement("option");o.value=i;o.textContent=label;mode.append(o);});
 reset.textContent="Новая партия";root.replaceChildren(mode,status,board,promotion,reset);
 const cells=[];for(let i=0;i<64;i++){const c=document.createElement("button");c.className="lw-square "+((i%8+Math.floor(i/8))%2?"dark":"light");const sq="abcdefgh"[i%8]+(8-Math.floor(i/8));c.setAttribute("aria-label",sq);c.onclick=()=>click(sq);board.append(c);cells.push(c);}
 function restart(){generation++;pending=false;selected=null;game.reset();promotion.replaceChildren();render();}
 mode.onchange=()=>{level=Number(mode.value);restart();};reset.onclick=restart;
 function render(){const targets=selected?game.moves({square:selected,verbose:true}).map(m=>m.to):[];cells.forEach((c,i)=>{const sq="abcdefgh"[i%8]+(8-Math.floor(i/8)),p=game.get(sq);c.textContent=p?glyph[p.type]:"";c.classList.toggle("white-piece",p?.color==="w");c.classList.toggle("black-piece",p?.color==="b");c.classList.toggle("selected",sq===selected);c.classList.toggle("target",targets.includes(sq));c.disabled=pending||game.isGameOver();});status.textContent=game.isCheckmate()?(game.turn()==="w"?"Чёрные победили":"Белые победили"):game.isDraw()?"Ничья":(game.turn()==="w"?"Белые":"Чёрные")+" — ход"+(game.isCheck()?" · Шах":"");}
 function play(m){game.move(m);selected=null;promotion.replaceChildren();if(level&&game.turn()==="b"&&!game.isGameOver()){pending=true;const token=generation;render();const fallback=()=>{if(token!==generation||!pending)return;try{computer(level);}finally{pending=false;render();}};if(worker){const timeout=setTimeout(fallback,3000);worker.onmessage=e=>{if(e.data.token!==token)return;clearTimeout(timeout);if(token!==generation||!pending)return;try{if(!e.data.move)throw Error("no move");game.move(e.data.move);pending=false;render();}catch{fallback();}};worker.onerror=()=>{clearTimeout(timeout);fallback();};worker.postMessage({token,fen:game.fen(),level});}else setTimeout(fallback,60);}else render();}
 function click(sq){if(pending||game.isGameOver()||promotion.children.length)return;const p=game.get(sq);if(p?.color===game.turn()){selected=sq;render();return;}if(!selected)return;const moves=game.moves({square:selected,verbose:true}).filter(m=>m.to===sq);if(moves.length===1)play(moves[0]);else if(moves.length>1){for(const m of moves){const b=document.createElement("button");b.textContent=glyph[m.promotion];b.onclick=()=>play(m);promotion.append(b);}}}
 render();return ()=>{generation++;pending=false;worker?.terminate();};
}
