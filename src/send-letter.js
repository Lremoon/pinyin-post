// Play with a real pencil and a piece of cloth. The recipient only sees the mailed word.
window.mountSendLetter = function mountSendLetter(panel, enter) {
  "use strict";
  const items = [
    {word:"bǐ", name:"笔", art:"post-items/0"},
    {word:"bù", name:"布", art:"post-items/1"}
  ];
  let wish;
  let stamp;
  let stampOrder;
  const picture = item => window.coursePicture(item.art,item.name);
  const card = item => window.makeLetterArt(item.word);

  function show(stage, focus = true) {
    let instruction, body;
    if (stage === "wish") {
      instruction = "想要哪件？";
      body = items.map((item, i) => `<button class="post-item" data-wish="${i}" aria-label="${item.name}">${picture(item)}</button>`).join("");
    } else if (stage === "stamp") {
      instruction = "寄给大人";
      body = stampOrder.map(i => `<button class="post-stamp" data-stamp="${i}" aria-label="寄出 ${items[i].word}">${card(items[i])}</button>`).join("");
    } else if (stage === "read") {
      instruction = "大人来拿";
      body = `<div class="post-message" lang="zh-Latn-pinyin">Ná ${items[stamp].word}.</div>
        <button class="mail-control" data-step="check">✓　拿好了</button>`;
    } else {
      instruction = wish === stamp ? "✓　寄对了" : "↻　再选一次";
      body = `<div class="post-compare"><figure>${picture(items[wish])}<figcaption>我想要的</figcaption></figure>
        <figure>${picture(items[stamp])}<figcaption>信里写的 · ${items[stamp].word}</figcaption></figure></div>
        <button class="mail-control main-control" data-step="${wish === stamp ? "wish" : "stamp"}">${wish === stamp ? "再寄一封" : "重新选拼音"}</button>`;
    }
    const cue={wish:"send",stamp:"sendCard",read:"sendCheck",check:wish===stamp?"success":"again"}[stage];
    panel.innerHTML = `<div class="send-guide"><button type="button" class="practice-icon" data-cue="${cue}" aria-label="听玩法">${window.practiceIcons.speaker}</button><p class="post-prompt" role="status">${instruction}</p></div><div class="post-cards post-${stage}">${body}</div>`;
    if (focus || enter) window.playLessonClip("cue-"+cue).catch(()=>{});
    if (focus) panel.querySelector(".post-cards button")?.focus({preventScroll:true});
  }
  panel.onclick = event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.cue) window.playLessonClip("cue-"+button.dataset.cue).catch(()=>{});
    else if (button.hasAttribute("data-wish")) {
      wish = Number(button.dataset.wish);
      stampOrder = Math.random() < 0.5 ? [0,1] : [1,0];
      show("stamp");
    } else if (button.hasAttribute("data-stamp")) {
      stamp = Number(button.dataset.stamp);
      show("read");
    } else {
      show(button.dataset.step);
    }
  };
  show("wish",false);
};
