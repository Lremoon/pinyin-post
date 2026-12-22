(() => {
  "use strict";
  let bank;
  let active;
  // Keep a single user-activated media element for multi-clip prompts on touch devices.
  const audio = new Audio();
  window.stopLessonClip = function stopLessonClip() {
    if (active) {
      active.audio.pause();
      active.finish(null, false);
    }
  };
  window.playLessonClip = function playLessonClip(id) {
    window.stopLessonClip();
    window.speechSynthesis?.cancel();
    bank ??= JSON.parse(document.getElementById("lesson-audio-data").textContent);
    if (!bank[id]) return Promise.reject(new Error("Missing pronunciation: " + id));
    audio.src = "data:audio/mpeg;base64," + bank[id];
    return new Promise((resolve,reject) => {
      function finish(error, played=true) {
        if (active?.finish !== finish) return;
        audio.onended = audio.onerror = null;
        active = null;
        if (error) reject(error);
        else resolve(played);
      }
      active = {audio,finish};
      audio.onended = () => finish();
      audio.onerror = () => finish(new Error("Pronunciation could not be played"));
      audio.play().catch(finish);
    });
  };
})();
