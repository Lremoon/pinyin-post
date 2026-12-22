/* Original monoline handwriting models. Coordinates are shared with the four
   guide lines at 10, 47, 84, 121. Each path is one continuous pen stroke. */
(() => {
  "use strict";

  const leftBowl = "M30 54 C24 44 11 45 6 55 C1 65 4 79 12 83 C19 86 26 82 30 76";
  const rightBowl = "M5 55 C12 45 23 45 29 53 C36 63 33 77 25 82 C18 86 10 83 5 77";
  const shoulder = "M5 62 C8 53 14 47 21 47 C28 47 31 52 31 60 V84";
  const highStem = "M5 19 V84";
  const midStem = "M5 47 V84";

  // The advance is the full horizontal extent, including small side bearings.
  const letters = {
    a: [37, [leftBowl, "M30 47 V76 Q30 84 35 84"], "先写左半圆，再沿右边向下，收笔时轻轻向右弯。"],
    o: [35, ["M10 50 C2 57 2 74 9 81 C15 87 25 85 30 76 C35 66 32 53 25 49 C20 46 14 46 10 50 Z"], "从左上方落笔，向左下绕一圈，回到起点。"],
    e: [35, ["M5 65 H31 C31 54 26 47 18 47 C8 47 4 56 4 66 C4 77 10 84 19 84 Q26 84 31 78"], "从中格中间向右横写，再向上、向左绕回来，一笔写完。"],
    i: [14, ["M7 47 V84"], "先在中格写短竖。"],
    u: [36, ["M5 47 V70 C5 80 9 84 15 84 C21 84 27 79 30 74", "M30 47 V84"], "先竖着向下写，底部向右弯，再写右边的短竖。"],
    b: [36, [highStem, rightBowl], "左边的竖从上格落到中格底，再贴着竖写右半圆。"],
    p: [36, ["M5 47 V112", rightBowl], "左边一竖伸进下格，右半圆留在中格。"],
    m: [57, [midStem, "M5 62 C9 51 14 47 20 47 C26 47 28 52 28 60 V84", "M28 62 C32 51 37 47 43 47 C49 47 52 52 52 60 V84"], "先写一竖，再从竖旁分别写出两道拱门。"],
    f: [28, ["M25 21 C15 15 10 22 10 35 V84", "M2 47 H23"], "先写上面带弯的长竖，再在第二线处写短横。"],
    d: [35, [leftBowl, "M30 19 V84"], "先在中格写左半圆，再从上格写右边的长竖。"],
    t: [28, ["M10 24 V71 C10 80 14 84 20 84 Q23 84 26 82", "M2 47 H23"], "先写长竖，底部向右弯，再在第二线处写短横。"],
    n: [36, [midStem, shoulder], "先写左竖，再写右边的拱门。"],
    l: [13, ["M6 19 V84"], "从上格起笔，一直往下写到中格底。"],
    g: [36, [leftBowl, "M30 47 V97 C30 111 21 116 12 110 Q8 108 6 104"], "先写左半圆，再从右边向下伸进下格，向左弯收笔。"],
    k: [34, [highStem, "M29 47 L7 66 L31 84"], "先写长竖，第二笔从右上向左斜，再折向右下。"],
    h: [36, [highStem, shoulder], "先写长竖，再在中格写一道拱门。"],
    j: [23, ["M16 47 V98 C16 110 11 115 3 110"], "先写一竖，伸进下格时向左弯，再在上格点一点。"],
    q: [35, [leftBowl, "M30 47 V112"], "先写中格里的左半圆，再写右边伸进下格的竖。"],
    x: [34, ["M4 47 L30 84", "M30 47 L4 84"], "先从左上斜到右下，再从右上斜到左下。"],
    z: [35, ["M4 47 H31 L4 84 H31"], "先向右，再斜向左下，最后向右，一笔连起来。"],
    c: [34, ["M30 53 C23 44 12 45 6 55 C1 64 3 77 10 82 C17 87 25 84 31 78"], "从右上方开始，向左绕一弯，在右下方收笔。"],
    s: [33, ["M29 52 C22 45 11 45 6 52 C0 62 13 64 21 68 C30 72 32 78 25 82 C18 86 9 84 4 79"], "从右上往左弯，再转向右下，最后往左收笔。"],
    r: [27, [midStem, "M5 64 C9 53 15 45 24 48"], "先写中格里的竖，再从竖旁向右上方弯。"],
    y: [36, ["M4 47 L18 84", "M32 47 L8 112"], "先从左上斜到中格底，再从右上斜向左下，伸进下格。"],
    w: [51, ["M3 47 L14 84 L25 47", "M25 47 L36 84 L47 47"], "先向右下、右上写第一个折角，再接上第二个。"]
  };

  const tones = {
    "\u0304": "M-9 0 H9",
    "\u0301": "M-8 4 L8 -4",
    "\u030c": "M-9 -4 L0 4 L9 -4",
    "\u0300": "M-8 -4 L8 4"
  };
  const bareTones = {
    "ˉ": "\u0304", "¯": "\u0304", "—": "\u0304", "─": "\u0304", "－": "\u0304", "-": "\u0304",
    "ˊ": "\u0301", "´": "\u0301", "/": "\u0301", "／": "\u0301",
    "ˇ": "\u030c", "∨": "\u030c", "v": "\u030c",
    "ˋ": "\u0300", "`": "\u0300", "＼": "\u0300", "\\": "\u0300"
  };
  const toneMovements = {
    "\u0304": "一声，从左往右平平地写。",
    "\u0301": "二声，从左下斜向右上。",
    "\u030c": "三声，从左上斜到低处，再折向右上。",
    "\u0300": "四声，从左上斜向右下。"
  };
  const standaloneTone = text => Object.hasOwn(bareTones, text) ? bareTones[text] : (Object.hasOwn(tones, text) ? text : "");
  function splitLetters(text) {
    const groups = [];
    for (const char of text.toLowerCase().replaceAll("ɑ", "a").replaceAll("ɡ", "g").normalize("NFD")) {
      if (Object.hasOwn(letters, char)) groups.push({ base: char, diaeresis: false, tone: "" });
      else if (groups.length && char === "\u0308") groups[groups.length - 1].diaeresis = true;
      else if (groups.length && Object.hasOwn(tones, char)) groups[groups.length - 1].tone = char;
    }
    return groups;
  }
  const strokeNames = {
    a: ["左半圆", "竖右弯"], o: ["绕写圆圈"], e: ["横接左半圆"],
    i: ["短竖"], u: ["竖右弯", "短竖"], b: ["长竖", "右半圆"], p: ["长竖", "右半圆"],
    m: ["短竖", "第一道拱", "第二道拱"], f: ["左弯竖", "短横"], d: ["左半圆", "长竖"],
    t: ["竖右弯", "短横"], n: ["短竖", "右弯竖"], l: ["长竖"], g: ["左半圆", "竖左弯"],
    k: ["长竖", "左斜接右斜"], h: ["长竖", "右弯竖"], j: ["竖左弯"], q: ["左半圆", "长竖"],
    x: ["右斜", "左斜"], z: ["横接斜折横"], c: ["左半圆"], s: ["连写两弯"],
    r: ["短竖", "右上弯"], y: ["右斜", "左斜"], w: ["第一个折角", "第二个折角"]
  };
  function toneStroke(key, x, y, scale = 1) {
    return { d: tones[key], x, y, scale, label: toneMovements[key].slice(0, 2) + "调号", isTone: true };
  }
  function letterStrokes(letter, x) {
    const [width, strokes] = letters[letter.base];
    const parts = strokes.map((d, i) => ({ d, x, y: 0, label: strokeNames[letter.base][i] }));
    if (letter.base === "j") parts.push({ x: x + 16, y: 33, dot: true, label: "点" });
    if (letter.base === "i" && !letter.tone) parts.push({ x: x + 7, y: 33, dot: true, label: "点" });
    if (letter.diaeresis) {
      parts.push({ x: x + 10, y: 36, dot: true, label: "左点" }, { x: x + 25, y: 36, dot: true, label: "右点" });
    }
    if (letter.tone) parts.push(toneStroke(letter.tone, x + width / 2, letter.diaeresis ? 21 : 32));
    return parts;
  }
  function drawStroke(stroke, attributes = "") {
    if (stroke.dot) return `<circle transform="translate(${stroke.x} ${stroke.y})" cx="0" cy="0" r="2.45" fill="currentColor" stroke="none" ${attributes}/>`;
    return `<path transform="translate(${stroke.x} ${stroke.y}) scale(${stroke.scale || 1})" d="${stroke.d}" ${attributes}/>`;
  }
  const gap = 7;
  function layoutText(input) {
    const text = String(input ?? "").trim();
    const isolated = standaloneTone(text);
    const groups = isolated ? [] : splitLetters(text);
    const runWidth = isolated ? 44 : Math.max(0, groups.reduce((length, letter) => length + letters[letter.base][0] + gap, -gap));
    // Use only normalized supported characters in accessible names.
    const normalized = groups.map(letter =>
      (letter.base + (letter.diaeresis ? "\u0308" : "") + letter.tone).normalize("NFC")).join("");
    const label = isolated ? toneMovements[isolated].slice(0, 2) : normalized;
    return { text, isolated, groups, runWidth, label };
  }
  function runStrokes({ isolated, groups, runWidth }, start) {
    if (isolated) return [toneStroke(isolated, start + runWidth / 2, 63, 2.2)];
    let cursor = start;
    const parts = groups.flatMap(letter => {
      const components = letterStrokes(letter, cursor);
      cursor += letters[letter.base][0] + gap;
      return components;
    });
    // Finish writing the initial and final before adding the syllable's tone.
    return [...parts.filter(part => !part.isTone), ...parts.filter(part => part.isTone)];
  }
  function drawRun(layout, start) {
    return runStrokes(layout, start).map(stroke => drawStroke(stroke, stroke.isTone ? 'class="tone-mark"' : "")).join("");
  }
  function gridLines(width) {
    return [10, 47, 84, 121].map(y =>
      `<line x1="1" y1="${y}" x2="${width - 1}" y2="${y}" stroke="${y === 84 ? "#91a9a0" : "#bdcdc6"}" stroke-width="${y === 84 ? 1.2 : 1}"/>`).join("");
  }
  function makeCopybook(input) {
    const layout = layoutText(input);
    const { runWidth, label } = layout;
    const width = Math.max(238, 2 * (runWidth + 28));
    const glyphs = drawRun(layout, width / 4 - runWidth / 2);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 131" width="100%" role="img" aria-label="${label} 四线格描写，右侧留给自己写"><g>${gridLines(width)}</g><g color="#9db3a9" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.8">${glyphs}</g></svg>`;
  }
  function makeLetterArt(input) {
    const layout = layoutText(input);
    const canonical = layout.text.toLowerCase().replaceAll("ɑ", "a").replaceAll("ɡ", "g").normalize("NFC");
    // For multiple words, punctuation or other labels the caller can use its
    // regular text renderer. Never silently collapse their word boundaries.
    if (!canonical || (!layout.isolated && canonical !== layout.label)) return "";
    const width = layout.runWidth + 8;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 10 ${width} 108" width="${(width / 72).toFixed(2)}em" height="1.5em" role="img" aria-label="${layout.label}"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="4.8">${drawRun(layout, 4)}</g></svg>`;
  }

  // A string models one spelling. For a word with known syllable boundaries,
  // pass e.g. ["píng", "guǒ"] to finish the tone after each syllable. The
  // written word stays joined. Spaces and separating apostrophes are retained.
  function writingSequence(input) {
    const pieces = Array.isArray(input) ? input : String(input ?? "").trim().split(/(\s+|['’])/u);
    const strokes = [];
    let label = "";
    let cursor = 0;
    for (const piece of pieces) {
      if (!piece) continue;
      if (typeof piece !== "string") return null;
      if (/^\s+$/.test(piece)) {
        cursor += 14;
        label += " ";
        continue;
      }
      if (piece === "'" || piece === "’") {
        strokes.push({ d: "M7 27 L4 33", x: cursor, y: 0, label: "隔音符号" });
        cursor += 12;
        label += "’";
        continue;
      }
      const layout = layoutText(piece);
      const canonical = piece.toLowerCase().replaceAll("ɑ", "a").replaceAll("ɡ", "g").normalize("NFC");
      if (!layout.isolated && canonical !== layout.label) return null;
      strokes.push(...runStrokes(layout, cursor));
      cursor += layout.runWidth + gap;
      label += layout.label;
    }
    if (!strokes.length) return null;
    return { strokes, label, width: cursor - gap };
  }

  const inkColors = ["#a63536", "#245d91", "#197152", "#9a5916", "#734897", "#006c77", "#a54522", "#943967"];
  function inkColor(index) {
    if (index < inkColors.length) return inkColors[index];
    return `hsl(${(index * 137.508 % 360).toFixed(2)}, 59%, 33%)`;
  }
  const strokeGroup = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';
  function makeStrokeAnimation(input) {
    const run = writingSequence(input);
    if (!run) return "";
    const width = Math.max(154, run.width + 36);
    const start = (width - run.width) / 2;
    const count = run.strokes.length;
    const paths = run.strokes.map((stroke, index) =>
      drawStroke(stroke, `class="pyp-stroke" data-stroke-name="${stroke.label}" color="${inkColor(index)}"`));
    const summary = run.strokes.map((stroke, i) => `第${i + 1}笔${stroke.label}`).join("，");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 131" width="100%" role="img" aria-label="${run.label} 的四线格笔顺，共${count}笔。${summary}。">${gridLines(width)}<g transform="translate(${start} 0)" ${strokeGroup} stroke-width="3.5">${paths.join("")}</g></svg>`;
  }
  function makeToneGrid(input) {
    const run = writingSequence(input);
    if (!run) return "";
    const width = Math.max(70, run.width + 22);
    const glyphs = run.strokes.map(stroke => drawStroke(stroke)).join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 131" width="100%" role="img" aria-label="${run.label} 四线三格范字">${gridLines(width)}<g transform="translate(${(width - run.width) / 2} 0)" color="#2a574c" ${strokeGroup} stroke-width="3.5">${glyphs}</g></svg>`;
  }
  function makeFourToneGrid(forms, interactive=false) {
    if (!Array.isArray(forms) || forms.length !== 4) return "";
    const layouts = forms.map(writingSequence);
    if (layouts.some(run => !run)) return "";
    const cellWidth = Math.max(70, ...layouts.map(run => run.width + 20));
    const columns = cellWidth > 120 ? 2 : 4;
    const gutter = 8;
    const width = columns * cellWidth + (columns - 1) * gutter;
    const height = 150 * (4 / columns);
    const names = ["一声", "二声", "三声", "四声"];
    const cells = layouts.map((run, i) => {
      const x = (i % columns) * (cellWidth + gutter);
      const y = Math.floor(i / columns) * 150;
      const glyphs = run.strokes.map(stroke =>
        drawStroke(stroke, stroke.isTone ? 'color="#a63536"' : "")).join("");
      const attrs = interactive ? ` role="button" tabindex="0" aria-label="听 ${run.label}" data-mail="tone-hear" data-py="${run.label}"` : "";
      return `<g transform="translate(${x} ${y})"${attrs}><rect class="tone-cell" width="${cellWidth}" height="148" rx="7" fill="transparent"/>${gridLines(cellWidth)}<g transform="translate(${(cellWidth - run.width) / 2} 0)" color="#245d91" ${strokeGroup} stroke-width="3.5">${glyphs}</g><text x="${cellWidth / 2}" y="137" fill="#405c52" text-anchor="middle" font-size="10">${names[i]}</text></g>`;
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="${interactive?"group":"img"}" aria-label="${layouts.map((run, i) => names[i] + run.label).join("，")}">${cells.join("")}</svg>`;
  }
  // Keep the original text selectable and searchable. The drawing supplies
  // the same single-storey letter and red tone mark used on the four-tone card.
  const vowel = "[āáǎàōóǒòēéěèīíǐìūúǔùǖǘǚǜ]";
  const toneList = new RegExp(`(^|[^\\p{Script=Latin}])(${vowel}(?:[、，,／/\\s]+${vowel})+)(?!\\p{Script=Latin})`,"gu");
  function markToneLists(escapedText) {
    return escapedText.replace(toneList, (_, prefix, list) => prefix + list.replace(new RegExp(vowel,"gu"), form => {
      const run = writingSequence(form);
      const glyphs = run.strokes.map(stroke => drawStroke(stroke,stroke.isTone ? 'color="#a63536"' : "")).join("");
      return `<span class="inline-tone">${form}<svg aria-hidden="true" viewBox="-3 13 ${run.width+6} 77"><g ${strokeGroup} color="#245d91" stroke-width="4.2">${glyphs}</g></svg></span>`;
    }));
  }
  function strokeHint(input) {
    const text = String(input ?? "").trim();
    const isolated = standaloneTone(text);
    if (isolated) return toneMovements[isolated];
    const groups = splitLetters(text);
    if (groups.length === 0) return "";
    if (groups.length > 1) {
      const marked = groups.find(letter => letter.tone);
      const accent = marked ? `写完音节，再把调号写在 ${marked.diaeresis ? "ü" : marked.base} 上方。` : "";
      return `从左向右写，每个字母占好自己的格子。${accent}`;
    }
    const [{ base, diaeresis, tone }] = groups;
    let hint = letters[base][2];
    if (base === "i") hint += tone ? "用调号替换小点。" : "再在上格点一点。";
    if (diaeresis) hint += "在上格轻点两点。";
    if (tone) hint += (diaeresis ? "调号写在两点上面。" : "") + toneMovements[tone];
    return hint;
  }
  function writingModels(lesson) {
    const cards = lesson.envelopeReview || lesson.envelopeTargets ||
      (!lesson.book && !lesson.envelopeSound && lesson.envelopeKey ? [lesson.envelopeKey] : []);
    return [...new Set([...(lesson.writeModels || []), lesson.trace, ...cards])];
  }

  function mountStrokePlayer(host, models, initial, onChange) {
    let current = models.includes(initial) ? initial : models[0];
    let written, activeStroke, film, step, status, paths;

    function render() {
      written = 0;
      activeStroke = null;
      const choices = models.length > 1 ? `<div class="writing-models" role="group" aria-label="选择要写的拼音">${models.map((model,i) =>
        `<button type="button" data-model="${i}" aria-pressed="${model === current}">${makeLetterArt(model)}</button>`).join("")}</div>` : "";
      host.innerHTML = `${choices}<button type="button" class="writing-film" data-ink="step" aria-label="点四线格写下一笔">${makeStrokeAnimation(current)}</button>
        <div class="writing-status" role="status"></div>
        <div class="writing-controls"><button type="button" class="mail-control main-control" data-ink="step">下一笔</button>
        <button type="button" class="mail-control" data-ink="reset">从头再写</button></div>`;
      film = host.querySelector(".writing-film");
      step = host.querySelector(".writing-controls [data-ink=step]");
      status = host.querySelector(".writing-status");
      paths = host.querySelectorAll(".pyp-stroke");
      status.textContent = `${current} · 共 ${paths.length} 笔`;
    }

    function choose(index) {
      current = models[index];
      render();
      onChange?.(current);
      host.querySelector(`[data-model="${index}"]`)?.focus({preventScroll:true});
    }

    function finishStroke(stroke) {
      stroke.classList.replace("pyp-writing","pyp-written");
      stroke.removeAttribute("stroke-dasharray");
      stroke.removeAttribute("stroke-dashoffset");
      activeStroke = null;
      if (written < paths.length) {
        film.removeAttribute("aria-disabled");
        step.removeAttribute("aria-disabled");
        step.textContent = "下一笔";
        return;
      }
      const next = models[models.indexOf(current) + 1];
      if (next) {
        step.dataset.ink = "next-model";
        step.textContent = `接着写 ${next}`;
        step.removeAttribute("aria-disabled");
      } else {
        step.textContent = "写完了";
      }
    }

    function writeNextStroke() {
      if (activeStroke || written >= paths.length) return;
      const stroke = paths[written++];
      activeStroke = stroke;
      film.setAttribute("aria-disabled","true");
      step.setAttribute("aria-disabled","true");
      step.textContent = "正在写…";
      status.textContent = `${current} · 第 ${written} / ${paths.length} 笔 · ${stroke.dataset.strokeName}`;
      const dot = stroke.localName === "circle";
      const size = dot ? stroke.r.baseVal.value : stroke.getTotalLength();
      if (dot) stroke.setAttribute("r",0);
      else {
        stroke.setAttribute("stroke-dasharray",`${size} ${size + 1}`);
        stroke.setAttribute("stroke-dashoffset",size);
      }
      stroke.classList.add("pyp-writing");
      const start = performance.now();
      function drawFrame(now) {
        if (activeStroke !== stroke || !stroke.isConnected) return;
        const progress = Math.min(1,Math.max(0,(now - start) / 2000));
        if (dot) stroke.setAttribute("r",size * progress);
        else stroke.setAttribute("stroke-dashoffset",size * (1 - progress));
        if (progress < 1) requestAnimationFrame(drawFrame);
        else finishStroke(stroke);
      }
      requestAnimationFrame(drawFrame);
    }

    host.onclick = event => {
      const button = event.target.closest("button");
      if (!button || !host.contains(button)) return;
      if (button.hasAttribute("data-model")) {
        const i = Number(button.dataset.model);
        if (current !== models[i]) choose(i);
        return;
      }
      if (button.dataset.ink === "reset") {
        render();
        step.focus({preventScroll:true});
        return;
      }
      if (button.dataset.ink === "next-model") {
        choose(models.indexOf(current) + 1);
        return;
      }
      if (button.dataset.ink === "step") writeNextStroke();
    };
    host.onkeydown = event => {
      if (event.repeat && event.key === "Enter" && event.target.closest("[data-ink]")) event.preventDefault();
    };
    render();
  }

  window.writingModels = writingModels;
  window.markToneLists = markToneLists;
  window.mountStrokePlayer = mountStrokePlayer;
  window.makeCopybook = makeCopybook;
  window.makeLetterArt = makeLetterArt;
  window.makeStrokeAnimation = makeStrokeAnimation;
  window.makeToneGrid = makeToneGrid;
  window.makeFourToneGrid = makeFourToneGrid;
  window.strokeHint = strokeHint;
})();
