// The visual battle. The server has already decided every turn; the stage only
// acts it out: figures, blows, numbers and bars. One stage lives per document
// and moves into every new card, so a redraw of the page never interrupts it.
import {createRigs,bend} from "./battle-rig.mjs";
import {foeOf,placeOf,moveOf,tr} from "./battle-cast.mjs";
import {play as sound,wake} from "./battle-sound.mjs";
import {fightLayers,fightWolf} from "./wolf-gear.mjs";
// The measures of the owner are given for a stage 1200 wide; here it is 400, a third.
// Ground 80 above the lower edge, player at a quarter of the width, enemy at three.
const W=400,H=300,GROUND=273,HERO=196,HX=100,FX=300,TAU=Math.PI*2;
const words={ru:{miss:"Мимо",block:"Блок",dodge:"Уклон",aimed:"Точно!",counter:"Контрудар!",aim:"Цель взята",trap:"Ловушка!",win:"Победа",loss:"Поражение",gone:"Бой окончен",skip:"Пропустить",lv:"ур."},
 uk:{miss:"Повз",block:"Блок",dodge:"Ухил",aimed:"Влучно!",counter:"Контрудар!",aim:"Ціль узято",trap:"Пастка!",win:"Перемога",loss:"Поразка",gone:"Бій завершено",skip:"Пропустити",lv:"рів."},
 en:{miss:"Miss",block:"Block",dodge:"Dodge",aimed:"Precise!",counter:"Counter!",aim:"Target locked",trap:"Trapped!",win:"Victory",loss:"Defeat",gone:"The fight is over",skip:"Skip",lv:"lv."},
 ar:{miss:"أخطأ",block:"صد",dodge:"تفادٍ",aimed:"دقيقة!",counter:"رد!",aim:"الهدف محدد",trap:"في الفخ!",win:"نصر",loss:"هزيمة",gone:"انتهى القتال",skip:"تخطي",lv:"المستوى",first:true},
 zh:{miss:"未命中",block:"格挡",dodge:"闪避",aimed:"精准！",counter:"反击！",aim:"锁定目标",trap:"中了陷阱！",win:"胜利",loss:"失败",gone:"战斗结束",skip:"跳过",lv:"级"},
 fr:{miss:"Raté",block:"Bloqué",dodge:"Esquive",aimed:"Précis !",counter:"Riposte !",aim:"Cible verrouillée",trap:"Pris au piège !",win:"Victoire",loss:"Défaite",gone:"Le combat est terminé",skip:"Passer",lv:"niv."}};
