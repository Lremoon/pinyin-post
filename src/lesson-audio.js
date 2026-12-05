(() => {
  "use strict";
  let bank;
  let active;
  window.stopLessonClip = function stopLessonClip() {
    if (active) {
      active.audio.pause();
      active.finish();
    }
  };
  window.playLessonClip = function playLessonClip(id) {
    window.stopLessonClip();
    window.speechSynthesis?.cancel();
    bank ??= JSON.parse(document.getElementById("lesson-audio-data").textContent);
    if (!bank[id]) return Promise.reject(new Error("Missing pronunciation: " + id));
    const audio = new Audio("data:audio/mpeg;base64," + bank[id]);
    return new Promise((resolve,reject) => {
      function finish(error) {
        audio.onended = audio.onerror = null;
        if (active?.audio === audio) active = null;
        if (error) reject(error);
        else resolve();
      }
      active = {audio,finish};
      audio.onended = () => finish();
      audio.onerror = () => finish(new Error("Pronunciation could not be played"));
      audio.play().catch(finish);
    });
  };
})();
