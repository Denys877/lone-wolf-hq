// LONE WOLF HQ chess: local engine adapter, not yet mounted in production UI.
export async function createChessGame(){
 const {Chess}=await import("https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm");
 const game=new Chess();
 const values={p:100,n:320,b:330,r:500,q:900,k:0};
 function evaluate(){if(game.isCheckmate())return -100000;if(game.isDraw())return 0;let v=0;for(const row of game.board())for(const p of row)if(p)v+=(p.color===game.turn()?1:-1)*values[p.type];return v;}
 function search(depth,a,b,deadline){if(performance.now()>deadline)throw Error("budget");if(depth===0||game.isGameOver())return evaluate();let best=-Infinity;for(const m of game.moves()){game.move(m);let v;try{v=-search(depth-1,-b,-a,deadline);}finally{game.undo();}best=Math.max(best,v);a=Math.max(a,v);if(a>=b)break;}return best;}
 function computer(level){const moves=game.moves();if(!moves.length)return null;level=Math.max(1,Math.min(5,Number(level)||1));let best=moves[Math.floor(Math.random()*moves.length)];if(level===1)return game.move(best);const deadline=performance.now()+[0,0,100,220,400,700][level];for(let depth=1;depth<=level;depth++){let score=-Infinity,candidate=best;try{for(const m of [best,...moves.filter(x=>x!==best)]){game.move(m);let v;try{v=-search(depth-1,-Infinity,-score,deadline);}finally{game.undo();}if(v>score){score=v;candidate=m;}}best=candidate;}catch(e){if(e.message!=="budget")throw e;break;}}return game.move(best);}
 return {game,computer};
}
export const initialElo=500;
export function eloChange(white,black,result){if(![0,.5,1].includes(result))throw Error("invalid result");return Math.round(32*(result-1/(1+10**((black-white)/400))));}
