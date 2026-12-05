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
const labels = {cover:"封面",scene:"看图",mouth:"口形",stroke:"笔顺",tones:"四声",examples:"看图读音",reading:"指读",question:"说一说",match:"看口形，找字母",group:"一起复习",blend:"推卡拼音",send:"我来寄信",pictureQuiz:"看图选一选"};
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
  const writingKeys = review ? [...new Set([...keys,lesson.trace])] : keys;
  const pages = [[lesson.read,lesson.meaning],...(lesson.extraPages || [])];
  let page = 0, selected = 0, writingKey = lesson.trace, closed = false, closing = false, round = 0;
  let enlarged = null;
  let match = lesson.day === 4 ? window.newMouthMatch(keys.length) : null;
  let activeSteps = [];
  function deck() {
    if (reading) return ["cover", ...pages.map(() => "reading"), "question", "stroke"];
    if (review) return ["cover", "group", ...(lesson.day === 4 ? ["match"] : []), "stroke","reading","question"];
    if (application) {
      const steps = ["cover","reading"];
      if (lesson.day === 5) steps.push("pictureQuiz");
      if (lesson.day === 28) steps.push("send");
      return [...steps,"stroke","question"];
    }
    const steps = ["cover","scene","mouth"];
    if ([1,2].includes(lesson.day)) steps.push("pictureQuiz");
    if (lesson.day === 15) steps.push("blend");
    return [...steps,"stroke","tones","examples"];
  }
  function traceText() { return review ? writingKey : reading || application ? lesson.trace : keys[selected]; }
  function groupArt() {
    return keys.map(k=>`<span class="group-letter">${coverGlyph(k)}</span>`).join("");
  }
  function face(kind) {
    const key = keys[selected], normalized = bare(key);
    const entry = phonics[key] || phonics[normalized] || {};
    if (kind === "pictureQuiz") return '<div class="picture-quiz-slot"></div>';
    if (kind === "blend") return '<div class="blend-game"></div>';
    if (kind === "send") return '<div class="send-letter-game"></div>';
    if (kind === "cover") {
      const ink = reading ? `${options.bookArt ? window.coursePicture(options.bookArt,lesson.book) : ""}<span>${safe(lesson.book)}</span>` : keys.length > 1 ? groupArt() : coverGlyph(key);
      return `${drawing}${stamp}<span class="mail-seal ${reading?"book-seal":keys.length>1?"many-letters":""}">${ink}</span><span class="open-tag">${closed ? "再打开一次" : "打开信封"}</span>`;
    }
    if (kind === "group") return `<div class="group-row" aria-label="今天的复习卡">${keys.map((k,i)=>`<button class="group-card" data-mail="hear" data-index="${i}" aria-pressed="${i===selected}">${coverGlyph(k)}</button>`).join("")}</div><div class="group-mouth">${window.mouthDiagram(normalized,{child:true})}</div>`;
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
      return `<div class="mouth-slot">${window.mouthDiagram(normalized,{child:true})}</div>${media ? control("video","▷　看真人示范","on-paper") : ""}`;
    }
    if (kind === "stroke") {
      const film = window.makeStrokeAnimation(traceText());
      return `<div class="writing-film">${film}</div>${film ? `<div class="writing-controls">${control("write-stroke","▷　下一笔","main-control")}${control("replay","↻　从头再写")}</div>` : ""}`;
    }
    if (kind === "tones") {
      const vowelGrid = ["a","o","e","i","u","ü"].includes(normalized);
      const tones = fourTones(vowelGrid ? normalized : entry.base);
      return `<div class="tone-grid">${window.makeFourToneGrid(tones)}</div>`;
    }
    if (kind === "examples") {
      const examples = entry.examples || [];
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
      if (!reading) return `<div class="read-letter"><small>读一读</small><p lang="zh-Latn-pinyin">${safe(lesson.read)}</p></div>`;
      const n = page-1;
      const number = lesson.page+n;
      const [read,meaning] = pages[n];
      return `<div class="story-spread"><div class="story-words"><small>${safe(lesson.book)} · 第 ${number} 页</small>${window.storyWordText(read,meaning)}</div>${window.storyIllustration(options.storyArt[number-1],meaning)}</div>`;
    }
    return `<div class="read-letter"><p>${safe(lesson.question)}</p></div>`;
  }
  function render() {
    window.stopLessonClip?.();
    activeSteps=deck();
    const kind=activeSteps[page];
    const choices=review && kind==="stroke" ? writingKeys : keys;
    host.innerHTML = `<section class="mail-class ${page ? "letter-open":"letter-shut"}" aria-label="信封课堂">
      <div class="desk-head"><div><span class="lesson-kicker">第 ${Math.ceil(lesson.day/7)} 周　/　第 ${lesson.day} 课</span><h1>${safe(lesson.title)}</h1></div>
      <div class="desk-tools"><a class="mail-control" href="#weeks/${Math.ceil(lesson.day/7)}">课程表</a>${control("full","⛶　全屏")}</div></div>
      <div class="mail-center">
        ${choices.length>1 && page>0 && (!review || kind==="stroke") ? `<div class="review-keys" aria-label="选择拼音卡">${choices.map((k,i)=>`<button data-mail="select" data-index="${i}" aria-pressed="${review?k===writingKey:i===selected}">${safe(k)}</button>`).join("")}</div>` : ""}
        <div class="mail-holder">${page ? `<article class="letter-page" data-mail="${kind === "stroke" ? "write-stroke" : "next"}" aria-label="${labels[kind]}">
          <div class="paper-corner">${labels[kind]}</div><div class="paper-content ${kind}">${face(kind)}</div></article>` :
          `<button class="big-envelope" data-mail="next" aria-label="${closed?"再次打开信封":"打开信封"}">${face("cover")}</button>`}</div>
        <div class="mail-footer" aria-live="polite">${closed?`<strong>✓　今天学完了</strong>${lesson.day<112?`<a class="mail-control" href="#lesson/${lesson.day+1}">下一课</a>`:""}`:
        enlarged !== null ? `${control("overview","返回图卡")}${control("next-picture","看下一幅　›","main-control")}` :
        page ? `${control("prev","‹　上一步")}<span>${page} / ${activeSteps.length-1}　${labels[kind]}</span>${control("next",page===activeSteps.length-1 && (review || selected===keys.length-1)?"收起信封":"下一张　›","main-control")}` :
        ""}</div>
      </div></section>`;
    host.querySelector('[data-mail="full"]').textContent = document.fullscreenElement || host.classList.contains("screen-mode") ? "⛶　退出全屏":"⛶　全屏";
    if (kind === "blend") window.mountBlend(host.querySelector(".blend-game"), phonics.b.examples);
    if (kind === "send") window.mountSendLetter(host.querySelector(".send-letter-game"));
    if (kind === "pictureQuiz") window.mountPictureQuiz(host.querySelector(".picture-quiz-slot"), lesson);
    if(enlarged!==null && phonics[keys[selected]].examples.length===1)host.querySelector('[data-mail="next-picture"]').hidden=true;
  }
  function turnPicture(offset) {
    const count=phonics[keys[selected]].examples.length;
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
      page++;closed=false;render();
    } else if (!review && selected+1<keys.length) {
      selected++;page=1;render();
    } else {
      closing=true;
      const shell=host.querySelector(".mail-holder");
      shell.insertAdjacentHTML("afterbegin",`<div class="closing-envelope" aria-hidden="true">${drawing}${stamp}</div>`);
      shell.classList.add("folding");
      setTimeout(()=>{
        if (!shell.isConnected) return;
        if (match) match=window.newMouthMatch(keys.length,match);
        page=0;selected=0;round=0;writingKey=lesson.trace;closing=false;closed=true;complete();render();
      },window.matchMedia("(prefers-reduced-motion: reduce)").matches?10:850);
    }
  }
  host.onclick=async e => {
    const b=e.target.closest("[data-mail]");if(!b || closing || e.target.closest("a,summary,video"))return;
    if(e.target.closest(".story-illustration"))return;
    if(b.matches("article") && (["group","match","pictureQuiz","blend","send"].includes(activeSteps[page]) || (reading && activeSteps[page]==="reading")))return;
    switch(b.dataset.mail) {
    case "enlarge": enlarged=Number(b.dataset.index);render();host.querySelector('[data-mail="overview"]').focus({preventScroll:true});break;
    case "overview": backToCards();break;
    case "next-picture": turnPicture(1);host.querySelector('[data-mail="next-picture"]').focus({preventScroll:true});break;
    case "next": next();host.focus({preventScroll:true});break;
    case "prev": if(page>0){page--;render();}break;
    case "write-stroke": {
      const button = host.querySelector('button[data-mail="write-stroke"]');
      if (!button || button.hasAttribute("aria-disabled")) break;
      const stroke = host.querySelector(".pyp-stroke:not(.pyp-written)");
      button.setAttribute("aria-disabled","true");
      stroke.classList.add("pyp-written","pyp-writing");
      const animation = stroke.getAnimations?.()[0];
      if (animation) await animation.finished.catch(() => {});
      if (!stroke.isConnected) break;
      stroke.classList.remove("pyp-writing");
      if (host.querySelector(".pyp-stroke:not(.pyp-written)")) button.removeAttribute("aria-disabled");
      break;
    }
    case "replay": {
      const film=host.querySelector(".writing-film");
      film.innerHTML=window.makeStrokeAnimation(traceText());
      const button = host.querySelector('button[data-mail="write-stroke"]');
      button.removeAttribute("aria-disabled");
      button.focus({preventScroll:true});
      break;
    }
    case "video": {
      const media=window.mouthMedia?.(bare(keys[selected]));
      if (!media) break;
      const slot=host.querySelector(".mouth-slot");
      slot.innerHTML=`<video controls playsinline aria-label="${safe(media.sample || keys[selected])} 的真人示范"></video><small>大阪大学世界语言研究中心 · ${safe(media.sample || keys[selected])}</small>`;
      const video=slot.querySelector("video");
      video.onerror=()=>{slot.innerHTML=`<span>视频暂时未能载入。</span><a href="${safe(media.url)}" target="_blank" rel="noopener noreferrer">打开原版视频</a>`;};
      video.src=media.url;video.play().catch(()=>{});
      b.dataset.mail="diagram";b.textContent="看口形图";break;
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
    case "hear": selected=Number(b.dataset.index);render();break;
    case "select":
      enlarged=null;
      if(review) writingKey=writingKeys[Number(b.dataset.index)];
      else selected=Number(b.dataset.index);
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
      else if(page>0){page--;render();}
      host.focus({preventScroll:true});
    }
  };
  host.onfullscreenchange=()=>{const b=host.querySelector('[data-mail="full"]');if(b)b.textContent=document.fullscreenElement?"⛶　退出全屏":"⛶　全屏";};
  host.tabIndex=-1;
  const startPage = deck().indexOf(options.startAt);
  if (startPage >= 0) page=startPage;
  render();
};
})();
