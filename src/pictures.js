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
    if (window.courseMedia) {
      const [w,h] = {stories:[480,200], "stories-square":[400,400], play1:[314,314], play2:[314,314]}[name] || [320,240];
      return window.courseMedia.picture(reference,description,w,h);
    }
    const sheet = loadSheet(name);
    const {width,height} = sheet;
    const x = Number(tile) % 4 * width;
    const y = Math.floor(Number(tile) / 4) * height;
    const alt = description.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    return `<svg role="img" aria-label="${alt}" viewBox="0 0 ${width} ${height}"><svg width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}" overflow="hidden"><image width="${4 * width}" height="${sheet.rows * height}" href="${sheet.url}"/></svg></svg>`;
  };

  // A browser otherwise embeds entire atlases (including hidden cells) in print PDFs.
  // Rasterize the displayed crop at source resolution. Keep the SVG on decode failure.
  window.prepareCardPictures = async function(sheet) {
    const images = new Map();
    await Promise.all(Array.from(sheet.querySelectorAll(".cut-card svg image"), async item=>{
      if (item.dataset.tile) await window.courseMedia.fill(item);
      const url = item.getAttribute("href");
      const rect = item.parentNode.viewBox.baseVal;
      if (!images.has(url)) {
        const bitmap=new Image();
        bitmap.src=url;
        images.set(url,bitmap);
      }
      const source=images.get(url);
      try {
        await source.decode();
        const canvas=document.createElement("canvas");
        canvas.width=Math.round(rect.width);
        canvas.height=Math.round(rect.height);
        const ctx=canvas.getContext("2d");
        ctx.fillStyle="white";
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(source,rect.x,rect.y,rect.width,rect.height,0,0,canvas.width,canvas.height);
        const pic=new Image();
        pic.alt=item.closest(".cut-card").firstElementChild.getAttribute("aria-label") || "";
        pic.src=canvas.toDataURL("image/jpeg",.94);
        await pic.decode();
        item.closest(".cut-card").replaceChildren(pic);
      } catch { /* The original, clipped artwork remains printable. */ }
    }));
  };

  window.storyIllustration = function storyIllustration(reference, description) {
    return `<div class="story-illustration"><button type="button" class="smallbtn story-toggle" aria-expanded="false">${window.practiceIcons.picture}<span>看插图</span></button><div class="story-drawing">${window.coursePicture(reference, description)}</div></div>`;
  };

  document.addEventListener("click", event => {
    const button = event.target.closest(".story-toggle");
    if (!button) return;
    const expanded = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!expanded));
    button.querySelector("span").textContent = expanded ? "看插图" : "收起插图";
  });
})();
