// Builds a standalone estate QA page, never the full HQ. No deployment.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from "node:fs";
import {resolve,dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
if(!process.argv[2])throw Error("Provide a new output directory");
const out=resolve(process.argv[2]);
if(existsSync(out))throw Error("Output directory must not exist");
const live="ncbsueoengjrqeovushl",test="muuljcthjwwcmahyryry";
const host="https://"+test+".supabase.co";
const scripts=["multi-session","estate-catalog","profile-cosmetics","estate-view","estate-read-client","fang-review","fang-queue"];
const read=p=>readFileSync(join(root,p),"utf8");
const index=read("index.html");
const css=[...new Set([...index.matchAll(/<link\b[^>]*href="(css\/[^"?]+)(?:\?[^"]*)?"[^>]*>/gi)].map(m=>m[1]))];
const inline=[...index.matchAll(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).join("\n");
if(!css.includes("css/estates.css"))throw Error("Estate stylesheet missing");
const files=new Map();
function put(path,body){
 if(body.includes(live))throw Error("Production project reference: "+path);
 files.set(path,body);
}
for(const p of css)put(p,read(p));
put("css/inline.css",inline);
put("css/qa.css","body{padding:12px!important}#qa-banner{background:#462e0d;color:#fff4d5;padding:12px;border:2px solid #d4af37;margin-bottom:12px}#qa-controls{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}#qa-controls button{min-height:44px}#qa-status{overflow-wrap:anywhere}section.active{display:block}#qa-controls select{min-height:44px}");
for(const name of scripts){
 let body=read("js/"+name+".js").replaceAll(live,test)
 .replaceAll("lw.multi.session.v1","lw.qa.multi.session.v1")
 .replaceAll("lw:treasury:","lw:qa:treasury:")
 .replaceAll("lw:cosmetic:","lw:qa:cosmetic:")
 .replaceAll("lw:fang-review:","lw:qa:fang-review:");
 if(["multi-session","estate-read-client","fang-review","fang-queue"].includes(name)&&!body.includes(host))throw Error("Missing staging endpoint: "+name);
 put("js/"+name+".js",body);
}
put("js/qa.js",`document.addEventListener("DOMContentLoaded",()=>{
 const status=document.getElementById("qa-status");
 const tg=window.Telegram?.WebApp;
 tg?.ready?.();
 const refresh=async()=>{if(!tg?.initData){status.textContent="Telegram test identity required. No account data loaded.";return;}status.textContent="Loading test data…";status.textContent=await window.lwEstateRefresh()?"Test data loaded.":"Test session or data unavailable; retry in 5 seconds.";};
 document.getElementById("qa-refresh").addEventListener("click",refresh);
 document.getElementById("qa-lang").addEventListener("change",e=>document.documentElement.lang=e.target.value);
 for(const b of document.querySelectorAll("[data-qa-tab]"))b.addEventListener("click",()=>{for(const id of ["estates","profile","admin"]){const el=document.getElementById(id);el.classList.toggle("active",id===b.dataset.qaTab);el.hidden=id!==b.dataset.qaTab;}});
 void refresh();
});`);
const policy="default-src 'none'; script-src 'self' https://telegram.org; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src "+host+"; base-uri 'none'; form-action 'none'; object-src 'none'";
put("index.html",`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${policy}"><title>LONE WOLF — TEST ONLY</title>${css.map(p=>'<link rel="stylesheet" href="'+p+'">').join("")}<link rel="stylesheet" href="css/inline.css"><link rel="stylesheet" href="css/qa.css"><script src="https://telegram.org/js/telegram-web-app.js"></script></head><body><div id="qa-banner"><strong>LONE WOLF HQ — TEST ONLY</strong><p>Только тестовая база. Не рабочий штаб.</p><p id="qa-status" role="status">Ожидание…</p></div><div id="qa-controls"><button id="qa-refresh">Обновить</button><button data-qa-tab="estates">Владения</button><button data-qa-tab="profile">Профиль</button><button data-qa-tab="admin">Командование</button><select id="qa-lang" aria-label="Language"><option value="ru">RU</option><option value="uk">UA</option><option value="en">EN</option></select></div><section id="estates" class="active"><div id="lw-estates" data-read-enabled="true" data-upgrade-enabled="false" data-treasury-write-enabled="true"></div></section><section id="profile" hidden><div class="card"><div id="profile-name">TEST</div><div id="lw-profile-ornaments" hidden></div><p data-estate-fang-balance></p><p data-estate-contributed></p></div><div id="lw-profile-cosmetics" class="card" data-enabled="true" data-write-enabled="true" hidden></div></section><section id="admin" data-fang-review-enabled="true" hidden><div id="lw-fang-recovery" hidden></div><div id="lw-fang-queue" hidden></div></section>${scripts.map(n=>'<script src="js/'+n+'.js"></script>').join("")}<script src="js/qa.js"></script></body></html>`);
for(const [path,body] of files){const dest=join(out,path);mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,body,{flag:"wx"});}
console.log("Staging-only QA frontend: "+files.size+" files; no production endpoint; no deployment.");
