/* Local playback only. Supply authorized HTTPS audio sources. */
(function(root){
  function createSmartRadio({audio = new Audio(), onStatus = ()=>{}} = {}){
    let enabled=false, solo=false, sources=[], index=0, generation=0, pending=false, disposed=false;
    audio.preload="none";
    audio.playsInline=true;
    audio.volume=0.25;
    function stop(status){
      generation++; pending=false;
      audio.pause(); audio.removeAttribute("src"); audio.load();
      onStatus(status);
    }
    function sync(){
      if(disposed)return;
      if(!enabled || !solo){stop(enabled?"waiting":"off");return;}
      if(!sources.length){stop("no-source");return;}
      if(pending || !audio.paused)return;
      const token=++generation;
      pending=true;
      audio.src=sources[index];
      onStatus("loading");
      Promise.resolve(audio.play()).then(()=>{
        if(token!==generation)return;
        pending=false;onStatus("playing");
      }).catch(error=>{
        if(token!==generation)return;
        pending=false;
        if(error.name==="NotAllowedError"){stop("tap-to-play");return;}
        fallback();
      });
    }
    function fallback(){
      if(disposed || !enabled || !solo || !audio.getAttribute("src"))return;
      stop("unavailable");
      if(index+1<sources.length){index++;sync();}
    }
    function nextTrack(){
      if(disposed || !enabled || !solo || !sources.length)return;
      stop("loading");index=(index+1)%sources.length;sync();
    }
    audio.addEventListener("ended",nextTrack);
    audio.addEventListener("error",fallback);
    return {
      setSources(urls){
        stop("off");
        sources=urls.filter(url=>{try{return new URL(url).protocol==="https:";}catch{return false;}});
        index=0;sync();
      },
      setEnabled(value){enabled=!!value;index=0;sync();},
      setRoom(room){
        const next=!!room && room.state==="connected" && room.remoteParticipants?.size===0;
        if(next===solo)return;
        solo=next;index=0;sync();
      },
      setVolume(value){audio.volume=Math.max(0,Math.min(1,Number(value)||0));},
      retry(){index=0;sync();},
      dispose(){disposed=true;audio.removeEventListener("ended",nextTrack);audio.removeEventListener("error",fallback);stop("off");}
    };
  }
  root.LWSmartRadio={createSmartRadio};
})(globalThis);