const steel={common:"#e8edf5",uncommon:"#8df0a0",rare:"#7cc0ff",epic:"#c890ff",legendary:"#ffd36a"};
// The pieces of a figure share one sheet; the cloak moves as a tail does. Joints as
// shares: the elbow of the sword arm, the paws (x, y, width); tall: drawn height;
// shield: its middle. A she-wolf without a shield is a painting of her own.
const figures={
 hero:{w:600,h:590,tall:196,head:[.69,.27,.17],neck:[.64,.36],legs:[[.3,.66],[.82,.66]],tail:[.13,.66,.25],elbow:[255.4/590,208.2/590],soles:[[.204,.972,.1],[.855,.926,.16]],shield:[510,278],cheer:.55},
 she:{w:600,h:680,tall:226,head:[.69,.37,.15],neck:[.65,.455],legs:[[.3,.703],[.82,.703]],tail:[.11,.71,.22],elbow:[264.5/680,306/680],soles:[[.148,.974,.1],[.905,.958,.14]],shield:[510,278],cheer:.2}
};
// The light of the place that falls on whoever fights there: colour and strength.
const LIGHT={blood:["255,58,34",.3],throne:["255,96,44",.18],cave:["255,170,92",.09],burnt:["255,120,60",.16],hut:["255,170,92",.13],snow:["176,205,255",.13],cliff:["176,205,255",.12]};
const HIT={strike:.52,power:.56};
export function createStage(doc){
 const win=doc.defaultView,canvas=doc.createElement("canvas"),ctx=canvas.getContext?.("2d");
 if(!ctx||!win?.requestAnimationFrame)return null;
 const node=doc.createElement("div"),el=(tag,cls,to)=>{const n=doc.createElement(tag);n.className=cls;to.append(n);return n;};
 node.className="battle-stage";canvas.className="battle-canvas";canvas.setAttribute("aria-hidden","true");node.append(canvas);
 const side=cls=>{const box=el("div","battle-side "+cls,node),name=el("b","battle-name",box),bar=el("progress",cls==="battle-you"?"wild-you":"wild-beast",box),hp=el("small","",box),tags=el("p","battle-tags",box);return {box,name,bar,hp,tags,value:0,shown:0,max:1};};
 const you=side("battle-you"),foe=side("battle-foe"),caption=el("small","battle-caption",node),banner=el("strong","battle-banner",node),skip=el("button","battle-skip",node);
 skip.type="button";skip.hidden=true;banner.hidden=true;
 const calm=()=>!!win.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
 const rigs=createRigs(doc);
 let scene=null,hero=null,heroKey="",enemy=null,enemyId="",back=null,backSrc="",waits=[],t=words.ru;
 let acts=[],cues=[],clock=0,end=0,playing=false,over=null,bits=[],marks=[],shake=0,flash={you:0,foe:0},onPlay=()=>{},frame=0,last=0,held=0,turnId=0;
 // ---- pictures
 // The network of a phone may blink: a picture is asked for three times.
 function picture(src,left=3){const img=new win.Image();img.decoding="async";return new Promise(done=>{img.onload=()=>done(img);img.onerror=()=>--left?win.setTimeout(()=>picture(src,left).then(done),500):done(null);img.src=src;});}
 // A phone short of memory may empty a hidden canvas. Each has a corner nobody sees;
 // when it is gone, the figure is put together anew.
 const seal=c=>{const g=c.getContext("2d");g.globalCompositeOperation="source-over";g.fillStyle="rgba(0,0,0,.02)";g.fillRect(0,0,2,2);return c;};
 const whole=c=>!c||c.getContext("2d").getImageData(0,0,1,1).data[3]>0;
 function mend(){if(hero&&![hero.arm,hero.shield,hero.figure.source].every(whole))hero.build();if(enemy?.figure&&!whole(enemy.figure.source))enemy.build();}
 // The side turned to the middle of the place catches its light; the middle of the
 // figure keeps its own colours.
 const lightOf=()=>LIGHT[/([a-z_]+)\.webp$/.exec(backSrc)?.[1]];
 function lit(img,w,h,from){
  const c=doc.createElement("canvas"),g=c.getContext("2d"),light=lightOf();c.width=w;c.height=h;g.drawImage(img,0,0,w,h);
  if(light){const [rgb,a]=light,x=from>0?w:0,q=g.createLinearGradient(x,h*.55,w-x,h*.35);q.addColorStop(0,"rgba("+rgb+","+a+")");q.addColorStop(.38,"rgba("+rgb+","+a*.35+")");q.addColorStop(.72,"rgba("+rgb+",0)");g.globalCompositeOperation="source-atop";g.fillStyle=q;g.fillRect(0,0,w,h);}
  return seal(c);
 }
 // The shadow has the shape of the one who throws it. Made small and drawn large
 // it is soft without a filter, which older phones do not know.
 function shade(...parts){
  const w=parts[0].width,h=parts[0].height,c=doc.createElement("canvas"),g=c.getContext("2d"),k=30/h;c.width=Math.round(w*k)+8;c.height=38;
  g.imageSmoothingQuality="high";for(const part of parts)if(part)g.drawImage(part,4,4,w*k,h*k);
  g.globalCompositeOperation="source-in";g.fillStyle="#020308";g.fillRect(0,0,c.width,c.height);
  return {c,k,w,h};
 }
 function dress({items,form}){
  const layers=fightLayers(form,items),key=layers.map(l=>l.name).join()+(lightOf()??"");
  if(key===heroKey)return;
  heroKey=key;
  waits.push(Promise.all(layers.map(l=>picture(fightWolf(l.name)))).then(all=>{
   if(key!==heroKey)return;
   if(all.includes(null))heroKey="";
   const build=()=>{
   const rig=layers[0].name.startsWith("she_")?figures.she:figures.hero,{w,h}=rig,sheet=()=>{const c=doc.createElement("canvas");c.width=w;c.height=h;return [c,c.getContext("2d")];};
   // The forearm with the weapon is a separate piece, so that it can swing.
   const [body,b]=sheet(),[arm,a]=sheet(),[shield,g]=sheet(),on={weapon:a,gloves:a,shield:g};
   all.forEach((img,i)=>{const {slot}=layers[i],to=on[slot]??b;if(!img)return;if(slot==="cut")to.globalCompositeOperation="destination-out";to.drawImage(img,0,0,w,h);to.globalCompositeOperation="source-over";});
   for(const [c,to] of [[body,b],[arm,a],[shield,g]]){const q=lit(c,w,h,1);to.clearRect(0,0,w,h);to.drawImage(q,0,0);q.width=0;}
   rigs.drop(hero?.figure);
   const rarity=layers.find(l=>l.slot==="weapon")?.name.split("_").at(-1);
   hero={build,rig,figure:rigs.create(body,rig),shade:shade(body,arm,shield),arm,shield,guarded:layers.some(l=>l.name.startsWith("shield_")),steel:steel[rarity]??null};
   };build();
  }));
 }
 function meet(id){
  const key=id+(lightOf()??"");
  if(key===enemyId)return;
  enemyId=key;const cast=foeOf(id);
  waits.push(picture(cast.src).then(img=>{if(key!==enemyId)return;if(!img)enemyId="";const build=()=>{rigs.drop(enemy?.figure);const seen=img&&lit(img,cast.rig.w,cast.rig.h,-1);enemy={build,cast,shade:seen&&shade(seen),figure:seen&&rigs.create(seen,cast.rig),half:cast.size*cast.rig.w/cast.rig.h/2};};build();}));
 }
 function travel(src){if(src===backSrc)return;backSrc=src;waits.push(picture(src).then(img=>{if(src===backSrc)back=img;}));}
 // ---- timeline
 const act=(who,at,time,pose)=>{acts.push({who,at,time,pose});end=Math.max(end,at+time);};
 const cue=(at,run)=>{cues.push({at,run});end=Math.max(end,at);};
 const middle=who=>who==="you"?[HX,GROUND-HERO*.55]:[FX,GROUND-(enemy?.cast.size??140)*.52];
 function say(who,text,kind){const [x,y]=middle(who);marks.push({kind:"text",text,cls:kind,x:x+(Math.random()-.5)*18,y:y-(who==="you"?30:34),age:0,life:kind==="big"?1100:900});}
 function burst(who,n,colour,{speed=1,up=0,size=2.4,life=520,spread=18}={}){
  const [x,y]=middle(who);
  for(let i=0;i<n;i++){const a=Math.random()*TAU,v=(.03+Math.random()*.13)*speed;bits.push({x:x+(Math.random()-.5)*spread,y:y+(Math.random()-.5)*spread,vx:Math.cos(a)*v,vy:Math.sin(a)*v-up,g:.00028,colour,size:size*(.5+Math.random()),age:0,life:life*(.6+Math.random()*.7)});}
 }
 function dust(x,n=9){for(let i=0;i<n;i++)bits.push({x:x+(Math.random()-.5)*46,y:GROUND-2,vx:(Math.random()-.5)*.08,vy:-.015-Math.random()*.03,g:0,colour:"#b8a98c",size:6+Math.random()*7,soft:1,age:0,life:560+Math.random()*320});}
 function wound(who,amount,left,heavy){
  const s=who==="you"?you:foe;s.value=left;
  if(amount>0){say(who,"−"+amount,heavy?"big":who==="you"?"hurt":"hit");flash[who]=1;burst(who,heavy?26:14,who==="you"?"#ff5a4a":"#ffd9a0",{speed:heavy?1.7:1.1});burst(who,heavy?10:5,"#a8121c",{size:3});if(heavy)shake=Math.max(shake,9);else shake=Math.max(shake,3.5);}
 }
 // The player walks up, swings and returns. land: what happens at the blow.
 function swing(at,{power=false,leap=false,fade=false,quick=false},land){
  const time=power||leap?980:quick?620:760,hit=power||leap?HIT.power:HIT.strike,way=Math.max(30,FX-HX-(enemy?.half??70)*.72-60);
  act("you",at,time,k=>{const near=tr(k,.02,hit-.16,hit+.14,1),wind=tr(k,.06,hit-.18,hit-.05,hit+.02);
   return {x:way*near,y:-(leap?86:power?20:5)*tr(k,hit-.34,hit-.16,hit-.12,hit),arm:k<hit-.09?-.55*tr(k,.05,hit-.2,2,3):k<hit+.05?-.55+1.55*tr(k,hit-.09,hit+.03,2,3):1-tr(k,hit+.14,.94,2,3),lean:-.12*wind+(power?.22:.15)*tr(k,hit-.08,hit,hit+.1,hit+.3),head:.06*tr(k,hit-.1,hit,hit+.1,1),stride:near<.98&&near>.02?1:0,alpha:fade?1-.85*tr(k,.1,.25,hit-.12,hit-.02):1};});
  cue(at+time*(hit-.1),()=>sound("swing"));
  if(leap||power)cue(at+time*hit,()=>dust(HX+way,leap?16:8));
  cue(at+time*hit,()=>{const [x,y]=middle("foe");marks.push({kind:"slash",x:x-(enemy?.half??60)*.3,y,age:0,life:power?340:260,colour:hero?.steel??"#ffe9c9",claws:!hero?.steel,big:power||leap});land();});
  return {hit:at+time*hit,done:at+time};
 }
 const flinch=(who,at,far=1)=>act(who,at,320,k=>({x:(who==="you"?-12:12)*far*tr(k,0,.2,.4,1),lean:(who==="you"?-.13:.13)*far*tr(k,0,.18,.4,1),head:(who==="you"?-.12:.16)*tr(k,0,.2,.4,1)}));
 // The enemy's turn. how: hit, block, dodge, miss or idle.
 function strikeBack(at,intent,how,received,left,after){
  const cast=enemy?.cast??foeOf(enemyId),m=moveOf(cast,intent,received),way=Math.max(20,FX-HX-(enemy?.half??70)-34);
  act("foe",at,m.time,k=>m.pose(k,way));
  if(m.sound&&m.sound!=="none"&&m.sound!=="bite")cue(at+m.time*(m.rings??.1),()=>sound(m.sound));
  if(m.rings)cue(at+m.time*m.rings,()=>{for(let i=0;i<3;i++)marks.push({kind:"ring",x:FX-(enemy?.half??50)*.6,y:middle("foe")[1]-30,age:-i*130,life:620,colour:cast.glow??"#e6dcc6"});});
  if(m.light)cue(at+m.time*.3,()=>{sound("heal");burst("foe",26,m.light,{up:.05,life:900,spread:70});});
  if(m.smoke)cue(at+m.time*.12,()=>{for(let i=0;i<12;i++)bits.push({x:FX+(Math.random()-.5)*80,y:GROUND-Math.random()*90,vx:(Math.random()-.5)*.05,vy:-.02,g:0,colour:cast.glow??"#6f7a95",size:9+Math.random()*9,soft:1,age:0,life:760});});
  if(m.dust)cue(at+m.time*.3,()=>dust(FX));
  if(m.stars)cue(at,()=>marks.push({kind:"stars",x:FX-(enemy?.half??50)*.5,y:GROUND-cast.size-4,age:0,life:m.time}));
  if(m.trap)cue(at,()=>marks.push({kind:"jaws",x:FX,y:GROUND,age:0,life:m.time}));
  for(const s of m.shots??[])cue(at+m.time*s,()=>{sound("arrow");marks.push({kind:"arrow",x:FX-26,y:GROUND-cast.size*.62,to:HX+12,ty:middle("you")[1]-10,age:0,life:m.time*.14});});
  if(m.roots)cue(at+m.time*m.roots,()=>marks.push({kind:"roots",x:HX+10,y:GROUND,age:0,life:760,colour:cast.glow}));
  if(m.ghosts)for(let i=0;i<3;i++)act("ghost"+i,at+m.time*(m.ghosts+i*.12),m.time*.34,k=>({k}));
  if(m.quake)cue(at+m.time*(m.hits[0]??.4),()=>{shake=Math.max(shake,m.hits.length?9:5);dust(m.wave?FX-60:HX+40,14);});
  if(m.wave)cue(at+m.time*m.hits[0],()=>marks.push({kind:"wave",x:FX-60,to:HX-30,age:0,life:300,colour:m.wave}));
  const hits=m.hits.length?m.hits:received?[.5]:[],first=at+m.time*(hits[0]??.5),lastHit=at+m.time*(hits.at(-1)??.5);
  if(how==="block")act("you",first-240,lastHit-first+520,k=>{const q=tr(k,0,.3,.72,1);return {arm:(hero?.guarded?-.12:.4)*q,guard:q,lean:.08*q,crouch:.035*q,x:-7*tr(k,.42,.55,.7,1)};});
  if(how==="dodge")act("you",first-230,lastHit-first+640,k=>({x:-44*tr(k,.04,.34,.62,1),y:-26*Math.sin(Math.min(1,k/.4)*Math.PI),lean:-.2*tr(k,.04,.3,.5,1),arm:-.25*tr(k,.04,.3,.6,1)}));
  let rest=received;
  hits.forEach((h,i)=>cue(at+m.time*h,()=>{
   const part=i===hits.length-1?rest:Math.floor(received/hits.length);rest-=part;
   if(how==="block"){sound("block");burst("you",16,"#ffe2a0",{speed:1.3});marks.push({kind:"guard",x:HX+34,y:middle("you")[1],age:0,life:320});if(i===0)say("you",t.block,"word");}
   if(how==="dodge"&&i===0){sound("dodge");say("you",t.dodge,"word");}
   if(how==="miss"&&i===0){sound("dodge");say("you",t.miss,"word");}
   if(m.mark&&how!=="dodge"&&how!=="miss")marks.push({kind:"slash",x:HX+8,y:middle("you")[1],age:0,life:260,colour:cast.glow??"#ffd0c0",claws:m.mark==="claws",flip:1,big:m.mark==="axe"});
   if(part>0){sound(m.heavy?"heavy":m.sound==="bite"?"bite":"hit");wound("you",part,left+rest,!!m.heavy);if(how!=="block")act("you",clock,320,k=>({x:-13*tr(k,0,.2,.4,1),lean:-.14*tr(k,0,.18,.4,1),head:-.1*tr(k,0,.2,.4,1)}));}
  }));
  if(after)cue(lastHit+20,after);
  return at+m.time;
 }
 function round(s,before){
  const l=s.last,notes=l.notes??[],foeBefore=before.foe.hp??s.foe.hp+l.dealt,fresh=notes.includes("second_wave"),mended=fresh?0:Math.max(0,s.foe.hp-(foeBefore-l.dealt)),dead=s.foe.hp<=0;
  let T=clock+60;
  if(before.foe.hp==null)foe.value=foe.shown=foeBefore;
  const has=n=>notes.includes(n),heavy=l.move==="power"||l.move==="ridge"||has("aimed")||has("counter");
  const land=(extra)=>()=>{
   if(l.dealt>0){sound(heavy?"heavy":"hit");wound("foe",l.dealt,Math.max(0,foeBefore-l.dealt),heavy);act("foe",clock,360,k=>({x:14*tr(k,0,.2,.4,1),lean:(heavy?.17:.1)*tr(k,0,.18,.4,1),head:.16*tr(k,0,.2,.4,1)}));if(extra)say("foe",extra,"gold");}
   else{sound("dodge");say("foe",t.miss,"word");act("foe",clock,380,k=>({x:30*tr(k,0,.25,.5,1),y:-14*Math.sin(Math.min(1,k/.5)*Math.PI)}));}
  };
  const answer=(at,how,after)=>{if(dead&&!l.received)return at;return strikeBack(at,l.intent,how,l.received,s.hero.hp,after);};
  const plain=l.received>0?"hit":"miss";
  if(["escape","retreat"].includes(l.move)){T=l.received?answer(T,plain):T;act("you",T,700,k=>({x:-190*k*k,flip:true,stride:1}));T+=700;}
  else if(l.move==="guard"){
   const counter=l.dealt>0?()=>{}:null,done=answer(T,"block",counter);
   T=done;if(l.dealt>0){const at=done-260;T=swing(at,{quick:true},land(has("counter")||l.intent==="rush"?t.counter:"")).done;}
  }
  else if(l.move==="dodge")T=answer(T,l.received>0?"hit":"dodge");
  else if(l.move==="aim"){
   act("you",T,560,k=>({arm:.42*tr(k,.05,.4,.7,1),lean:.05*tr(k,.1,.4,.7,1)}));cue(T+160,()=>{sound("aim");say("foe",t.aim,"gold");marks.push({kind:"aim",x:FX-(enemy?.half??50)*.3,y:middle("foe")[1],age:0,life:900});});
   T=answer(T+430,plain);
  }
  else if(l.move==="trap"||l.move==="snare"){
   const caught=has("snared")||l.move==="snare";
   act("you",T,520,k=>({crouch:.07*tr(k,0,.3,.6,1),arm:.5*tr(k,0,.3,.5,1),lean:.1*tr(k,0,.3,.6,1)}));
   cue(T+320,()=>{sound("trap");marks.push({kind:"jaws",x:FX,y:GROUND,age:0,life:1100});if(caught)say("foe",t.trap,"gold");});
   if(caught)act("foe",T+330,700,k=>({x:4*Math.sin(k*50)*(1-k),lean:.05*Math.sin(k*30)*(1-k),head:-.16*tr(k,0,.2,.6,1)}));
   T+=430;
   if(l.dealt>0)T=swing(T,{quick:true},land("")).done;
   else if(caught)T+=420;
   if(!caught||l.received>0)T=answer(T,plain);
  }
  else if(l.move==="cache"&&!l.dealt){cue(T+200,()=>{say("you","…","word");for(let i=0;i<6;i++)bits.push({x:HX+30,y:GROUND-70,vx:.02,vy:-.03,g:0,colour:"#8d8d95",size:8,soft:1,age:0,life:600});});T=answer(T+360,plain);}
  else{
   if(l.move==="cache")cue(T+120,()=>{flash.all=1;for(let i=0;i<18;i++)bits.push({x:FX+(Math.random()-.5)*110,y:GROUND-Math.random()*110,vx:(Math.random()-.5)*.06,vy:-.02,g:0,colour:"#d9dde6",size:14+Math.random()*10,soft:1,age:0,life:900});});
   const s1=swing(T,{power:l.move==="power",leap:l.move==="ridge",fade:l.move==="fog"},land(has("aimed")?t.aimed:""));
   T=s1.done-170;
   if(!["cache"].includes(l.move))T=answer(T,plain);else T=s1.done;
  }
  if(mended>0)cue(T-120,()=>{sound("heal");foe.value=s.foe.hp;say("foe","+"+mended,"heal");burst("foe",18,"#9dffa8",{up:.05,life:800,spread:60});});
  if(fresh)act("foe",T,620,k=>({x:170*(1-k)*(1-k),run:1,alpha:Math.min(1,k*2)}));
  cue(T,()=>{settle(s);});
  return T;
 }
 function settle(s){you.value=s.hero.hp;foe.value=s.foe.hp??s.foe.max??1;}
 function finish(s,T){
  cue(T+40,()=>{over={kind:s.end,at:clock};banner.textContent=t[s.end]??t.gone;banner.dataset.end=s.end;banner.hidden=false;if(s.end==="win"){sound("win");burst("you",40,"#ffd36a",{up:.09,life:1300,spread:70});}else if(s.end==="loss")sound("loss");});
  cue(T+1050,()=>{});
 }
 function paint(s,before){
  for(const [side,p] of [[you,s.hero],[foe,s.foe]]){
   side.name.className=side===foe&&foeOf(p.id).boss?"battle-name title-face":"battle-name";side.name.textContent=p.name+(p.level?" · "+(t.first?t.lv+" "+p.level:p.level+" "+t.lv):"");side.max=Math.max(1,p.max??Math.max(p.least??1,same(before,s)?side.max:1));side.bar.max=side.max;
   side.bar.setAttribute("aria-label",p.name);side.tags.replaceChildren(...(p.effects??[]).map(x=>{const n=doc.createElement("span");n.textContent=x;return n;}));
  }
  caption.textContent=s.caption??"";node.dataset.end=s.end??"";node.classList.toggle("battle-rage",!!s.foe.enraged);
 }
 function stop(){playing=false;skip.hidden=true;acts=[];cues=[];if(scene)settle(scene);onPlay(false);}
 function jump(){
  if(!playing)return;
  const left=cues.sort((a,b)=>a.at-b.at);cues=[];bits=[];marks=[];
  if(left.length&&scene.end)over={kind:scene.end,at:clock-2000},banner.textContent=t[scene.end]??t.gone,banner.dataset.end=scene.end,banner.hidden=false;
  you.shown=scene.hero.hp;foe.shown=scene.foe.hp??foe.max;stop();
 }
 doc.addEventListener("click",()=>{if(node.isConnected)wake();},true);
 skip.onclick=jump;canvas.onclick=jump;
 // ---- drawing
 const flat={x:0,y:0,rot:0,lean:0,head:0,headX:0,crouch:0,alpha:1,size:1,arm:0,flip:false,run:0,stride:0,guard:0};
 function pose(who){
  const p={...flat};
  for(const a of acts){
   if(a.who!==who||clock<a.at||clock>a.at+a.time)continue;
   const q=a.pose((clock-a.at)/a.time);
   for(const k in q)if(k==="alpha"||k==="size")p[k]*=q[k];else if(k==="flip")p[k]=p[k]||q[k];else if(k==="run"||k==="stride")p[k]=Math.max(p[k],q[k]);else p[k]+=q[k];
  }
  return p;
 }
 // A figure touches the ground with its paws: a dark spot under every one of them
 // and the soft shadow of its own shape, thrown forward and to the right, away from
 // the light of the place. In a jump the spots fade and the shadow shrinks.
 function spot(x,y,w,h,a){ctx.save();ctx.globalAlpha=Math.max(0,a);ctx.translate(x,y);ctx.scale(1,h/w);const g=ctx.createRadialGradient(0,0,0,0,0,w);g.addColorStop(0,"#020308");g.addColorStop(.45,"#020308e0");g.addColorStop(1,"transparent");ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,w,0,TAU);ctx.fill();ctx.restore();}
 function stand(x,lift,size,ratio,feet,a,own,{turned=false,moving=false,lying=0}={}){
  const low=Math.max(...feet.map(q=>q[1])),near=Math.max(0,1-lift/26),far=Math.max(.35,1-lift/260),d=turned?-1:1;
  if(own){
   const u=size/own.h/own.k*far,flat=.15*(1-lying);
   ctx.save();ctx.globalAlpha=Math.max(0,.5*a*far);ctx.imageSmoothingQuality="high";ctx.translate(x,GROUND-size*.012);
   ctx.transform(1,0,-.34,-flat,0,0);ctx.scale(d*u,u);ctx.drawImage(own.c,-own.c.width/2,-4-low*own.h*own.k);ctx.restore();
  }
  if(near>0)for(const [fx,fy,fw] of feet)spot(x+d*(fx-.5)*ratio*size+1,GROUND-(low-fy)*size-.3,fw*ratio*size*.66,Math.max(2.1,size*.017),.62*a*near*(moving?.5:1));
 }
 function halo(x,y,r,colour,a){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,colour);g.addColorStop(1,"transparent");ctx.save();ctx.globalAlpha=a;ctx.globalCompositeOperation="lighter";ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();}
 function drawHero(now,px){
  if(!hero)return;
  const p=pose("you"),breath=Math.sin(now/620),lost=over?.kind==="loss"?Math.min(1,(clock-over.at)/520):0,won=over?.kind==="win"?Math.min(1,(clock-over.at)/420):0;
  if(over?.kind==="gone"&&scene.last&&["escape","retreat"].includes(scene.last.move))return;
  if(held&&!playing){p.lean+=.05*held;p.crouch+=.02*held;p.arm-=.15*held;}
  const {rig}=hero,tall=rig.tall;
  if(won){p.arm-=rig.cheer*won;p.head-=.08*won;p.lean-=.05*won;}
  if(lost){p.crouch+=.2*lost;p.lean+=.34*lost;p.head+=.3*lost;p.x-=10*lost;p.arm+=1.2*lost;}
  const x=HX+p.x,y=GROUND+p.y,level=scene.hero.level??1,glow=level>=81?"#ffd98a":level>=51?"#c08bff":level>=21?"#7fb4ff":null;
  stand(x,-p.y,tall,rig.w/rig.h,rig.soles,p.alpha,hero.shade,{turned:p.flip,moving:!!p.stride});
  if(glow)halo(x,GROUND-60,level>=51?120:96,glow,(.08+.03*breath)*p.alpha);
  const bent={legs:p.stride?[Math.sin(clock/62)*.2,-Math.sin(clock/62)*.2]:[0,0],tail:.1*Math.sin(now/900)+p.x*.0012,head:p.head+.018*Math.sin(now/1100),lean:p.lean,crouch:p.crouch,breath:.007*(breath+1)*(lost?0:1)};
  const f=flash.you>0?[.95,.18,.12,flash.you*.34]:lost?[.02,.02,.05,.4*lost]:null;
  ctx.save();ctx.translate(x,y+tall*(1-rig.soles[0][1]));if(p.flip)ctx.scale(-1,1);
  rigs.draw(ctx,hero.figure,bent,tall,px,{alpha:p.alpha,flash:f});
  if(hero.shield){
   const [sx,sy]=rigs.living?bend(rig,bent,rig.shield[0]/rig.h,rig.shield[1]/rig.h):rig.shield.map(v=>v/rig.h),u=tall/rig.h;
   ctx.save();ctx.globalAlpha=p.alpha;ctx.translate((sx-rig.w/rig.h/2)*tall+7*p.guard,(sy-1)*tall-3*p.guard-.5*breath);ctx.rotate(p.lean-.05*p.guard+.008*breath);ctx.scale(u,u);
   ctx.drawImage(hero.shield,-rig.shield[0],-rig.shield[1],rig.w,rig.h);ctx.restore();
  }
  // The arm hangs on the elbow, wherever the bending has taken it.
  const [ex,ey]=rigs.living?bend(rig,bent,...rig.elbow):rig.elbow,ratio=rig.w/rig.h;
  ctx.globalAlpha=p.alpha;ctx.translate((ex-ratio/2)*tall,(ey-1)*tall);ctx.rotate(p.arm+p.lean+.012*breath);
  ctx.drawImage(hero.arm,-rig.elbow[0]*tall,-rig.elbow[1]*tall,tall*ratio,tall);
  ctx.restore();
 }
 function drawFoe(now,px,ghost=null){
  if(!enemy?.figure)return;
  const {cast,half}=enemy,m=cast.mood,p=ghost??pose("foe"),pace=now/560*m.pace,dead=!ghost&&over?.kind==="win"?Math.min(1,(clock-over.at)/620):0,left=!ghost&&over?.kind==="gone"&&scene.foe.hp>0&&!["escape","retreat"].includes(scene.last?.move)?Math.min(1,(clock-over.at)/600):0;
  const upright=cast.rig.legs.length<3&&!cast.rooted,x=FX+p.x+left*160-(upright?cast.size*.6*dead:0),feet=cast.rig.feet,sole=cast.size*(1-Math.max(...feet.map(q=>q[1]))),y=GROUND+p.y,turned=!!(left||p.flip&&!cast.faces);
  if(cast.glow&&!dead)halo(x,GROUND-cast.size*.5,cast.size*(.72+(scene.foe.enraged?.12:0)),scene.foe.enraged?"#ff3a1e":cast.glow,(.09+.03*Math.sin(now/(scene.foe.enraged?210:640)))*p.alpha);
  const gait=clock/(p.run>1?44:62),run=p.run&&Math.abs(p.x)>4?(upright?.3:.5):0,n=cast.rig.legs.length;
  stand(x,-p.y,cast.size*p.size,cast.rig.w/cast.rig.h,feet,p.alpha*(1-dead*.4)*(1-left),enemy.shade,{turned,moving:!!run,lying:dead*.5});
  const bent={legs:cast.rig.legs.map((_,i)=>run*Math.sin(gait+(n>2?[0,.7,Math.PI,Math.PI+.7][i]:i*Math.PI))+(p.spread??0)*(i<n/2?.9:-.9)),tail:m.tail*(.32*Math.sin(pace*1.3)+(run?.5:0)),head:p.head+m.head*Math.sin(pace*.7)*(1-dead)-.4*dead,headX:p.headX,lean:p.lean+(m.sway?.018*Math.sin(pace*.5):0),crouch:p.crouch+(upright?.1:.3)*dead,breath:.011*(1+Math.sin(pace*1.6))*(1-dead)};
  const f=!ghost&&flash.foe>0?[1,.93,.8,flash.foe*.45]:dead?[.02,.02,.05,(cast.rooted?.68:.42)*dead]:ghost?(ghost.dark?[.04,.05,.1,.45]:[.55,.8,1,.55]):null;
  ctx.save();ctx.translate(x,y);
  // Reared up it stands on the hind paws, bowed on the front ones: none sinks into the ground.
  const pivot=p.rot<0&&!dead?(feet[0][0]-.5)*half*2:half*.45;ctx.translate(pivot,0);ctx.rotate(p.rot+(upright?1.35*dead*dead:0));ctx.translate(-pivot,0);
  ctx.scale((turned?-1:1)*p.size,p.size);ctx.translate(0,sole);
  rigs.draw(ctx,enemy.figure,bent,cast.size,px,{alpha:p.alpha*(1-dead*(upright?.12:.2))*(1-left),flash:f});
  ctx.restore();
 }
 function drawMarks(dt){
  marks=marks.filter(m=>(m.age+=dt)<m.life);
  for(const m of marks){
   if(m.age<0)continue;
   const k=m.age/m.life,fade=1-k;ctx.save();
   if(m.kind==="text"){
    const big=m.cls==="big",size=big?34:m.cls==="word"||m.cls==="gold"?18:26,pop=k<.14?.6+k/.14*.6:1.2-Math.min(.2,(k-.14)*1.6);
    ctx.globalAlpha=Math.min(1,fade*2.4);ctx.translate(Math.min(W-34,Math.max(34,m.x)),Math.max(m.cls==="gold"||m.cls==="word"?78:104,m.y-(m.cls==="gold"||m.cls==="word"?26:0)-34*(1-(1-k)*(1-k))));ctx.scale(pop,pop);
    ctx.font="700 "+size+"px Forum,Georgia,serif";ctx.textAlign="center";ctx.lineJoin="round";ctx.lineWidth=5;ctx.strokeStyle="#0a0708";ctx.strokeText(m.text,0,0);
    ctx.fillStyle={hit:"#fff1cf",hurt:"#ff6a58",big:"#ffb52e",heal:"#8dff9b",word:"#d7dbe8",gold:"#ffd36a"}[m.cls]??"#fff";ctx.fillText(m.text,0,0);
   }else if(m.kind==="slash"){
    ctx.globalCompositeOperation="lighter";ctx.translate(m.x,m.y);if(m.flip)ctx.scale(-1,1);ctx.lineCap="round";ctx.shadowColor=m.colour;ctx.shadowBlur=10;
    const r=m.big?62:44,s=Math.min(1,k*2.2);
    if(m.claws)for(let i=-1;i<2;i++){ctx.globalAlpha=fade;ctx.strokeStyle=m.colour;ctx.lineWidth=5*fade+1;ctx.beginPath();ctx.moveTo(-20+i*14,-28);ctx.quadraticCurveTo(4+i*14,-6,-20+i*14+38*s,-28+62*s);ctx.stroke();}
    else for(const [w,a] of [[m.big?20:13,.35],[m.big?7:5,1]]){ctx.globalAlpha=fade*a;ctx.strokeStyle=m.colour;ctx.lineWidth=w*fade+1;ctx.beginPath();ctx.arc(-r*.55,0,r,-1.35,-1.35+2.5*s);ctx.stroke();}
   }else if(m.kind==="ring"){ctx.globalAlpha=fade*.7;ctx.strokeStyle=m.colour;ctx.lineWidth=3*fade+.5;ctx.beginPath();ctx.arc(m.x,m.y,10+90*k,0,TAU);ctx.stroke();}
   else if(m.kind==="guard"){ctx.globalCompositeOperation="lighter";ctx.globalAlpha=fade;ctx.strokeStyle="#ffe2a0";ctx.lineWidth=6*fade+1;ctx.beginPath();ctx.arc(m.x-34,m.y,52+8*k,-1,1);ctx.stroke();}
   else if(m.kind==="aim"){const r=38-14*Math.min(1,k*3);ctx.globalAlpha=Math.min(1,fade*2);ctx.strokeStyle="#ffd36a";ctx.lineWidth=2.5;ctx.translate(m.x,m.y);ctx.rotate(k*1.2);ctx.beginPath();ctx.arc(0,0,r,0,TAU);for(let i=0;i<4;i++){const a=i*TAU/4;ctx.moveTo(Math.cos(a)*(r-8),Math.sin(a)*(r-8));ctx.lineTo(Math.cos(a)*(r+8),Math.sin(a)*(r+8));}ctx.stroke();}
   else if(m.kind==="arrow"){const x=m.x+(m.to-m.x)*k,y=m.y+(m.ty-m.y)*k-10*Math.sin(k*Math.PI);ctx.translate(x,y);ctx.strokeStyle="#1a1418";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(44,-2);ctx.stroke();ctx.fillStyle="#d8dde8";ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(3,-5);ctx.lineTo(3,5);ctx.fill();ctx.fillStyle="#a8302a";ctx.fillRect(36,-7,10,10);}
   else if(m.kind==="jaws"){const s=Math.min(1,k*7);ctx.globalAlpha=Math.min(1,fade*3);ctx.translate(m.x,m.y-2);ctx.strokeStyle="#aab0bd";ctx.fillStyle="#d8dde6";ctx.lineWidth=5;for(const d of [-1,1]){ctx.save();ctx.scale(d,1);ctx.rotate(-.95*s);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(46,0);ctx.stroke();for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(10+i*10,-1);ctx.lineTo(14+i*10,-13);ctx.lineTo(18+i*10,-1);ctx.fill();}ctx.restore();}}
   // Roots that narrow to the tip and curl: a dark bark, then a lit side.
   else if(m.kind==="roots"){const s=tr(k,0,.3,.65,1);ctx.lineCap="round";for(let i=0;i<7;i++){const x0=m.x-42+i*14,h=(52+26*Math.sin(i*2.3))*s,side=i%2?1:-1,at=q=>[x0+side*(13*Math.sin(q*3.4+i)-9*q*q),m.y+7-h*q];for(const [tone,part,dx] of [["#1d140d",1,0],["#5b452f",.68,-.6],["#93754d",.24,-1.5]]){ctx.strokeStyle=tone;for(let j=0;j<11;j++){const [ax,ay]=at(j/11),[bx,by]=at((j+1)/11);ctx.lineWidth=Math.max(.5,(9.5-i%3)*(1-j/11.5)*part*s);ctx.beginPath();ctx.moveTo(ax+dx*(1-j/11),ay);ctx.lineTo(bx+dx*(1-j/11),by);ctx.stroke();}}}}
   else if(m.kind==="wave"){const x=m.x+(m.to-m.x)*k;ctx.globalCompositeOperation="lighter";ctx.globalAlpha=.9*(1-k*.6);const g=ctx.createRadialGradient(x,m.y??GROUND,2,x,GROUND,46);g.addColorStop(0,"#fff2c8");g.addColorStop(.35,m.colour);g.addColorStop(1,"transparent");ctx.fillStyle=g;ctx.fillRect(x-46,GROUND-46,92,60);}
   else if(m.kind==="stars"){ctx.globalAlpha=Math.min(1,fade*3);ctx.fillStyle="#ffe08a";for(let i=0;i<3;i++){const a=m.age/190+i*TAU/3;ctx.beginPath();ctx.arc(m.x+Math.cos(a)*24,m.y+Math.sin(a)*7,3.2,0,TAU);ctx.fill();}}
   ctx.restore();
  }
 }
 function drawBits(dt){
  bits=bits.filter(b=>(b.age+=dt)<b.life);
  for(const b of bits){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=b.g*dt;if(b.g&&b.y>GROUND+8){b.y=GROUND+8;b.vx*=.6;b.vy*=-.3;}
   const k=1-b.age/b.life;ctx.globalAlpha=b.soft?k*.22:Math.min(1,k*1.6);ctx.fillStyle=b.colour;ctx.beginPath();ctx.arc(b.x,b.y,b.soft?b.size*(2-k):b.size*(.4+.6*k),0,TAU);ctx.fill();}
  ctx.globalAlpha=1;
 }
 const drops=Array.from({length:46},(_,i)=>[((i*73)%97)/97,((i*41)%89)/89,.6+((i*29)%50)/100]);
 function weather(now){
  const w=scene.weather,snow=w==="snow"||scene.place==="snow",rain=w==="rain"||w==="storm";
  if(scene.dark){ctx.fillStyle="#050a1e";ctx.globalAlpha=.3;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;}
  if(rain){ctx.strokeStyle="#a9c3e8";ctx.globalAlpha=.34;ctx.lineWidth=1.2;ctx.beginPath();for(const [a,b,v] of drops){const y=(b*H+now*.62*v)%H,x=(a*W-now*.13*v%W+W*4+y*-.18)%W;ctx.moveTo(x,y);ctx.lineTo(x-4,y+15*v);}ctx.stroke();if(w==="storm"&&now%5200<110){ctx.globalAlpha=.25;ctx.fillStyle="#dfe8ff";ctx.fillRect(0,0,W,H);}}
  if(snow){ctx.fillStyle="#f2f6ff";ctx.globalAlpha=.75;for(const [a,b,v] of drops){const y=(b*H+now*.032*v)%H;ctx.beginPath();ctx.arc((a*W+Math.sin(now/900+b*9)*12+W)%W,y,1.7*v,0,TAU);ctx.fill();}}
  if(scene.place==="burnt"||scene.foe.id==="dark_lord"){ctx.fillStyle="#ff9a3c";for(const [a,b,v] of drops.slice(0,22)){const y=H-(b*H+now*.03*v)%H;ctx.globalAlpha=.7*y/H;ctx.beginPath();ctx.arc((a*W+Math.sin(now/700+a*9)*10+W)%W,y,1.4*v,0,TAU);ctx.fill();}}
  if(w==="fog"){for(let i=0;i<3;i++)halo((i*170+now*.012)%(W+200)-100,GROUND-30-i*26,150,"#8a97b5",.3);}
  if(w==="wind"){ctx.strokeStyle="#dfe6f2";ctx.globalAlpha=.16;ctx.beginPath();for(const [a,b,v] of drops.slice(0,14)){const x=(a*W+now*.4*v)%(W+80)-40;ctx.moveTo(x,b*H);ctx.lineTo(x+34*v,b*H-2);}ctx.stroke();}
  ctx.globalAlpha=1;
 }
 function draw(now,dt){
  const wide=node.clientWidth||W,px=Math.min(2,win.devicePixelRatio||1)*wide/W,w=Math.round(W*px),h=Math.round(H*px);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  ctx.setTransform(px,0,0,px,0,0);ctx.globalAlpha=1;ctx.fillStyle="#0b0d16";ctx.fillRect(0,0,W,H);
  if(shake>.2){ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake*.7);shake*=Math.pow(.86,dt/16);}
  if(back)ctx.drawImage(back,-8,-6,W+16,H+12);
  const top=ctx.createLinearGradient(0,0,0,74);top.addColorStop(0,"rgba(5,5,10,.72)");top.addColorStop(.6,"rgba(5,5,10,.46)");top.addColorStop(1,"rgba(5,5,10,0)");ctx.fillStyle=top;ctx.fillRect(-10,-10,W+20,90);
  weather(now);
  const heroFirst=pose("foe").x<-30;
  if(heroFirst)drawHero(now,px);
  if(scene.foe.helper)drawFoe(now+400,px,{...flat,x:64,y:-16,size:.6,dark:1});
  drawFoe(now,px);
  for(let i=0;i<3;i++)for(const a of acts)if(a.who==="ghost"+i&&clock>=a.at&&clock<=a.at+a.time){const k=(clock-a.at)/a.time;drawFoe(now,px,{...flat,x:-30-190*k,y:-10*i-16*Math.sin(k*Math.PI),size:.62,alpha:.6*Math.sin(k*Math.PI),run:2});}
  if(!heroFirst)drawHero(now,px);
  drawBits(dt);drawMarks(dt);
  if(flash.all>0){ctx.globalAlpha=flash.all;ctx.fillStyle="#fff";ctx.fillRect(-10,-10,W+20,H+20);ctx.globalAlpha=1;}
 }
 function bars(dt){
  for(const s of [you,foe]){
   if(s.shown!==s.value){const d=s.value-s.shown,step=Math.max(.4,Math.abs(d)*dt/170);s.shown=Math.abs(d)<=step?s.value:s.shown+Math.sign(d)*step;}
   if(s.drawn!==s.shown||s.drawnMax!==s.max){s.drawn=s.shown;s.drawnMax=s.max;s.bar.value=s.max>0?Math.min(s.max,Math.max(0,s.shown)):0;s.hp.textContent=s===foe&&scene.foe.hp==null?"?":Math.max(0,Math.round(s.shown))+" / "+s.max;}
  }
 }
 function tick(now){
  frame=0;
  if(!node.isConnected||!scene)return;
  frame=win.requestAnimationFrame(tick);
  const visible=node.offsetParent!==null&&!doc.hidden,quiet=!playing&&!bits.length&&!marks.length&&!over;
  // Breathing needs no more than thirty frames a second.
  if(!visible&&!playing){last=now;return;}
  if(quiet&&now-last<30)return;
  const dt=Math.min(50,now-last||16);last=now;clock+=dt;
  if(cues.length){cues.sort((a,b)=>a.at-b.at);while(cues.length&&cues[0].at<=clock)cues.shift().run();}
  for(const k in flash)flash[k]=Math.max(0,flash[k]-dt/(k==="all"?380:210));
  bars(dt);
  if(visible&&now-seenAt>1500){seenAt=now;mend();}
  if(visible&&!(calm()&&quiet&&now-drawnAt<900)){draw(calm()?0:now,dt);drawnAt=now;}
  if(playing&&!cues.length&&clock>=end)stop();
 }
 let drawnAt=-1e9,seenAt=0;
 const same=(a,b)=>!!a&&(a.key&&b.key?a.key===b.key:a.foe.id===b.foe.id);
 // Shows what the server reported. A new turn is acted out once; anything else,
 // for example after a reload, is simply put on the stage.
 function show(next,{language="ru",onPlaying=()=>{}}={}){
  t=words[language]??words.ru;skip.textContent=t.skip+" »";onPlay=onPlaying;
  const before=scene,known=same(before,next)&&next.turn>=before.turn&&!(before.end&&!next.end);
  if(!known){acts=[];cues=[];bits=[];marks=[];over=null;playing=false;skip.hidden=true;banner.hidden=true;}
  else if(playing&&(next.turn>before.turn||next.end&&!before.end))jump();
  scene=known?{...next,key:next.key||before.key,place:next.place??before.place,weather:next.weather??before.weather}:next;
  travel(placeOf(next.foe.id,next.place));dress(next.hero);meet(next.foe.id);paint(scene,before);
  held=scene.busy?1:0;
  const news=known&&(next.turn===before.turn+1&&next.last||next.end&&!before.end);
  if(!known){settle(scene);you.shown=you.value;foe.shown=foe.value;}
  if(!frame){last=win.performance.now();frame=win.requestAnimationFrame(tick);}
  if(news){
   playing=true;held=0;onPlay(true);const id=++turnId,acted=scene;
   const all=Promise.all(waits);waits=[];
   Promise.race([all,new Promise(done=>win.setTimeout(done,2500))]).then(()=>{
    if(id!==turnId||scene.key!==acted.key||!playing)return;
    skip.hidden=false;end=clock;let T=clock;
    if(next.turn>before.turn&&next.last)T=round(acted,before);
    if(acted.end)finish(acted,T);
   });
  }else if(!known){
   if(next.end){over={kind:next.end,at:clock-2000};banner.textContent=t[next.end]??t.gone;banner.dataset.end=next.end;banner.hidden=false;}
   else if(next.turn===0&&!calm()){end=clock;act("foe",clock+80,560,k=>({x:150*(1-k)*(1-k),run:1,alpha:Math.min(1,k*2)}));}
  }else if(!playing&&next.hero.hp>before.hero.hp){say("you","+"+(next.hero.hp-before.hero.hp),"heal");sound("heal");burst("you",24,"#8dff9b",{up:.06,life:900,spread:60});settle(scene);}
  else if(!playing)settle(scene);
  return {playing,fresh:!known};
 }
 return {node,show,jump,get playing(){return playing;},get scene(){return scene;}};
}
const stages=new WeakMap();
export function mountBattle(box,scene,options){
 const doc=box.ownerDocument;
 if(!stages.has(doc))stages.set(doc,createStage(doc));
 const stage=stages.get(doc);
 if(!stage)return false;
 box.replaceChildren(stage.node);
 return stage.show(scene,options);
}
