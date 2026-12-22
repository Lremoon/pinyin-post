// Each practice page can be replayed without reading adult directions.
(() => {
  "use strict";
  const speaker = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 12h6l7-6v20l-7-6H4zm18-1q5 5 0 10m4-15q9 10 0 20" /></svg>';
  const help = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 11a6 6 0 1 1 10 4.5c-3 2.4-4 2-4 5m0 5v.2"/></svg>';
  const again = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 14a10.5 10.5 0 1 1 .7 7M6 5v9h9"/></svg>';
  const arrow = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 16h23m-9-9 9 9-9 9"/></svg>';
  const picture = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="5" width="26" height="22" rx="4"/><path d="m5 23 8-9 6 6 4-4 5 6"/><circle cx="22" cy="11" r="2"/></svg>';
  const hint = '<span class="tap-hand"><svg viewBox="0 0 44 50" aria-hidden="true"><g stroke="#904c2b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path fill="#ffda99" d="M14 42 4 28q-1-6 5-4l7 6V11a3.5 3.5 0 0 1 7 0v12q5-6 8 0 4-3 6 2 6-2 5 7l-3 10-4 5H18Z"/><path fill="none" d="m10 10-5-2m15-4V1m9 9 5-3"/></g></svg></span>';
  const safe = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const glyph = py => window.makeLetterArt(py) || safe(py);
  const icon = (action,label,svg,cls="") => `<button type="button" class="practice-icon ${cls}" data-practice="${action}" aria-label="${safe(label)}">${svg}</button>`;
  const button = (action,content,label,attrs="") =>
    `<button type="button" class="study-tile" data-practice="${action}" aria-label="${safe(label)}" ${attrs}>${content}</button>`;
  const speakerButton = (label="再听一次") => icon("hear",label,speaker,"practice-speak");
  const status = '<small role="status" class="practice-status"></small>';
  const part = text => `<span class="sound-part">${glyph(text)}</span>`;
  const parts = list => list.map(part).join('<span class="plus">+</span>');
  function mix(list) {
    const items = list.slice();
    for (let i=items.length-1; i>0; --i) {
      const j = Math.floor(Math.random()*(i+1));
      [items[i],items[j]] = [items[j],items[i]];
    }
    return items;
  }

  // A tap can interrupt a prompt, even between two clips.
  let playCount = 0;
  async function speak(panel, ...ids) {
    const id = ++playCount;
    const button = panel.querySelector(".practice-speak");
    button?.classList.add("playing");
    try {
      for (const clip of ids) {
        if (!panel.isConnected || id !== playCount) break;
        if (await window.playLessonClip(clip) === false) break;
      }
    } catch {
      const message = panel.querySelector("[role=status]");
      if (message && id === playCount && panel.isConnected) message.textContent = "请大人示范 " + ids.at(-1).replace(/^(py|ask)-/, "").replace(/^cue-.+$/, "");
    } finally {
      if (id === playCount) button?.classList.remove("playing");
    }
  }

  function draggable(initial, select) {
    initial.classList.add("draggable");
    initial.onpointerdown = event => {
      if (!event.isPrimary || event.button!==0) return;
      initial.setPointerCapture(event.pointerId);
      const origin = [event.clientX,event.clientY];
      initial.onpointermove = e => {
        initial.style.transform=`translate(${e.clientX-origin[0]}px,${e.clientY-origin[1]}px)`;
      };
      const release = () => {
        initial.style.transform="";
        initial.onpointermove=initial.onpointerup=initial.onpointercancel=null;
      };
      initial.onpointercancel = release;
      initial.onpointerup = e => {
        release();
        const hit = document.elementFromPoint(e.clientX,e.clientY)?.closest(".study-tile");
        if (hit && initial.closest(".practice-board").contains(hit)) select(Number(hit.dataset.practice.slice(5)));
        else if (Math.hypot(e.clientX-origin[0],e.clientY-origin[1])<8) select(0);
      };
    };
  }

  window.practiceIcons = {speaker, arrow, picture};
  window.mountPractice = function(panel, lesson, step, illustrations, memory, enter) {
    const pictureOf = sound => illustrations[sound] ? window.coursePicture(...illustrations[sound]) : "";
    const focus = action => panel.querySelector(`[data-practice="${action}"]`)?.focus({preventScroll:true});
    panel.classList.add("practice-board");
    const state = memory[step] ??= {};
    if (step === "blend") {
      const rows = lesson.blends;
      const first = rows[0];
      const sharedStart = rows.every(row => row.parts[0] === first.parts[0]);
      const sharedEnd = rows.every(row => row.parts.slice(1).join("") === first.parts.slice(1).join(""));
      state.seen ??= new Set();
      function draw() {
        const chosen = rows[state.index];
        const cards = rows.map((row,i) => {
          const text = sharedStart ? row.parts.slice(1) : sharedEnd ? row.parts.slice(0,1) : row.parts;
          const content = parts(text) + (state.seen.has(i) ? '<span class="tried">✓</span>' : "");
          return button(`pick-${i}`,content,text.join(" "),`aria-pressed="${i===state.index}"`);
        }).join("");
        const equation = chosen ? parts(chosen.parts) :
          sharedStart ? part(first.parts[0])+'<span class="plus">+</span><span class="empty-part">?</span>' :
          sharedEnd ? '<span class="empty-part">?</span><span class="plus">+</span>'+parts(first.parts.slice(1)) :
          '<span class="empty-part">?</span>';
        const answer = chosen ? `<span class="flow-arrow">${arrow}</span><span class="joined">${glyph(chosen.sound)}</span>` : "";
        const art = chosen && state.heard ? pictureOf(chosen.sound) : "";
        panel.innerHTML = `<div class="join-top">
          <div class="equation">${equation}${answer}</div>
          ${chosen ? `<span class="hear-spot">${speakerButton("听示范 "+chosen.sound)}${state.heard?"":hint}</span>` : ""}
          ${art ? `<span class="small-meaning">${art}</span>` : ""}
        </div>
        <div class="pick-rack" style="--count:${rows.length}">${cards}${!chosen?hint:""}</div>
        <div class="practice-foot">${icon("guide","听玩法",help)}${status}
          <span class="practice-dots">${rows.map((_,i)=>`<i class="${state.seen.has(i)?"seen":""}"></i>`).join("")}</span>
          ${icon("restart","重新拼",again)}
        </div>`;
        if (!chosen && sharedStart) draggable(panel.querySelector(".sound-part"),select);
      }
      function select(i) {
        window.stopLessonClip();
        state.index=i;
        state.heard=false;
        state.seen.add(i);
        draw();
        focus("hear");
      }
      draw();
      if (enter) speak(panel,"cue-choose");
      panel.onclick = event => {
        const action = event.target.closest("[data-practice]")?.dataset.practice;
        if (action?.startsWith("pick-")) select(Number(action.slice(5)));
        if (action==="hear") {
          state.heard=true;
          draw();
          focus("hear");
          const sound=rows[state.index].sound;
          if(sound==="me") speak(panel,"cue-light","py-me");
          else speak(panel,"py-"+sound);
        }
        if (action==="guide") speak(panel,"cue-choose");
        if (action==="restart") {
          window.stopLessonClip();
          state.index=undefined;
          state.seen.clear();
          draw();
          focus("pick-0");
        }
      };
      return;
    }

    if (step==="flip") {
      state.index ??= 0;
      function reveal() {
        const [front,back] = lesson.flips[state.index];
        const opened=state.open;
        panel.innerHTML = `<div class="flip-pair">
          ${button("front",glyph(front),front)}
          <span class="flow-arrow">${arrow}</span>
          ${button("back",opened?glyph(back):"?",opened?back:"翻开这张卡",`aria-expanded="${Boolean(opened)}"`)}
          ${opened ? `<span class="small-meaning">${pictureOf(back)}</span>` : hint}
        </div><div class="practice-foot">${speakerButton(opened?"听两遍":"再听一次")}${status}
        <div class="pick-rack flip-choice" style="--count:${lesson.flips.length}">${lesson.flips.map(([py],i)=>button(`flip-${i}`,glyph(py),py,`aria-pressed="${i===state.index}"`)).join("")}</div></div>`;
      }
      reveal();
      if (enter) speak(panel,"cue-flip","py-"+lesson.flips[state.index][0]);
      panel.onclick = event => {
        const action = event.target.closest("[data-practice]")?.dataset.practice;
        if (!action) return;
        if (action.startsWith("flip-")) {
          state.index=Number(action.slice(5));
          state.open=false;
          reveal();
          focus("back");
        }
        const [a,b]=lesson.flips[state.index];
        if (action==="back") {
          state.open=true;
          reveal();
          focus("back");
          speak(panel,"py-"+b);
        } else if (action==="hear" && state.open) speak(panel,"py-"+a,"py-"+b);
        else speak(panel,"py-"+a);
      };
      return;
    }

    const reading = step==="challenge";
    const pictures = step==="pictures";
    const warm = step==="warm";
    const regular = reading ? lesson.challenge.slice(1) : warm ? lesson.warm : lesson[step];
    const contrast = step==="listen" && lesson.transfer;
    const choices = () => state.contrast ? contrast : regular;
    const target = () => state.order[state.round];
    const prompt = () => reading ? "ask-"+lesson.challenge[0] : "py-"+target();
    function start() {
      const before = state.order?.[0];
      if (before && contrast) state.contrast=!state.contrast;
      const items=choices();
      state.order = reading ? [items[0]] : mix(items);
      if (!reading && before===state.order[0]) state.order.push(state.order.shift());
      if (warm) state.order=state.order.slice(0,1);
      state.round=0;
      nextRound();
    }
    function nextRound() {
      state.solved=false;
      state.options = mix([target(),...mix(choices().filter(py=>py!==target())).slice(0,2)]);
    }
    function paint() {
      const word = target();
      const final = state.round+1===state.order.length;
      const cue = pictures ? `<span class="quiz-model">${glyph(word)}</span>` : "";
      const longest = Math.max(...state.options.map(s=>s.length));
      const question = reading ? '<span class="question-bubble">?</span>' : "";
      const cards=state.options.map((option,index) => {
        const correct=state.solved && word===option;
        const content=pictures?pictureOf(option):reading?`<span>${safe(option)}</span>`:glyph(option);
        const label=pictures?illustrations[option][1]:option;
        return button("answer-"+index,content+(correct?'<span class="tried">✓</span>':""),label,
          `aria-pressed="${correct}" aria-disabled="${state.solved}"`);
      }).join("");
      panel.innerHTML=`<div class="quiz-head">${cue}${question}${speakerButton(pictures?"听提示":reading?"听问题":"听发音")}</div>
        <div class="pick-rack ${pictures?"image-options":reading?"read-options"+(longest>5?" wordy":""):"ear-options"}" style="--count:${state.options.length};--letters:${longest}">${cards}</div>
        <div class="practice-foot">
          ${icon("guide","听玩法",help)}${status}
          <span class="practice-dots">${state.order.map((_,i)=>`<i class="${i<state.round+Number(state.solved)?"seen":""}"></i>`).join("")}</span>
          ${state.solved && !final?icon("more","下一题",arrow,"next-round"):icon("restart",contrast && !state.contrast?"换一轮同声调的卡":"换一轮",again)}
        </div>`;
      if (state.solved) panel.querySelector("[role=status]").textContent=final?"✓":"";
    }
    function ask(guide) {
      if (pictures) speak(panel,"cue-pictures");
      else speak(panel,...(guide?[reading?"cue-question":"cue-listen"]:[]),prompt());
    }
    if (!state.order) start();
    paint();
    if (enter && !state.solved) ask(true);
    panel.onclick = event => {
      const node=event.target.closest("[data-practice]");
      if (!node) return;
      const action=node.dataset.practice;
      if (action==="guide") ask(true);
      if (action==="hear") speak(panel,prompt());
      if (action==="restart" || action==="more") {
        if (action==="restart") start();
        else {state.round++; nextRound();}
        paint();
        focus("hear");
        ask(false);
      }
      if (!action.startsWith("answer-") || state.solved) return;
      const answer = state.options[Number(action.slice(7))];
      if (answer!==target()) {
        node.classList.add("try-card");
        node.addEventListener("animationend",()=>node.classList.remove("try-card"),{once:true});
        panel.querySelector('[role="status"]').textContent="↻";
        if (pictures) speak(panel,"cue-again");
        else speak(panel,"cue-again",prompt());
        return;
      }
      state.solved=true;
      paint();
      if (reading) speak(panel,"cue-success");
      else speak(panel,prompt(),"cue-success");
      if (state.round+1<state.order.length) focus("more");
      else panel.closest(".mail-center").querySelector('[data-mail="next"]').focus({preventScroll:true});
    };
  };
})();
