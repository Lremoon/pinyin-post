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
  const standaloneTone = text => bareTones[text] || (tones[text] ? text : "");
  function splitLetters(text) {
    const groups = [];
    for (const char of text.toLowerCase().replaceAll("ɑ", "a").replaceAll("ɡ", "g").normalize("NFD")) {
      if (Object.hasOwn(letters, char)) groups.push({ base: char, diaeresis: false, tone: "" });
      else if (groups.length && char === "\u0308") groups[groups.length - 1].diaeresis = true;
      else if (groups.length && Object.hasOwn(tones, char)) groups[groups.length - 1].tone = char;
    }
    return groups;
  }
  const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="2.45" fill="currentColor" stroke="none"/>`;
  const toneMark = (key, x, y, scale = 1) =>
    `<path transform="translate(${x} ${y}) scale(${scale})" d="${tones[key]}"/>`;
  function drawLetter(letter, x) {
    const [width, strokes] = letters[letter.base];
    const paths = strokes.map(path => `<path d="${path}"/>`);
    if (letter.base === "j") paths.push(dot(16, 33));
    if (letter.base === "i" && !letter.tone) paths.push(dot(7, 33));
    if (letter.diaeresis) paths.push(dot(10, 36), dot(25, 36));
    if (letter.tone) paths.push(toneMark(letter.tone, width / 2, letter.diaeresis ? 21 : 32));
    return `<g transform="translate(${x} 0)">${paths.join("")}</g>`;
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
  function drawRun({ isolated, groups, runWidth }, start) {
    if (isolated) return toneMark(isolated, start + runWidth / 2, 63, 2.2);
    let cursor = start;
    return groups.map(letter => {
      const svg = drawLetter(letter, cursor);
      cursor += letters[letter.base][0] + gap;
      return svg;
    }).join("");
  }
  function makeCopybook(input) {
    const layout = layoutText(input);
    const { runWidth, label } = layout;
    const width = Math.max(238, 2 * (runWidth + 28));
    const guides = [10, 47, 84, 121].map(y =>
      `<line x1="1" y1="${y}" x2="${width - 1}" y2="${y}" stroke="${y === 84 ? "#91a9a0" : "#bdcdc6"}" stroke-width="${y === 84 ? 1.2 : 1}"/>`);
    const glyphs = drawRun(layout, width / 4 - runWidth / 2);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 131" width="100%" role="img" aria-label="${label} 四线格描写，右侧留给自己写"><g>${guides.join("")}</g><g color="#9db3a9" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.8">${glyphs}</g></svg>`;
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
  function strokeHint(input) {
    const text = String(input ?? "").trim();
    const isolated = standaloneTone(text);
    if (isolated) return toneMovements[isolated];
    const groups = splitLetters(text);
    if (groups.length === 0) return "";
    if (groups.length > 1) {
      const marked = groups.find(letter => letter.tone);
      const accent = marked ? `调号写在 ${marked.diaeresis ? "ü" : marked.base} 上方。` : "";
      return `从左向右写，每个字母占好自己的格子。${accent}`;
    }
    const [{ base, diaeresis, tone }] = groups;
    let hint = letters[base][2];
    if (base === "i") hint += tone ? "用调号替换小点。" : "再在上格点一点。";
    if (diaeresis) hint += "在上格轻点两点。";
    if (tone) hint += (diaeresis ? "调号写在两点上面。" : "") + toneMovements[tone];
    return hint;
  }
  window.makeCopybook = makeCopybook;
  window.makeLetterArt = makeLetterArt;
  window.strokeHint = strokeHint;
})();
