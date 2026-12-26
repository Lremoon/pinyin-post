(() => {
  "use strict";

  // The dots mark syllable boundaries for the teaching animation only.
  // The reader keeps the spelling, capitals and apostrophes from each story.
  const compoundWords = `
    mào·zi chuī·jìn dì·di zhé·le zhǐ·chuán duō·le mǎ·yǐ àn·biān bēi·zi hé·zi
    dù·zi mèi·mei jiǎn·dà píng·zi shēng·yīn jiě·jie fàng·jìn dì·gěi yé·ye
    miàn·tuán róu·yuán yuè·liang mā·ma yǎo·le biàn·wān guò·qù shù·zhī
    yáng·guāng yú·gāng bān·dào shù·yīn ān·'ān dòu·zi kǒu·dài mō·le zěn·me
    dǐ·xia xiǎo·yǔ duān·lái zhǐ·yǒu nǎi·nai dài·le máo·jīn fā·dǒu shēn·shang tiǎn·le
  `.trim().split(/\s+/);
  const compounds = new Map(compoundWords.map(word => [word.replaceAll("·",""), word.split("·")]));
  const wordsAndPunctuation = /([\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*)([.,!?，。！？]*)/gu;
  const escape = text => text.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const instruction = "点拼音分音节，再点听读";

  window.storyWordText = function storyWordText(read, meaning) {
    const hanzi = Array.from(meaning).filter(c => /\p{Script=Han}/u.test(c));
    let offset = 0;
    let last = 0;
    const fragments = [];
    for (const match of read.matchAll(wordsAndPunctuation)) {
      const [,word,punctuation] = match;
      const key = word.toLowerCase().normalize("NFC").replaceAll("’","'");
      const syllables = compounds.get(key) || [key];
      const translation = hanzi.slice(offset, offset + syllables.length).join("");
      offset += syllables.length;
      let start = 0;
      const segments = syllables.map((syllable, index) => {
        const original = word.slice(start, start + syllable.length);
        start += syllable.length;
        return `<span class="story-syllable" style="--syllable-index:${index}">${escape(original)}</span>`;
      }).join("");
      const button = `<button type="button" class="story-word" data-pronunciation="${escape(key)}" data-hanzi="${escape(translation)}" aria-label="${escape(word)}">${segments}</button>`;
      fragments.push(escape(read.slice(last, match.index)), `<span class="story-word-unit">${button}${escape(punctuation)}</span>`);
      last = match.index + match[0].length;
    }
    fragments.push(escape(read.slice(last)));
    const interactive = offset === hanzi.length && offset > 0;
    return `<p class="pin" lang="zh-Latn-pinyin">${interactive ? fragments.join("") : escape(read)}</p><details class="story-translation"><summary>汉字</summary><p class="story-hanzi" lang="zh-Hans">${escape(meaning)}</p></details>` +
      (interactive ? `<small class="story-word-hint" role="status">${instruction}</small>` : "");
  };

  document.addEventListener("click", async event => {
    const button = event.target.closest(".story-word");
    if (!button) return;
    const words = button.closest(".story-words");
    const hint = words.querySelector(".story-word-hint");
    const playWord = button.dataset.step === "syllables";
    for (const other of words.querySelectorAll(".story-word[data-step]")) {
      other.removeAttribute("data-step");
    }
    if (playWord) {
      button.dataset.step = "whole";
      hint.textContent = `♪　${button.textContent}`;
      try {
        await window.playLessonClip("word-" + button.dataset.pronunciation);
      } catch {
        if (button.dataset.step === "whole" && button.isConnected) {
          hint.textContent = `请家长示范「${button.dataset.hanzi}」`;
        }
      }
    } else {
      // A word may still be loading when the child taps the next syllables.
      window.stopLessonClip();
      button.dataset.step = "syllables";
      const syllables = Array.from(button.children, part => part.textContent.replace(/^['’]/, ""));
      hint.textContent = `${syllables.join(" · ")}　再点听读`;
    }
  });
})();
