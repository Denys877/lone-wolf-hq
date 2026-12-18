/* Curse of the Wolf — original procedural HQ composition, 16-bit dark fantasy. */
(()=>{"use strict";
const button=document.getElementById("lw-hq-music");if(!button)return;
let ctx,master,timer,next=0,step=0,enabled=false,active=false;
const beat=.24, melody=[
[62,0,65,0,64,61,0,0],[58,0,62,0,65,0,64,0],
[60,0,63,0,67,65,0,0],[61,0,64,0,57,0,0,0],
[62,0,69,0,65,64,62,0],[70,0,65,0,62,0,58,0],
[67,0,63,0,60,63,65,0],[64,0,61,0,57,0,0,0],
[74,0,72,69,65,0,64,0],[70,0,69,65,62,0,0,0],
[67,0,70,0,68,67,63,0],[69,0,64,0,61,0,0,0],
[65,0,64,0,62,0,57,0],[58,0,62,0,65,0,70,0],
[67,0,63,0,60,0,64,0],[61,0,57,0,62,0,0,0]];
const roots=[38,34,36,33,38,34,36,33,38,34,36,33,38,34,36,33];
const thirds=[3,4,3,4,3,4,3,4,3,4,3,4,3,4,3,4];
const hz=n=>440*Math.pow(2,(n-69)/12);
function tone(n,t,d,amp,type){if(!n)return;const o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();o.type=type;o.frequency.value=hz(n);f.type="lowpass";f.frequency.value=type==="sawtooth"?680:type==="square"?1500:1100;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+Math.min(.035,d*.2));g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(f);f.connect(g);g.connect(master);o.start(t);o.stop(t+d+.02);}
function drum(t){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(85,t);o.frequency.exponentialRampToValueAtTime(33,t+.32);g.gain.setValueAtTime(.28,t);g.gain.exponentialRampToValueAtTime(.0001,t+.55);o.connect(g);g.connect(master);o.start(t);o.stop(t+.56);}
function howl(t){const o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter(),v=ctx.createOscillator(),vg=ctx.createGain();o.type="triangle";o.frequency.setValueAtTime(290,t);o.frequency.exponentialRampToValueAtTime(510,t+.85);o.frequency.exponentialRampToValueAtTime(420,t+2.1);o.frequency.exponentialRampToValueAtTime(260,t+3.1);v.frequency.value=4.2;vg.gain.value=9;v.connect(vg);vg.connect(o.frequency);f.type="lowpass";f.frequency.value=1100;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.13,t+.8);g.gain.exponentialRampToValueAtTime(.0001,t+3.3);o.connect(f);f.connect(g);g.connect(master);v.start(t);o.start(t);v.stop(t+3.4);o.stop(t+3.4);}
function allowed(){return enabled&&!document.hidden&&!(typeof voiceRoom!=="undefined"&&voiceRoom)&&!document.body.classList.contains("lw-radio-playing")&&!document.getElementById("voice")?.classList.contains("active");}
function tick(){if(!ctx)return;const ok=allowed();if(ok!==active){active=ok;master.gain.setTargetAtTime(ok?.18:0,ctx.currentTime,.08);next=ctx.currentTime+.06;}if(!ok)return;if(next<ctx.currentTime-.2)next=ctx.currentTime+.06;while(next<ctx.currentTime+.16){const bar=Math.floor(step/8)%melody.length,i=step%8;const n=melody[bar][i];tone(n,next,beat*1.65,.095,"square");if(n)tone(n+12,next,beat*.85,.025,"triangle");if(i===0){tone(roots[bar],next,beat*7.8,.19,"sawtooth");tone(roots[bar]+12+thirds[bar],next,beat*7.6,.065,"triangle");tone(roots[bar]+19,next,beat*7.6,.055,"square");if(bar===0)howl(next);}if(i===0||i===4)drum(next);if(i===2||i===6)tone(roots[bar],next,beat*1.5,.12,"triangle");next+=beat;step=(step+1)%(melody.length*8);}}
function paint(){button.textContent=enabled?"♫":"♪";button.setAttribute("aria-pressed",String(enabled));button.title=enabled?"Music off":"Music on";button.style.opacity=enabled?"1":".65";}
button.addEventListener("click",async()=>{if(enabled){enabled=false;tick();clearInterval(timer);paint();return;}try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!ctx){ctx=new C();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);}await ctx.resume();enabled=true;active=false;next=ctx.currentTime+.06;clearInterval(timer);timer=setInterval(tick,80);tick();paint();}catch(e){console.warn("HQ music unavailable",e);}});
document.addEventListener("visibilitychange",tick);paint();
})();