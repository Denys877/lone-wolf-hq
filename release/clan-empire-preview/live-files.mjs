// For the checks only: the files the closed alpha really serves.
import {readFile} from "node:fs/promises";
export const root=new URL("./",import.meta.url);
export const read=name=>readFile(new URL(name,root),"utf8");
export async function liveModules(){
 const gate=await read("../../server/clan-empire/render-alpha.mjs");
 return gate.match(/modules=new Set\(`([^`]+)`/)[1].split(" ").filter(m=>!m.startsWith("demo-rules/"));
}
