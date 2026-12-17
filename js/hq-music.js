(()=>{"use strict";
const button=document.getElementById("lw-hq-music");if(!button)return;
let ctx,master,timer,next=0,step=0,enabled=false,active=false;
const beat=.375, melody=[
[62,0,65,66,69,0,67,65],[62,0,63,0,66,65,63,0],
[60,0,63,65,67,0,65,63],[61,0,64,67,66,0,64,0],
[62,65,69,0,70,69,67,65],[63,0,66,69,67,65,63,0],
[60,63,67,0,72,70,67,63],[61,64,67,0,66,64,61,0],
[74,0,70,69,66,0,69,70],[72,69,67,0,65,67,69,0],
[70,0,67,65,63,0,65,67],[69,66,64,0,61,64,66,0],
[62,0,65,69,74,0,69,65],[63,66,70,0,69,66,63,0],
[60,0,63,67,65,63,60,0],[61,64,66,0,62,0,0,0]];
const roots=[38,39,36,37,38,39,36,37,38,41,39,37,38,39,36,37];
const hz=n=>440*Math.pow(2,(n-69)/12);
function tone(n,t,d,amp,type){if(!n)return;const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=hz(n);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.02);}
function drum(t){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(105,t);o.frequency.exponentialRampToValueAtTime(42,t+.16);g.gain.setValueAtTime(.16,t);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(g);g.connect(master);o.start(t);o.stop(t+.23);}
function allowed(){return enabled&&!document.hidden&&!(typeof voiceRoom!=="undefined"&&voiceRoom)&&!document.body.classList.contains("lw-radio-playing")&&!document.getElementById("voice")?.classList.contains("active");}
function tick(){if(!ctx)return;const ok=allowed();if(ok!==active){active=ok;master.gain.setTargetAtTime(ok?.18:0,ctx.currentTime,.08);next=ctx.currentTime+.06;}if(!ok)return;while(next<ctx.currentTime+.16){const bar=Math.floor(step/8)%melody.length,i=step%8;const n=melody[bar][i];tone(n,next,beat*.88,.12,"triangle");if(n)tone(n+12,next,beat*.42,.023,"square");if(i%2===0)tone(roots[bar]+(i===4?7:0),next,beat*1.6,.12,"triangle");if(i===0||i===4)drum(next);if(i===2||i===6)tone(roots[bar]+19,next,.12,.045,"square");next+=beat;step=(step+1)%(melody.length*8);}}
function paint(){button.textContent=enabled?"♫":"♪";button.setAttribute("aria-pressed",String(enabled));button.title=enabled?"Music off":"Music on";button.style.opacity=enabled?"1":".65";}
button.addEventListener("click",async()=>{if(enabled){enabled=false;tick();clearInterval(timer);paint();return;}try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!ctx){ctx=new C();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);}await ctx.resume();enabled=true;active=false;next=ctx.currentTime+.06;clearInterval(timer);timer=setInterval(tick,80);tick();paint();}catch(e){console.warn("HQ music unavailable",e);}});
document.addEventListener("visibilitychange",tick);paint();
})();