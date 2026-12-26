(() => {
  "use strict";
  let bank;
  let active;
  let context;
  // Keep a single user-activated media element for multi-clip prompts on touch devices.
  const audio = new Audio();
  function stopRecording() {
    if (active) {
      const playing = active;
      playing.finish(null, false);
      playing.stop();
    }
  }
  window.stopLessonClip = function stopLessonClip() {
    stopRecording();
    document.querySelector(".mouth-slot video")?.pause();
  };
  // Resuming a demonstration with native controls also interrupts a pending
  // recording. Ignore a queued play event if a newer tap has paused the video.
  document.addEventListener("play", event => {
    if (event.target.matches?.(".mouth-slot video") && !event.target.paused) stopRecording();
  }, true);
  window.addEventListener("pagehide", window.stopLessonClip);
  window.playLessonClip = function playLessonClip(id) {
    window.stopLessonClip();
    if (!window.courseMedia) {
      bank ??= JSON.parse(document.getElementById("lesson-audio-data").textContent);
      if (!bank[id]) return Promise.reject(new Error("Missing pronunciation: " + id));
    }
    return new Promise((resolve,reject) => {
      let source, local;
      function finish(error, played=true) {
        if (active?.finish !== finish) return;
        audio.onended = audio.onerror = null;
        if (local) URL.revokeObjectURL(local);
        if (source) {source.onended = null; source.disconnect();}
        active = null;
        if (error) reject(error);
        else resolve(played);
      }
      // Start the audio context inside the original tap, even on a slow link.
      // An older request must never speak after another tap or a page turn.
      if (window.courseMedia && (window.AudioContext || window.webkitAudioContext)) {
        context ??= new (window.AudioContext || window.webkitAudioContext)();
        active = {finish, stop:()=>source?.stop()};
        Promise.all([context.resume(), window.courseMedia.load(id)])
          .then(async ([,blob])=>{
            if (active?.finish !== finish) return;
            const buffer = await context.decodeAudioData(await blob.arrayBuffer());
            if (active?.finish !== finish) return;
            source = context.createBufferSource();
            source.buffer = buffer;
            source.connect(context.destination);
            source.onended = ()=>finish();
            source.start();
          }).catch(finish);
        return;
      }
      active = {finish, stop:()=>audio.pause()};
      audio.onended = () => finish();
      audio.onerror = () => finish(new Error("Pronunciation could not be played"));
      if (window.courseMedia) {
        window.courseMedia.load(id).then(blob=>{
          if (active?.finish !== finish) return;
          local = URL.createObjectURL(blob);
          audio.src = local;
          return audio.play();
        }).catch(finish);
      } else {
        audio.src = "data:audio/mpeg;base64," + bank[id];
        audio.play().catch(finish);
      }
    });
  };
})();
