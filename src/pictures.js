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
    const sheet = {url, rows:Number(source.dataset.rows)};
    sheets.set(name, sheet);
    return sheet;
  }

  window.coursePicture = function coursePicture(reference, description) {
    if (!reference.includes("/")) return window.scenePicture(reference);
    const [name, tile] = reference.split("/");
    const sheet = loadSheet(name);
    const x = Number(tile) % 4 * 320;
    const y = Math.floor(Number(tile) / 4) * 240;
    const alt = description.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    return `<svg role="img" aria-label="${alt}" viewBox="0 0 320 240"><svg width="320" height="240" viewBox="${x} ${y} 320 240" overflow="hidden"><image width="1280" height="${sheet.rows * 240}" href="${sheet.url}"/></svg></svg>`;
  };
})();
