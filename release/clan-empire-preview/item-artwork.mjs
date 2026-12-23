import {ITEM_CATALOG} from "./demo-rules/item-catalog.mjs";
const ids=new Set(ITEM_CATALOG.map(i=>i.id));
export function itemArtworkPath(id){if(!ids.has(id))throw Error("invalid_item_artwork");return "./assets/items/"+id.replace("_","/")+".webp";}
export function itemArtwork(doc,id,label){const frame=doc.createElement("div");frame.className="item-artwork";if(!ids.has(id))return frame;const img=doc.createElement("img");img.alt=label??"";img.loading="lazy";img.className="artwork-pending";img.addEventListener("load",()=>{img.className="";},{once:true});img.addEventListener("error",()=>{img.hidden=true;},{once:true});frame.append(img);img.src=itemArtworkPath(id);return frame;}
