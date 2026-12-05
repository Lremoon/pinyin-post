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
    return `<div class="story-illustration"><button type="button" class="smallbtn story-toggle" aria-expanded="false">看插图</button><div class="story-drawing">${window.coursePicture(reference, description)}</div></div>`;
  };

  document.addEventListener("click", event => {
    const button = event.target.closest(".story-toggle");
    if (!button) return;
    const expanded = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!expanded));
    button.textContent = expanded ? "看插图" : "收起插图";
  });
})();
