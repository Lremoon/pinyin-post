// Only handle this course's two entry URLs. Saving a week is the only
// action that writes an offline page or recordings (see src/media.js).
const root = self.registration.scope;
const index = new URL("index.html", root).href;
const cacheName = "pinyin-post-page-2";

// Cache Storage is shared by the entire origin, including sibling projects.
async function retire(name) {
  if (!await caches.has(name)) return;
  const cache = await caches.open(name);
  const old = (await cache.keys()).filter(({url})=>
    url===root || url===index || url.startsWith(root+".post/"));
  await Promise.all(old.map(request=>cache.delete(request)));
  if (!(await cache.keys()).length) await caches.delete(name);
}

self.addEventListener("install", event=>{
  event.waitUntil(self.skipWaiting());
});
self.addEventListener("activate", event=>{
  event.waitUntil(Promise.all([
    self.clients.claim(),
    retire("pinyin-post-page-1").catch(()=>{}),
    retire("pinyin-post-media-1").catch(()=>{})
  ]));
});
self.addEventListener("fetch", event=>{
  const req = event.request;
  // Browsers can include the lesson fragment in a navigation event.
  const url = new URL(req.url);
  url.hash = "";
  url.searchParams.delete("v");
  if (req.method!=="GET" || req.mode!=="navigate" || ![root,index].includes(url.href)) return;
  event.respondWith(fetch(req, {cache:"no-store"}).catch(async error=>{
    const page = await caches.match(root, {cacheName});
    if (page) return page;
    throw error;
  }));
});
