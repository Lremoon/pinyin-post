/* Picture-based choices for children who are still learning to read. */
(() => {
  "use strict";
  const poses = {
    "张大嘴": '<ellipse cx="60" cy="69" rx="14" ry="15" fill="#853e43"/><path d="M51 60q9-7 18 0-8 5-18 0" fill="#fff6e7"/><path d="M51 77q8-9 18 0-8 9-18 0" fill="#ed8b88"/>',
    "抿住嘴": '<path d="M46 68q14 4 28 0" fill="none" stroke="#974e4d" stroke-width="3.6" stroke-linecap="round"/>',
    "拢圆嘴唇": '<circle cx="60" cy="69" r="9" fill="#c96a64"/><circle cx="60" cy="69" r="5" fill="#762f38"/>',
    "鼓起腮": '<ellipse cx="36" cy="66" rx="12" ry="9" fill="#f4aa89"/><ellipse cx="84" cy="66" rx="12" ry="9" fill="#f4aa89"/><path d="M29 68q1 7 9 8m53-8q-1 7-9 8" fill="none" stroke="#c0755e" stroke-width="2" stroke-linecap="round"/><path d="M54 70q6-3 12 0" fill="none" stroke="#9b5152" stroke-width="3.2" stroke-linecap="round"/>'
  };

  function face(label) {
    const outline = label === "鼓起腮"
      ? "M25 45C26 23 42 14 60 14S94 24 95 45C111 54 108 76 94 81Q60 102 26 81C12 76 9 54 25 45Z"
      : "M25 45C26 23 42 14 60 14S94 24 95 45C98 71 82 89 60 91C38 89 22 71 25 45Z";
    return `<g stroke-linejoin="round"><path d="${outline}" fill="#fbd5ac" stroke="#a97151" stroke-width="2"/>
      <path d="M25 45C20 27 31 11 49 11Q64 4 81 13Q99 21 95 43Q88 33 82 30L78 36Q69 30 64 23Q53 36 43 38L46 30Q34 41 25 45Z" fill="#463b35"/>
      <g fill="#47382e"><ellipse cx="44" cy="49" rx="2.8" ry="3.8"/><ellipse cx="76" cy="49" rx="2.8" ry="3.8"/></g>
      <path d="M60 53q-4 7 1 7" fill="none" stroke="#d49673" stroke-width="2" stroke-linecap="round"/>
      ${poses[label]}</g>`;
  }

  const slopes = {"平着走": [61, 61], "向上走": [74, 38], "向下走": [38, 74]};
  function road(label) {
    const [start,end] = slopes[label];
    const angle = Math.atan2(end-start,80) * 180 / Math.PI;
    return `<path d="M9 ${start+7}L111 ${end+7}V91H9Z" fill="#dce9ca"/>
      <g transform="translate(19 ${start}) rotate(${angle})" stroke-linecap="round" stroke-linejoin="round">
        <path d="M-3 4H88" fill="none" stroke="#858878" stroke-width="5"/>
        <path d="M37 -10H78l-8-7m8 7-8 7" fill="none" stroke="#ae3e39" stroke-width="5"/>
        <path d="M-1 -8v-6h5l4-7h10l6 7h5v8H0Z" fill="#e7ae3a" stroke="#755a36" stroke-width="1.7"/>
        <path d="m8-14 3-5h6l4 5Z" fill="#eaf6ef"/>
        <g fill="#454d49"><circle cx="5" cy="-3" r="4"/><circle cx="23" cy="-3" r="4"/></g></g>`;
  }

  const games = {
    1: {clip:"py-ā", model:"ā", prompt:"听一听，选嘴形"},
    2: {clip:"py-ō", model:"ō", prompt:"听一听，选嘴形"},
    5: {clip:"py-á", model:"á", prompt:"听一听，选声音走的路"}
  };

  window.firstGameChoice = function firstGameChoice(day, label) {
    if (!games[day]) return "";
    let drawing;
    if (Object.hasOwn(poses,label)) drawing=face(label);
    else if (Object.hasOwn(slopes,label)) drawing=road(label);
    else return "";
    return `<span class="sr">${label}</span><svg class="first-choice-art" viewBox="0 0 120 96" aria-hidden="true">${drawing}</svg>`;
  };

  function shuffledIndices(size, previous) {
    const values = Array.from({length:size}, (_,i) => i);
    for (let i=values.length-1;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1));
      [values[i],values[j]]=[values[j],values[i]];
    }
    if (size>1 && previous && values[0]===previous[0]) values.push(values.shift());
    return values;
  }

  window.newMouthMatch = function newMouthMatch(size, previous) {
    return {questions:shuffledIndices(size,previous?.questions), cards:shuffledIndices(size,previous?.cards)};
  };

  const speaker = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-5v16l-5-5H3Z"/><path d="M16 9q3 3 0 6m3-10q7 7 0 14"/></svg>';

  window.mountPictureQuiz = function mountPictureQuiz(slot, lesson) {
    const {clip,model,prompt} = games[lesson.day];
    let order;
    let solved;
    function start() {
      solved=false;
      order=shuffledIndices(lesson.choices.length,order);
      const cards=order.map(index=>`<button type="button" class="first-quiz-card" data-picture-choice="${index}">${window.firstGameChoice(lesson.day,lesson.choices[index])}</button>`);
      slot.innerHTML=`<button type="button" class="mail-control first-play" data-picture-play>${speaker}${prompt}</button>
        <div class="first-quiz-cards">${cards.join("")}</div>
        <div class="first-quiz-feedback"><span role="status"></span><button type="button" class="mail-control" data-picture-again hidden>↻　再玩一次</button></div>`;
    }
    start();
    slot.onclick=async event=>{
      const button=event.target.closest("button");
      if (!button) return;
      if (button.hasAttribute("data-picture-again")) {
        start();
        slot.querySelector("[data-picture-play]").focus({preventScroll:true});
        return;
      }
      const status=slot.querySelector('[role="status"]');
      if (button.hasAttribute("data-picture-play")) {
        try {
          await window.playLessonClip(clip);
        } catch {status.textContent=`请大人示范 ${model}`;}
        return;
      }
      if (solved || !button.hasAttribute("data-picture-choice")) return;
      solved=Number(button.dataset.pictureChoice)===lesson.correct;
      for (const card of slot.querySelectorAll("[data-picture-choice]")) card.classList.remove("first-retry");
      button.classList.add(solved?"first-correct":"first-retry");
      window.playLessonClip(solved?"cue-success":"cue-again").catch(()=>{});
      status.textContent=solved?"✓　选对了":"再听一听";
      slot.querySelector("[data-picture-again]").hidden=!solved;
    };
  };
})();
