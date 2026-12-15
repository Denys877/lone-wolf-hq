import {inspectPng} from "./png-preflight.ts";
const png=Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg=="),c=>c.charCodeAt(0));
Deno.test("real PNG dimensions",()=>{const r=inspectPng(png);if(r.width!==2||r.height!==2||r.frames!==1)throw Error("wrong metadata");});
const huge=png.slice();new DataView(huge.buffer).setUint32(16,16001);
const animated=png.slice();animated.set([97,99,84,76],37);
const trailing=new Uint8Array(png.length+1);trailing.set(png);
for(const [name,bytes] of [["truncated",png.slice(0,-1)],["oversized",huge],["animation marker",animated],["trailing bytes",trailing],["header only",png.slice(0,33)]] as const)Deno.test("PNG reject "+name,()=>{let rejected=false;try{inspectPng(bytes);}catch{rejected=true;}if(!rejected)throw Error("accepted invalid PNG");});
