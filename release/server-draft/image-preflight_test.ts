import {inspectImage} from "./image-preflight.ts";
const png=Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg=="),c=>c.charCodeAt(0));
const webp=Uint8Array.from(atob("UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoCAAIAAUAmJaACdLoB+AADsAD+8ut//NgVzXPv9//S4P0uD9Lg/9KQAAA="),c=>c.charCodeAt(0));
for(const [mime,b] of [["image/png",png],["image/webp",webp]] as const)Deno.test("dispatch "+mime,()=>{const r=inspectImage(b,mime);if(r.mime!==mime||r.width!==2||r.height!==2)throw Error("wrong metadata");});
for(const mime of ["image/jpeg","image/webp","image/gif","application/octet-stream"])Deno.test("reject PNG as "+mime,()=>{let rejected=false;try{inspectImage(png,mime);}catch{rejected=true;}if(!rejected)throw Error("accepted wrong format");});
