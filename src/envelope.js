(function envelopes() {
"use strict";
const safe = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const accent = ["\u0304","\u0301","\u030c","\u0300"];
function bare(word) {
  return String(word).normalize("NFD").replace(/[\u0304\u0301\u030c\u0300]/g,"").normalize("NFC").toLowerCase();
}
function fourTones(base) {
  const chars = [...bare(base)];
  const vowel = chars.includes("a") ? chars.indexOf("a") : chars.includes("e") ? chars.indexOf("e") :
    chars.join("").includes("ou") ? chars.indexOf("o") : chars.map(c => "iouü".includes(c)).lastIndexOf(true);
  if (vowel < 0) return [];
  return accent.map(mark => chars.map((ch,i) => i === vowel ? (ch + mark).normalize("NFC") : ch).join(""));
}
const labels = {cover:"封面",scene:"看图",mouth:"口形",stroke:"笔顺",tones:"换声调",examples:"看图读音",reading:"指读",flip:"翻一翻",whole:"整张读",listen:"听音选卡",pictures:"读音找图",challenge:"听问选答",match:"看口形，找字母",group:"一起复习",blend:"换卡拼读",send:"我来寄信",pictureQuiz:"看图选一选"};
const bookIcon = '<svg aria-hidden="true" viewBox="0 0 110 85" stroke="#285d45" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M55 19Q35 6 8 12v57q25-7 47 5 22-12 47-5V12Q75 6 55 19v55" fill="#fffdf5"/><path d="M19 29q12-3 25 3m-25 11q12-3 25 3m22-14q13-6 25-3M66 46q13-6 25-3"/></svg>';
const drawing = `<svg viewBox="0 0 800 430" preserveAspectRatio="none" aria-hidden="true" class="mail-fold"><path d="M0 3 378 249Q400 264 422 249L800 3" fill="#f7cf71" stroke="#bf8c34" stroke-width="2.4"/><path d="m0 430 254-185m546 185L546 245" fill="none" stroke="#d4a348" stroke-width="2"/></svg>`;
const stamp = `<span class="postage" aria-hidden="true"><svg viewBox="0 0 60 60"><path fill="#d9e9d8" d="M3 3h54v54H3z"/><path d="M10 43q6-19 17-11l18-15-4 12 9-5q-9 21-28 16l-9 6z" fill="#286247"/><path d="m31 29 4-18 6 11" fill="#588969"/><circle cx="42" cy="22" r="1.5" fill="#ffefcb"/><circle cx="15" cy="15" r="5" fill="#e09946"/></svg></span>`;
function control(action,text,extra="") {
  return `<button type="button" class="mail-control ${extra}" data-mail="${action}">${text}</button>`;
}
function coverGlyph(value) {
  const art = window.makeLetterArt(value);
  if (!art) return safe(value);
  return /^[aeoumnrvwxs]+$/.test(value) ? art.replace(/viewBox="0 10 ([\d.]+) 108"/, 'viewBox="0 34 $1 64"') : art;
}
window.mountEnvelope = function mountEnvelope(host, lesson, phonics, complete, options = {}) {
  const reading = Boolean(lesson.book);
  const review = Boolean(lesson.envelopeReview?.length);
  const application = Boolean(lesson.envelopeSound);
  const keys = lesson.envelopeReview || lesson.envelopeTargets || [lesson.envelopeKey || lesson.trace];
  const writingKeys = window.writingModels(lesson);
  const pages = [[lesson.read,lesson.meaning],...(lesson.extraPages || [])];
  let page = 0, selected = 0, closed = false, closing = false, round = 0;
  let enlarged = null;
  let match = lesson.day === 4 ? window.newMouthMatch(keys.length) : null;
  let activeSteps = [];
  const practiceKinds = ["blend","flip","listen","pictures","challenge"];
  const memory = {};
  const paired = !review && keys.length>1;
  const mainKey = keys[0];
  const letters = ["a","o","e","i","u","ü"];
  let toneBase = Object.keys(lesson.toneRows || {})[0];

  // A second target is a whole syllable. Both cards share one set of activities.
  function deck() {
    const steps = ["cover"];
    if (reading) return [...steps, ...pages.map(() => "reading"), "challenge", "stroke"];
    if (review) steps.push("group");
    if (lesson.day===4) steps.push("match");
    if (!review && !application) steps.push("scene","mouth");
    if (lesson.flips) steps.push("flip");
    else if (paired) steps.push("whole");
    if (lesson.blends) steps.push("blend");
    if ([1,2,5].includes(lesson.day)) steps.push("pictureQuiz");
    if (!review && !application && (lesson.toneRows || letters.includes(mainKey) ||
        keys.some(key => phonics[key].examples.length===4))) steps.push("tones");
    if (!review && !application) steps.push("examples");
    if (lesson.listen) steps.push("listen");
    steps.push("stroke","reading");
    if (lesson.pictures) steps.push("pictures");
    if (lesson.challenge) steps.push("challenge");
    if (lesson.day===28) steps.push("send");
    return steps;
  }
  function play(id) {
    window.playLessonClip(id).catch(()=>{});
  }
  function examplesFor(key) {
    if (lesson.toneRows) return lesson.pictures.map(py=>{
      const [art,caption] = options.illustrations[py];
      return {py,art,caption,hz:""};
    });
    return phonics[key]?.examples || [];
  }
  function tonesFor(key) {
    if (toneBase) return lesson.toneRows[toneBase];
    if (letters.includes(key)) return fourTones(key);
    return phonics[key].examples.map(item=>item.py);
  }
  function toneCard(key) {
    const tabs = toneBase ? `<div class="tone-tabs">${Object.keys(lesson.toneRows).map(base =>
      `<button type="button" data-mail="tone-base" data-base="${base}" aria-pressed="${toneBase===base}">${coverGlyph(base)}</button>`).join("")}</div>` : "";
    const forms = tonesFor(key);
    const grid = forms.length === 4 ? window.makeFourToneGrid(forms,true) :
      forms.map(py=>`<button type="button" class="tone-single" data-mail="tone-hear" data-py="${safe(py)}">${coverGlyph(py)}</button>`).join("");
    return `${tabs}<div class="tone-grid">${grid}</div>`;
  }
  function wholeCard() {
    const key = keys[1];
    const syllable = lesson.listen?.find(py=>bare(py)===key) || phonics[key].examples[0].py;
    const art = options.illustrations[syllable];
    return `<div class="whole-row">
      <span class="whole-key">${coverGlyph(key)}</span>
      <span class="flow-arrow">${window.practiceIcons.arrow}</span>
      <button type="button" class="whole-key" data-mail="tone-hear" data-py="${safe(syllable)}">${coverGlyph(syllable)}</button>
      ${art?`<span class="small-meaning">${window.coursePicture(...art)}</span>`:""}</div>
      <button type="button" class="practice-icon practice-speak" data-mail="tone-hear" data-py="${safe(syllable)}" aria-label="听 ${safe(syllable)}">${window.practiceIcons.speaker}</button>`;
  }
  function groupArt() {
    return keys.map(k=>`<span class="group-letter">${coverGlyph(k)}</span>`).join("");
  }
  function face(kind) {
    const key = keys[selected], normalized = bare(key);
    const entry = phonics[key] || phonics[normalized] || {};
    if (kind === "pictureQuiz") return '<div class="picture-quiz-slot"></div>';
    if (practiceKinds.includes(kind)) return '<div class="practice-slot"></div>';
    if (kind === "whole") return wholeCard();
    if (kind === "send") return '<div class="send-letter-game"></div>';
    if (kind === "cover") {
      const ink = reading ? `${options.bookArt ? window.coursePicture(options.bookArt,lesson.book) : bookIcon}<span>${safe(lesson.book)}</span>` : keys.length > 1 ? groupArt() : coverGlyph(key);
      return `${drawing}${stamp}<span class="mail-seal ${reading?"book-seal":keys.length>1?"many-letters":""}">${ink}</span><span class="open-tag">${closed ? "再打开一次" : "打开信封"}</span>`;
    }
    if (kind === "group") {
      const sample=lesson.reviewSamples[selected];
      // A syllable like bā is an example, never the sound of the bare initial b.
      const example=bare(sample)!==key?`<button type="button" class="group-sample" data-mail="tone-hear" data-py="${safe(sample)}" aria-label="听例音 ${safe(sample)}">${window.practiceIcons.speaker}${coverGlyph(sample)}</button>`:"";
      return `<div class="group-row" aria-label="今天的复习卡">${keys.map((k,i)=>`<button class="group-card" data-mail="hear" data-index="${i}" aria-pressed="${i===selected}">${coverGlyph(k)}</button>`).join("")}</div>
        <div class="group-mouth">${window.mouthDiagram(normalized,{child:true})}</div>${example}`;
    }
    if (kind === "match") {
      if (round === keys.length) return `<div class="match-win">✓</div><div class="group-row solved">${groupArt()}</div>${control("match-again","↻　再玩一次")}`;
      return `<div class="group-mouth">${window.mouthDiagram(keys[match.questions[round]],{child:true})}</div><div class="group-row">${match.cards.map(i=>`<button data-mail="guess" data-index="${i}" class="group-card" aria-label="${safe(keys[i])}">${coverGlyph(keys[i])}</button>`).join("")}</div><div class="match-status" role="status">${round+1} / ${keys.length}</div>`;
    }
    if (kind === "scene") {
      const illustration = window.scenePicture(normalized);
      const info = window.sceneInfo?.(normalized);
      return `<div class="scene-slot">${illustration}</div><div class="chant">${safe(entry.chant || info?.caption || key)}</div>`;
    }
    if (kind === "mouth") {
      const media = window.mouthMedia?.(normalized);
      return `<div class="mouth-slot${media?" playable":""}">${window.mouthDiagram(normalized,{child:true})}</div>${media ? control("video","▶　看真人示范","on-paper main-control") : ""}`;
    }
    if (kind === "stroke") return '<div class="stroke-player"></div>';
    if (kind === "tones") return toneCard(key);
    if (kind === "examples") {
      const examples = examplesFor(key);
      if (enlarged !== null) {
        const item=examples[enlarged];
        return `<div class="example-focus"><div class="focus-picture">${window.coursePicture(item.art,item.caption)}</div>
        <div class="focus-word"><span class="example-sound">${coverGlyph(item.py)}</span><strong>${safe(item.hz)}</strong></div><small>${safe(item.caption)}</small></div>`;
      }
      return `<div class="example-grid" style="--cards:${Math.max(1,examples.length)}">${examples.map((item,i) =>
        `<div class="tone-example"><button class="example-art" data-mail="enlarge" data-index="${i}" aria-label="放大看：${safe(item.caption)}">${window.coursePicture(item.art,item.caption)}<svg class="magnify-mark" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6m-11-14v6m-3-3h6"/></svg></button>
        <div class="word-pair"><span lang="zh-Latn-pinyin" class="example-sound">${coverGlyph(item.py)}</span><strong>${safe(item.hz)}</strong></div><small>${safe(item.caption)}</small></div>`).join("")}</div>`;
    }
    if (kind === "reading") {
      if (!reading) return `<div class="read-letter"><small>读一读</small><p lang="zh-Latn-pinyin">${window.markToneLists(safe(lesson.read))}</p></div>`;
      const n = page-activeSteps.indexOf("reading");
      const number = lesson.page+n;
      const [read,meaning] = pages[n];
      return `<div class="story-spread"><div class="story-words"><small>${safe(lesson.book)} · 第 ${number} 页</small>${window.storyWordText(read,meaning)}</div>${window.storyIllustration(options.storyArt[number-1],meaning)}</div>`;
    }
    throw new Error("Unknown lesson card: " + kind);
  }
  function render(enter=false) {
    window.stopLessonClip?.();
    host.querySelector("video")?.pause();
    activeSteps=deck();
    const kind=activeSteps[page];
    const passive = kind==="scene" || (kind==="reading" && !reading);
    options.onPage?.(page);
    host.innerHTML = `<section class="mail-class ${page ? "letter-open":"letter-shut"}" aria-label="信封课堂">
      <div class="desk-head"><div><span class="lesson-kicker"><span class="kicker-week">第 ${Math.ceil(lesson.day/7)} 周　/　</span>第 ${lesson.day} 课</span>${window.courseMedia?'<span class="media-busy" role="status">正在加载…</span><button type="button" data-retry-media aria-label="重新加载本课的图和声音">↻ 重试</button>':""}<h1>${safe(lesson.title)}</h1></div>
      <div class="desk-tools">${options.reviewing?'<a class="mail-control" href="#today">回原课</a>':`<a class="mail-control" href="#weeks/${Math.ceil(lesson.day/7)}">课程表</a>`}${control("full","⛶　全屏")}</div></div>
      <div class="mail-center">
        ${paired && ["scene","mouth","tones","examples"].includes(kind) ? `<div class="review-keys" aria-label="选择拼音卡">${keys.map((k,i)=>`<button data-mail="select" data-index="${i}" aria-pressed="${i===selected}">${coverGlyph(k)}</button>`).join("")}</div>` : ""}
        <div class="mail-holder">${page ? `<article class="letter-page"${passive ? ' data-mail="next"' : ""} aria-label="${labels[kind]}">
          <div class="paper-corner">${labels[kind]}</div><div class="paper-content ${kind}">${face(kind)}</div></article>` :
          `<button class="big-envelope" data-mail="next" aria-label="${closed?"再次打开信封":"打开信封"}">${face("cover")}</button>`}</div>
        <div class="mail-footer" aria-live="polite">${closed && options.reviewing?'<strong>✓　复习完成</strong><a class="mail-control" href="#reviews">再选一课</a>':
        closed?`<strong>✓　今天学完了</strong>${lesson.day<112?`<a class="mail-control" href="#lesson/${lesson.day+1}">下一课</a>`:""}`:
        enlarged !== null ? `${control("overview","返回图卡")}${control("next-picture","看下一幅　›","main-control")}` :
        page ? `${control("prev","‹　上一步")}<span>${page} / ${activeSteps.length-1}　${labels[kind]}</span>${control("next",page===activeSteps.length-1?"✓　收信":"下一张　›","main-control")}` :
        ""}</div>
      </div></section>`;
    host.querySelector('[data-mail="full"]').textContent = document.fullscreenElement || host.classList.contains("screen-mode") ? "⛶　退出全屏":"⛶　全屏";
    if (practiceKinds.includes(kind)) {
      window.mountPractice(host.querySelector(".practice-slot"), lesson, kind, options.illustrations, memory, enter);
    }
    if (enter) {
      const cue={reading:reading?"story":"read",tones:"tone",stroke:"mark",mouth:"mouth",match:"match",examples:"tone"}[kind];
      if (cue) play("cue-"+cue);
      if (kind==="whole") play("py-"+host.querySelector("[data-py]").dataset.py);
      if (kind==="scene" && letters.includes(keys[selected])) play("py-"+keys[selected]);
    }
    if (kind === "send") window.mountSendLetter(host.querySelector(".send-letter-game"), enter);
    if (kind === "pictureQuiz") {
      window.mountPictureQuiz(host.querySelector(".picture-quiz-slot"), lesson);
      if (enter) host.querySelector("[data-picture-play]").click();
    }
    if (kind === "stroke") {
      const initial = lesson.envelopeTargets && selected > 0 ? keys[selected] : writingKeys[0];
      window.mountStrokePlayer(host.querySelector(".stroke-player"), writingKeys, initial);
    }
    if (enlarged!==null) {
      const cards=examplesFor(keys[selected]);
      if (cards.length===1) host.querySelector('[data-mail="next-picture"]').hidden=true;
      play("py-"+cards[enlarged].py);
    }
  }
  function turnPicture(offset) {
    const count=examplesFor(keys[selected]).length;
    enlarged=(enlarged+offset+count)%count;render();
  }
  function backToCards() {
    const index=enlarged;enlarged=null;render();
    host.querySelector(`[data-mail="enlarge"][data-index="${index}"]`)?.focus({preventScroll:true});
  }
  function next() {
    if (closing) return;
    if (enlarged!==null) {backToCards();return;}
    if (page < activeSteps.length-1) {
      page++;closed=false;render(true);
    } else {
      closing=true;
      window.stopLessonClip();
      const shell=host.querySelector(".mail-holder");
      shell.insertAdjacentHTML("afterbegin",`<div class="closing-envelope" aria-hidden="true">${drawing}${stamp}</div>`);
      shell.classList.add("folding");
      setTimeout(()=>{
        if (!shell.isConnected) return;
        if (match) match=window.newMouthMatch(keys.length,match);
        for (const kind of practiceKinds) delete memory[kind];
        toneBase=Object.keys(lesson.toneRows || {})[0];
        page=0;selected=0;round=0;closing=false;closed=true;complete();render();
      },window.matchMedia("(prefers-reduced-motion: reduce)").matches?10:850);
    }
  }
  host.onclick=async e => {
    if(closing || e.target.closest("a,summary,video,.story-illustration"))return;
    const b=e.target.closest("[data-mail]") ||
      (e.target.closest(".mouth-slot.playable") && host.querySelector('[data-mail="video"]'));
    if(!b)return;
    switch(b.dataset.mail) {
    case "enlarge": enlarged=Number(b.dataset.index);render();host.querySelector('[data-mail="overview"]').focus({preventScroll:true});break;
    case "overview": backToCards();break;
    case "next-picture": turnPicture(1);host.querySelector('[data-mail="next-picture"]').focus({preventScroll:true});break;
    case "next": next();host.focus({preventScroll:true});break;
    case "prev": if(page>0){page--;render(true);}break;
    case "video": {
      const media=window.mouthMedia?.(bare(keys[selected]));
      if (!media) break;
      window.stopLessonClip();
      const slot=host.querySelector(".mouth-slot");
      // The catalogue files for i, u and ü are named yi, wu and yu. Show
      // only the vowel the child is learning until the spelling lessons.
      const sample=letters.includes(keys[selected])?keys[selected]:media.sample || keys[selected];
      slot.classList.remove("playable");
      slot.innerHTML=`<video controls playsinline aria-label="${safe(sample)} 的真人示范"></video><small role="status">正在加载真人示范…</small>`;
      const video=slot.querySelector("video");
      const status=slot.querySelector("small");
      video.oncanplay=()=>{status.textContent=`大阪大学世界语言研究中心 · ${sample}`;};
      video.onerror=()=>{
        slot.innerHTML=`<span role="status">视频需要联网，暂时未能载入。</span>${control("video","↻　再试一次")}<a href="${safe(media.url)}" target="_blank" rel="noopener noreferrer">打开原版视频</a>`;
      };
      video.src=media.url;video.play().catch(()=>{});
      const toggle=host.querySelector(".mouth .on-paper");
      toggle.dataset.mail="diagram";toggle.textContent="看口形图";break;
    }
    case "diagram": render();break;
    case "match-again":
      match=window.newMouthMatch(keys.length,match);round=0;render();
      host.querySelector('[data-mail="guess"]').focus({preventScroll:true});break;
    case "guess":
      if (Number(b.dataset.index)===match.questions[round]) {
        round++;render();
        host.querySelector('[data-mail="guess"],[data-mail="match-again"]').focus({preventScroll:true});
      }
      else { b.classList.add("try-again");host.querySelector(".match-status").textContent="再看看嘴形"; }
      break;
    case "tone-base": toneBase=b.dataset.base;render();host.querySelector('[data-base="'+toneBase+'"]').focus({preventScroll:true});break;
    case "tone-hear":
      for (const el of host.querySelectorAll('[data-mail="tone-hear"]')) el.classList.toggle("sounding",el===b);
      play("py-"+b.dataset.py);break;
    case "hear": {
      selected=Number(b.dataset.index);
      render();
      const key=keys[selected];
      const sample=lesson.reviewSamples[selected];
      if (bare(sample)===key) play("py-"+sample);
      break;
    }
    case "select":
      enlarged=null;
      selected=Number(b.dataset.index);
      render();break;
    case "full":
      if(document.fullscreenElement) await document.exitFullscreen().catch(()=>{});
      else if(host.classList.contains("screen-mode"))host.classList.remove("screen-mode");
      else {
        try {if(!host.requestFullscreen)throw Error();await host.requestFullscreen();}
        catch{host.classList.add("screen-mode");}
      }
      b.textContent=document.fullscreenElement||host.classList.contains("screen-mode")?"⛶　退出全屏":"⛶　全屏";break;
    }
  };
  host.onkeydown=e=>{
    if(e.target.closest("video"))return;
    if (e.target.matches('g[data-mail="tone-hear"]') && ["Enter"," "].includes(e.key)) {
      e.preventDefault();
      e.target.dispatchEvent(new MouseEvent("click",{bubbles:true}));
      return;
    }
    if(enlarged!==null && ["Escape","ArrowRight","ArrowLeft"].includes(e.key)){
      e.preventDefault();
      if(e.key==="Escape")backToCards();
      else {turnPicture(e.key==="ArrowRight"?1:-1);host.focus({preventScroll:true});}
      return;
    }
    if(e.key==="Escape" && host.classList.contains("screen-mode")){host.classList.remove("screen-mode");render();return;}
    if(e.key==="ArrowRight" || e.key==="ArrowLeft"){
      e.preventDefault();if(closing)return;
      if(e.key==="ArrowRight")next();
      else if(page>0){page--;render(true);}
      host.focus({preventScroll:true});
    }
  };
  host.onfullscreenchange=()=>{const b=host.querySelector('[data-mail="full"]');if(b)b.textContent=document.fullscreenElement?"⛶　退出全屏":"⛶　全屏";};
  host.tabIndex=-1;
  const startPage = deck().indexOf(options.startAt);
  if (startPage >= 0) page=startPage;
  else if (Number.isInteger(options.resume) && options.resume>0 && options.resume<deck().length) page=options.resume;
  render();
};
})();
