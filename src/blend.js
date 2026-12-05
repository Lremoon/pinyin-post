// A short model, followed by a new tone for the child to try independently.
window.mountBlend = function mountBlend(panel, examples) {
  "use strict";
  const rounds = [
    { vowel: "ā", sound: "bā", clip: "ba1" },
    { vowel: "à", sound: "bà", clip: "ba4" }
  ];
  const arrow = '<svg aria-hidden="true" viewBox="0 0 48 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h38m-9-8 8 8-8 8"/></svg>';
  const speaker = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zm13-1q4 4 0 8m3-11q7 7 0 14"/></svg>';
  let round = 0;
  let joined = false;
  let demonstrated = false;
  let playId = 0;
  let audioHint = "";

  async function listen() {
    const id = ++playId;
    demonstrated = true;
    audioHint = "";
    try {
      if (await window.playLessonClip(rounds[round].clip) !== false) return;
    } catch (error) {
      if (error?.name === "AbortError") return;
    }
    if (id !== playId || !panel.isConnected) return;
    audioHint = `请大人示范 ${rounds[round].sound}，也可以再点一次听。`;
    panel.querySelector(".blend-prompt").textContent = audioHint;
  }
  function render(focusAction) {
    const { vowel, sound } = rounds[round];
    const notice = joined
      ? (demonstrated ? "跟着读一遍" : "你来读，读完再听。")
      : (round === 0 ? "点一下 b，或把它推向 ā。" : "换了声调，合起来怎么读？");
    const tile = (py, part) => `<button type="button" class="blend-tile blend-${part}" data-blend="join" aria-label="把 b 和 ${vowel} 拼起来">${window.makeLetterArt(py)}</button>`;
    let board;
    let controls = "";
    if (joined) {
      const example = examples.find(item => item.py === sound);
      const picture = demonstrated && example ? window.coursePicture(example.art, example.caption) : "";
      board = `<div class="blend-result"><span class="blend-sound">${window.makeLetterArt(sound)}</span>${picture ? `<span class="blend-meaning">${picture}</span>` : ""}</div>`;
      controls = `<button type="button" class="mail-control blend-listen" data-blend="listen">${speaker}听示范</button>
        <button type="button" class="mail-control main-control" data-blend="change">${round === 0 ? "换成 à　›" : "↻　再玩一次"}</button>`;
    } else {
      board = `<div class="blend-lane">${tile("b","initial")}<span class="blend-direction">${arrow}</span>${tile(vowel,"vowel")}</div>`;
    }
    panel.innerHTML = `<div class="blend-board">${board}</div><p class="blend-prompt" role="status">${audioHint || notice}</p><div class="blend-controls">${controls}</div>`;
    if (focusAction) panel.querySelector(`[data-blend="${focusAction}"]`)?.focus({preventScroll:true});
    const initial = panel.querySelector(".blend-initial");
    if (initial) bindDrag(initial, panel.querySelector(".blend-vowel"));
  }
  async function join() {
    if (joined) return;
    joined = true;
    if (round === 0) listen();
    const initial = panel.querySelector(".blend-initial");
    const vowel = panel.querySelector(".blend-vowel");
    if (initial.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const start = Number.parseFloat(initial.dataset.offset || 0);
      const gap = Math.max(0, vowel.getBoundingClientRect().left - initial.getBoundingClientRect().right);
      const animation = initial.animate(
        [{transform:`translateX(${start}px)`}, {transform:`translateX(${start + gap}px)`}],
        {duration:gap > 8 ? 260 : 80, easing:"ease-out", fill:"forwards"}
      );
      await animation.finished.catch(() => {});
    }
    if (!panel.isConnected) return;
    render("listen");
  }
  function bindDrag(tile, target) {
    let drag = null;
    let suppressClick = false;
    tile.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0) return;
      suppressClick = false;
      const from = tile.getBoundingClientRect(), to = target.getBoundingClientRect();
      drag = {id: event.pointerId, x: event.clientX, distance: to.left - from.right, moved: false};
      tile.setPointerCapture(event.pointerId);
    };
    tile.onpointermove = event => {
      if (!drag || drag.id !== event.pointerId) return;
      const delta = event.clientX - drag.x;
      if (Math.abs(delta) > 6) drag.moved = true;
      const offset = Math.max(0, Math.min(delta, drag.distance));
      tile.dataset.offset = offset;
      tile.style.transform = `translateX(${offset}px)`;
    };
    tile.onpointerup = event => {
      if (!drag || drag.id !== event.pointerId) return;
      const delta = event.clientX - drag.x;
      suppressClick = drag.moved || Math.abs(delta) > 6;
      const hit = delta >= Math.max(12, drag.distance - 6);
      drag = null;
      if (hit) join();
    };
    tile.onlostpointercapture = () => {
      drag = null;
      if (!joined) {
        tile.style.removeProperty("transform");
        delete tile.dataset.offset;
      }
    };
    tile.onclick = event => {
      if (suppressClick && event.detail !== 0) event.stopPropagation();
      suppressClick = false;
    };
  }
  panel.onclick = event => {
    const button = event.target.closest("[data-blend]");
    if (!button) return;
    switch (button.dataset.blend) {
      case "join": join(); break;
      case "listen": listen(); render("listen"); break;
      case "change":
        playId++;
        window.stopLessonClip?.();
        audioHint = "";
        round = (round + 1) % rounds.length;
        demonstrated = false;
        joined = false;
        render("join");
        break;
    }
  };
  render();
};
