// Keep each book or word picture attached to its word even when cards are reordered.
(() => {
  "use strict";
  const sheets = new Map();
  function loadSheet(name) {
    if (sheets.has(name)) return sheets.get(name);
    const source = document.getElementById("art-" + name);
    const encoded = source.textContent.trim();
    let url;
    if (typeof URL.createObjectURL === "function") {
      const bytes = Uint8Array.from(atob(encoded), char => char.charCodeAt(0));
      url = URL.createObjectURL(new Blob([bytes], {type:"image/webp"}));
    } else {
      url = "data:image/webp;base64," + encoded;
    }
    const sheet = {url, rows:Number(source.dataset.rows),
      width:Number(source.dataset.tileWidth || 320), height:Number(source.dataset.tileHeight || 240)};
    sheets.set(name, sheet);
    return sheet;
  }

  window.coursePicture = function coursePicture(reference, description) {
    if (!reference.includes("/")) return window.scenePicture(reference);
    const [name, tile] = reference.split("/");
    const sheet = loadSheet(name);
    const {width,height} = sheet;
    const x = Number(tile) % 4 * width;
    const y = Math.floor(Number(tile) / 4) * height;
    const alt = description.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    return `<svg role="img" aria-label="${alt}" viewBox="0 0 ${width} ${height}"><svg width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}" overflow="hidden"><image width="${4 * width}" height="${sheet.rows * height}" href="${sheet.url}"/></svg></svg>`;
  };

  window.storyIllustration = function storyIllustration(reference, description) {
    return `<details class="story-illustration"><summary><span class="show-drawing">看插图</span><span class="hide-drawing">收起插图</span></summary><div class="story-drawing">${window.coursePicture(reference, description)}</div></details>`;
  };
})();
