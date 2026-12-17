const assert=require("node:assert/strict");
const test=require("node:test");
require("../js/voice-radio.js");
test("solo playback stops on join and resumes on leave",async()=>{
 const audio={paused:true,src:"",preload:"",volume:0,addEventListener(){},removeEventListener(){},pause(){this.paused=true},load(){},removeAttribute(){this.src=""},getAttribute(){return this.src},play(){this.paused=false;return Promise.resolve()}};
 const radio=globalThis.LWSmartRadio.createSmartRadio({audio});
 const room={state:"connected",remoteParticipants:new Map()};
 radio.setSources(["https://example.com/test.mp3"]);
 radio.setEnabled(true);
 assert.equal(audio.paused,true);
 radio.setRoom(room);await Promise.resolve();assert.equal(audio.paused,false);
 room.remoteParticipants.set("peer",{});radio.setRoom(room);assert.equal(audio.paused,true);
 room.remoteParticipants.clear();radio.setRoom(room);await Promise.resolve();assert.equal(audio.paused,false);
 radio.setRoom(null);assert.equal(audio.paused,true);
 radio.dispose();
});
