import { assertEquals } from "jsr:@std/assert@1.0.14";
const source=await Deno.readTextFile("js/voice.js");
const start=source.indexOf("let voiceSoundContext=");
const end=source.indexOf("const voiceStatus=",start);
if(start<0||end<0)throw Error("voice sound source missing");
function harness(){
 const played:number[]=[];const saved=new Map<string,string>();
 class Audio {state="running";currentTime=0;destination={};resume(){return Promise.resolve();}createOscillator(){const o={type:"",frequency:{value:0},connect(){},disconnect(){},start(){played.push(o.frequency.value);},stop(){},onended:null};return o;}createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}}
 const api=new Function("window","localStorage",source.slice(start,end)+";return {unlock:voiceSoundUnlock,play:voiceSound,disable:()=>voiceSoundEnabled=false,volume:v=>voiceSoundVolume=v};")({AudioContext:Audio},{getItem:(k:string)=>saved.get(k)??null});
 api.unlock();return {api,played};
}
Deno.test("voice four distinct notification patterns",()=>{const {api,played}=harness();for(const k of ["join","leave","selfJoin","selfLeave"])api.play(k);assertEquals(played,[440,660,660,440,392,523,659,659,523,392]);});
Deno.test("voice disabled notifications are silent",()=>{const {api,played}=harness();api.disable();api.play("join");assertEquals(played,[]);});
Deno.test("voice zero volume is silent",()=>{const {api,played}=harness();api.volume(0);api.play("leave");assertEquals(played,[]);});
