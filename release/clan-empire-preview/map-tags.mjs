// The plates with names under the lairs. Neighbours stand wall to wall, so their plates give way to each
// other: the own one stays, then the chosen, the clanmates, the strangers and last the places.
// Each: {id,x,y,w,h,rank}, x the middle and y the top. Returns how far each one moves up or down.
export function spread(list,gap=3){
 const done=[],moves=new Map(),hit=(p,y)=>done.find(q=>Math.abs(p.x-q.x)<(p.w+q.w)/2+gap&&y<q.y+q.h+gap&&q.y<y+p.h+gap);
 for(const p of [...list].sort((a,b)=>a.rank-b.rank||a.y-b.y||a.x-b.x||(a.id<b.id?-1:1))){
  let y=p.y;
  if(hit(p,y)){
   const beside=done.filter(q=>Math.abs(p.x-q.x)<(p.w+q.w)/2+gap),free=beside.flatMap(q=>[q.y+q.h+gap,q.y-p.h-gap]).sort((a,b)=>Math.abs(a-p.y)-Math.abs(b-p.y)||b-a);
   y=free.find(v=>!hit(p,v))??p.y;
  }
  done.push({x:p.x,y,w:p.w,h:p.h});moves.set(p.id,y-p.y);
 }
 return moves;
}
// A lair right below begins where the plate of the upper one hangs: that plate goes up to the foot of its
// own walls, so nobody's roof is covered by the name of another. homes: {id,x,w,top,tall}, tall the whole height.
export function clearOf(list,homes){
 for(const p of list){
  let y=p.y;
  for(const h of homes)if(h.id!==p.id&&h.top>p.y-p.h&&h.top+h.tall*.1<p.y+p.h&&Math.abs(h.x-p.x)<(h.w+p.w)/2)y=Math.min(y,h.top+h.tall*.1-p.h);
  p.y=Math.max(y,p.y-76);
 }
 return list;
}
