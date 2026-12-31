// Pictures of the resources, drawn for the dark frames of the game: light from
// the upper left, a dark outline, no text. g is a two-colour gradient.
const line="#17110d",art={
 hide:{g:["#b98a58","#5b3a22"],d:[
  ["M24 5c3 2 6 2 9 1 1 4 3 6 8 7-1 4-3 6-6 8 0 4 1 8 5 12-3 2-6 3-9 2-1 3-3 6-7 8-4-2-6-5-7-8-3 1-6 0-9-2 4-4 5-8 5-12-3-2-5-4-6-8 5-1 7-3 8-7 3 1 6 1 9-1z","g",line,1.6],
  ["M24 11v26M19 15c1 6 1 12-1 18M29 15c-1 6-1 12 1 18","none","#3f2716",1.4],
  ["M16 13c1-1 2-2 2-4M12 17c2 0 4-1 5-2","none","#e2bd8a",1.4]]},
 bone:{g:["#f3e9d2","#a08c6c"],d:[
  ["M12 6c4-1 6 2 6 5l15 15c4-1 8 0 9 4 1 3-1 6-4 6 0 4-3 6-6 5-4-1-5-5-4-9L13 17c-4 1-7-1-8-4s1-5 4-5c0-1 1-2 3-2z","g",line,1.6],
  ["M16 13l16 16","none","#fffaf0",2],["M20 20l4 4M31 34c1 2 1 3 0 5","none","#85714f",1.4]]},
 fang:{g:["#fbf4e2","#a98f62"],d:[
  ["M13 7c6-2 14-2 20 1 2 12-2 24-15 34 3-9 2-14-1-19-3-5-4-10-4-16z","g",line,1.6],
  ["M12 7c6-4 16-4 22 1l-1 7c-6-3-14-3-20-1z","#6b3d33",line,1.6],
  ["M29 18c0 6-2 12-6 17","none","#7d6641",1.6],["M18 17c1 5 4 8 4 14","none","#fff",1.8]]},
 ore:{g:["#8d95a3","#3a3f4a"],d:[
  ["M5 34l4-13 8-9 12-4 10 9 4 14-6 9H12z","g",line,1.6],
  ["M9 21l10 4 10-17M19 25l-7 15M19 25l14 3 6-11M33 28l4 12","none","#22262e",1.4],
  ["M22 30l6 2-2 5-6-2zM12 26l3 1-2 4-2-1zM29 18l4-2 1 4-4 2z","#d98a4e","#6e3b1c",1],
  ["M17 13l-7 8M29 9l8 8","none","#cdd4df",1.4]]},
 essence:{g:["#d9b3ff","#5a1fb0"],d:[
  ["M24 3l9 15-9 27-9-27z","g","#1d0b36",1.6],["M15 18h18M24 3l-3 15 3 27 3-27z","none","#efdcff",1.2],
  ["M10 25l4 8-4 11-4-11zM38 25l4 8-4 11-4-11z","g","#1d0b36",1.4],["M20 13l-2 4","none","#fff",2]]},
 meat:{g:["#d4604a","#6f1f1d"],d:[
  ["M29 5c8 0 14 6 14 14 0 9-8 16-17 17-4 0-8-1-10-4-3-3-4-6-4-10C13 13 20 5 29 5z","g",line,1.6],
  ["M15 31l-5 5c-3-1-6 1-5 4 0 1 1 2 3 2 0 2 1 3 2 3 3 1 5-2 4-5l5-5","#efe3c8",line,1.6],
  ["M30 10c5 0 8 4 8 9M20 20c1-4 4-7 8-8","none","#f3a58c",2],
  ["M27 22c3-1 6 0 6 2s-4 5-7 4-2-5 1-6z","#f0d9b8","#8f3a2d",1.2]]},
 claw:{g:["#6d6a75","#17161b"],d:[
  ["M7 12c4-6 14-9 22-4 10 6 14 18 11 33-5-9-11-14-19-15-8-1-14-6-14-14z","g","#08070a",1.6],
  ["M7 12c4-6 12-8 18-6-1 6-4 11-10 15-5-2-8-5-8-9z","#7a5a3e",line,1.6],
  ["M27 12c6 4 10 11 11 19","none","#c9c6d3",1.8],["M11 12c2-2 5-3 8-3","none","#c39a6d",1.6]]},
 trophy:{g:["#f3d58a","#8a5a1c"],d:[
  ["M19 21C10 21 5 15 6 5c3 5 5 6 8 7 0-3 0-5-1-8 5 3 8 9 8 15zM29 21c9 0 14-6 13-16-3 5-5 6-8 7 0-3 0-5 1-8-5 3-8 9-8 15z","g",line,1.5],
  ["M16 21c5-3 11-3 16 0 1 7-1 10-3 13l-1 8c-3 3-5 3-8 0l-1-8c-2-3-4-6-3-13z","#e9dcc0",line,1.6],
  ["M18 26l4 2-1 4-3-1zM30 26l-4 2 1 4 3-1z","#2a1c14","none",0],["M24 34v5M21 41v-3M27 41v-3","none","#6d5638",1.4]]},
 shard:{g:["#c9d3e6","#4a5268"],d:[
  ["M20 4l7 13-5 15-9-9z","g",line,1.6],["M33 11l9 9-4 14-10-8z","g",line,1.6],["M9 27l9 7-3 10-10-5z","g",line,1.6],["M24 33l10 3 2 7-13 1z","g",line,1.6],
  ["M20 4l1 14-8 5M21 18l1 14M33 11l0 13-5 2M33 24l5 10M9 27l2 9-6 3M11 36l4 8M24 33l3 6-4 5M27 39l9 4","none","#eef3ff",1.2],
  ["M21 18l6-1M33 24l9-4","none","#b58cf2",1.4]]},
 wood:{g:["#a8703f","#4c2c17"],d:[
  ["M9 27l25-9 7 8-25 11z","g",line,1.6],["M8 13l25-7 6 8-24 9z","g",line,1.6],
  ["M9 27c4-1 8 3 8 7 0 3-3 5-6 4s-5-4-5-7c0-2 1-4 3-4zM8 13c4-1 8 2 8 6s-3 5-6 4-5-3-5-6 1-4 3-4z","#dcb27c",line,1.5],
  ["M10 31c2 0 3 2 3 3M9 17c2 0 3 1 3 2","none","#8a5a30",1.6],["M20 13l12-4M22 26l10-4","none","#d9a56b",1.4]]},
 food:{g:["#8a6a4a","#35241a"],d:[
  ["M15 14c-2-3 2-5 0-9M24 13c-2-3 2-5 0-9M33 14c-2-3 2-5 0-9","none","#b9b2c6",1.8],
  ["M6 21c0-3 8-5 18-5s18 2 18 5-8 6-18 6S6 24 6 21z","#c8783a",line,1.6],
  ["M6 21c0 12 7 20 18 20s18-8 18-20c0 3-8 6-18 6S6 24 6 21z","g",line,1.6],
  ["M16 20l5-1 1 3-5 1zM28 21l5-2 2 3-5 1z","#f0c48a","#7b3f1c",1],["M11 30c1 3 3 5 5 7","none","#c49a6c",1.8]]}
};
let serial=0;
export const RESOURCE_IDS=Object.freeze(Object.keys(art));
export function resourceArt(doc,id){
 const ns="http://www.w3.org/2000/svg",node=(tag,at,to)=>{const n=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(at))n.setAttribute(k,String(v));to?.append(n);return n;};
 const {g,d}=art[id],key="res-"+id+"-"+ ++serial,svg=node("svg",{viewBox:"0 0 48 48","aria-hidden":"true"});
 const fill=node("linearGradient",{id:key,x1:.15,y1:0,x2:.8,y2:1},svg);g.forEach((c,i)=>node("stop",{offset:i,"stop-color":c},fill));
 for(const [path,f,stroke,width] of d)node("path",{d:path,fill:f==="g"?`url(#${key})`:f,stroke,"stroke-width":width,"stroke-linejoin":"round","stroke-linecap":"round"},svg);
 return svg;
}
