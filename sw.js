// Only serve this course's two entry URLs. The media loader caches verified
// MP3/WebP entries separately. Other sites, PDFs and external videos pass through.
const root = self.registration.scope;
const index = new URL("index.html", root).href;
const cacheName = "pinyin-post-page-1";

async function savePage(response) {
  if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) return false;
  // Don't replace a working copy with a sign-in page or truncated response.
  const text = await response.clone().text();
  if (!text.includes('id="media-index"') || !text.trimEnd().endsWith("</html>")) return false;
  const pages = await caches.open(cacheName);
  await pages.put(root,response);
  return true;
}

async function refresh(firstVisit) {
  const response = await fetch(root, {cache:firstVisit ? "force-cache" : "no-cache"});
  if (!await savePage(response) && firstVisit) return refresh(false);
}

self.addEventListener("install", event=>{
  // An upgrade may start from a direct link while the normal entry is still
  // in the HTTP cache. Revalidate that entry before serving it offline again.
  event.waitUntil(refresh(!self.registration.active).then(()=>self.skipWaiting()));
});
self.addEventListener("activate", event=>{
  event.waitUntil(self.clients.claim());
});
self.addEventListener("fetch", event=>{
  const req = event.request;
  // Browsers can include the lesson fragment in a navigation event.
  const url = new URL(req.url);
  url.hash = "";
  const direct = url.searchParams.has("v");
  if (direct) url.searchParams.delete("v");
  if (req.method!=="GET" || req.mode!=="navigate" || ![root,index].includes(url.href)) return;
  const saved = caches.open(cacheName).then(pages=>pages.match(root)).catch(()=>null);
  if (direct) {
    // An explicit version link opens the published copy even on an older
    // installation. If bookmarked, it still works without a connection.
    const live = fetch(req);
    event.waitUntil(live.then(response=>savePage(response.clone())).catch(()=>{}));
    event.respondWith(live.catch(async error=>{
      const page = await saved;
      if (page) return page;
      throw error;
    }));
    return;
  }
  // Opening a lesson never waits for the version check. An updated page is
  // picked up on the next visit, without interrupting a child mid-exercise.
  event.respondWith(saved.then(response=>response || fetch(req)));
  event.waitUntil(refresh(false).catch(()=>{}));
});
