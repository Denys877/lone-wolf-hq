// The sounds of a battle, made on the spot from noise and tones: no files to
// load. They obey the same switch of the settings as every other sound.
const key="clan-empire.effects";
export const soundOn=()=>{try{return localStorage.getItem(key)!=="off";}catch{return true;}};
let ctx=null,noise=null;
function start(){
 if(!soundOn()||!globalThis.AudioContext)return null;
 ctx??=new AudioContext();
 if(ctx.state!=="running")ctx.resume().catch(()=>{});
 if(!noise){noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
 return ctx;
}
function shape(gain,t,peak,length){
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(peak,t+Math.min(.02,length/4));gain.gain.exponentialRampToValueAtTime(.0001,t+length);
}
function hiss(t,{from,to=from,length,peak,q=1,type="bandpass"}){
 const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
 s.buffer=noise;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+length);shape(g,t,peak,length);
 s.connect(f).connect(g).connect(ctx.destination);s.start(t,Math.random()*.5);s.stop(t+length+.02);
}
function tone(t,{from,to=from,length,peak,type="sine",shake=0}){
 const o=ctx.createOscillator(),g=ctx.createGain();
 o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+length);shape(g,t,peak,length);
 if(shake){const l=ctx.createOscillator(),d=ctx.createGain();l.frequency.value=shake;d.gain.value=from*.12;l.connect(d).connect(o.frequency);l.start(t);l.stop(t+length);}
 o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+length+.02);
}
const sounds={
 swing:t=>hiss(t,{from:700,to:2600,length:.16,peak:.16,q:1.4}),
 hit:t=>{hiss(t,{from:2400,to:500,length:.12,peak:.3,q:.7});tone(t,{from:170,to:60,length:.16,peak:.35});},
 heavy:t=>{hiss(t,{from:1800,to:160,length:.32,peak:.42,q:.5});tone(t,{from:130,to:34,length:.42,peak:.55});},
 bite:t=>{hiss(t,{from:1200,to:400,length:.07,peak:.3,q:2});hiss(t+.07,{from:900,to:300,length:.09,peak:.25,q:2});tone(t,{from:120,to:70,length:.14,peak:.25});},
 block:t=>{for(const [f,p] of [[1480,.1],[2230,.07],[3170,.05]])tone(t,{from:f,to:f*.985,length:.45,peak:p});hiss(t,{from:3200,to:900,length:.07,peak:.2});},
 dodge:t=>hiss(t,{from:1600,to:420,length:.22,peak:.13,q:.9}),
 growl:t=>{tone(t,{from:78,to:58,length:.55,peak:.14,type:"sawtooth",shake:23});hiss(t,{from:320,to:220,length:.5,peak:.1,q:2});},
 howl:t=>{tone(t,{from:290,to:560,length:.5,peak:.12,type:"triangle",shake:5});tone(t+.45,{from:560,to:330,length:.75,peak:.1,type:"triangle",shake:5});},
 arrow:t=>{tone(t,{from:240,to:120,length:.1,peak:.18,type:"triangle"});hiss(t+.03,{from:3600,to:1500,length:.2,peak:.1,q:3});},
 trap:t=>{hiss(t,{from:4200,to:1400,length:.05,peak:.34,q:3});tone(t,{from:920,to:640,length:.2,peak:.13,type:"square"});},
 heal:t=>[523,659,784].forEach((f,i)=>tone(t+i*.08,{from:f,length:.4,peak:.08})),
 aim:t=>tone(t,{from:620,to:930,length:.25,peak:.07}),
 win:t=>[196,247,294,392].forEach((f,i)=>tone(t+i*.13,{from:f,length:.8,peak:.11,type:"triangle"})),
 // The fights on the map: many hands at once, so every blow is quieter than in a duel.
 horn:t=>{for(const [d,f,l] of [[0,147,.5],[.5,196,1.1]])for(const [k,p] of [[1,.12],[2,.05],[1.5,.03]])tone(t+d,{from:f*k*.97,to:f*k,length:l,peak:p,type:"sawtooth",shake:4});},
 steps:t=>{for(let i=0;i<5;i++){const d=i*.055+Math.random()*.03;hiss(t+d,{from:420,to:130,length:.09,peak:.07,q:.8});tone(t+d,{from:82,to:48,length:.08,peak:.07});}},
 cry:t=>{for(const [d,f] of [[0,150],[.05,190],[.09,235]]){tone(t+d,{from:f,to:f*1.5,length:.7,peak:.05,type:"sawtooth",shake:9});hiss(t+d,{from:f*4,to:f*6,length:.7,peak:.05,q:3});}},
 shot:t=>{tone(t,{from:210,to:110,length:.07,peak:.08,type:"triangle"});hiss(t+.03,{from:3800,to:1300,length:.42,peak:.06,q:4});},
 steel:t=>{const k=.85+Math.random()*.4;for(const [f,p] of [[1720,.05],[2610,.04],[4150,.025]])tone(t,{from:f*k,to:f*k*.98,length:.3,peak:p});hiss(t,{from:5200,to:2200,length:.05,peak:.1});},
 shield:t=>{tone(t,{from:210,to:95,length:.16,peak:.2,type:"triangle"});hiss(t,{from:1500,to:380,length:.1,peak:.15,q:.8});tone(t,{from:910,to:880,length:.22,peak:.03});},
 rubble:t=>{hiss(t,{from:900,to:120,length:.4,peak:.17,q:.5});tone(t,{from:88,to:36,length:.28,peak:.2});for(let i=0;i<4;i++)hiss(t+.14+i*.09+Math.random()*.04,{from:1700,to:600,length:.05,peak:.06,q:2});},
 crackle:t=>{for(let i=0;i<7;i++)hiss(t+Math.random()*.85,{from:2600+Math.random()*2400,to:900,length:.03,peak:.045,q:1.5});hiss(t,{from:260,to:190,length:.9,peak:.03,q:.6});},
 triumph:t=>{for(let n=0;n<3;n++)for(const f of [130,165,196])tone(t+n*.42,{from:f,to:f*1.35,length:.34,peak:.05,type:"sawtooth",shake:7});for(let n=0;n<3;n++)hiss(t+n*.42,{from:700,to:1100,length:.32,peak:.07,q:2});},
 loss:t=>[220,185,147].forEach((f,i)=>tone(t+i*.24,{from:f,to:f*.97,length:.8,peak:.1,type:"triangle"}))
};
// A phone lets the sound out only after a touch, so every touch wakes it.
export function wake(){try{start();}catch{/* No sound is no reason to stop. */}}
export function play(name){
 try{if(Object.hasOwn(sounds,name)&&start())sounds[name](ctx.currentTime+.005);}catch{/* The embedded browser may refuse audio. */}
}
// The audio of the page for a longer piece, or null when sounds are off.
export const audio=()=>start();
// The fights of the map have a switch of their own.
const own="clan-empire.battle-sound";
export const warSound={on(){try{return localStorage.getItem(own)!=="off";}catch{return true;}},set(on){try{localStorage.setItem(own,on?"on":"off");}catch{/* Only for this visit then. */}const box=globalThis.document?.getElementById("war-sound");if(box)box.checked=on;}};
