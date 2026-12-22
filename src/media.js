// Only the website needs a network loader. The downloadable HTML embeds its media.
(() => {
  "use strict";
  if (location.protocol==="file:") return;
  const {files, entries, days} = JSON.parse(document.getElementById("media-index").textContent);
  const media = new Map(), jobs = new Map(), urls = new Map(), fullFiles = new Map();
  const queued = new Set(), saved = new Set(), writes = new Map();
  const cache = window.isSecureContext && "caches" in window
    ? caches.open("pinyin-post-media-1").catch(()=>null) : Promise.resolve(null);
  const storageKey = key => {
    const [, , size, crc] = entries[key];
    return new URL(`./.post/${size}-${crc}`, location.href).href;
  };
  const fileUrl = file => `assets/media/${files[file][0]}?v=${files[file][1]}`;
  const transfers = new Map();
  let current, batchTimer, shellSaved = false, savingWeeks = 0;

  // A stale proxy response must never turn one sound or illustration into another.
  const table = Uint32Array.from({length:256}, (_, n)=>{
    for (let i=0; i<8; i++) n = (n & 1) ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n;
  });
  function valid(key, bytes) {
    if (bytes.length !== entries[key][2]) return false;
    let crc = -1;
    for (const byte of bytes) crc = (crc >>> 8) ^ table[(crc ^ byte) & 255];
    return (crc ^ -1) >>> 0 === entries[key][3];
  }

  function storeBlob(key, blob) {
    if (saved.has(key) || writes.has(key)) return;
    const write = cache.then(async db=>{
      if (!db) return;
      await db.put(storageKey(key), new Response(blob));
      saved.add(key);
    }).catch(()=>{}).finally(()=>writes.delete(key));
    writes.set(key, write);
  }
  function deliver(key, bytes, stored) {
    const blob = new Blob([bytes], {type:key.startsWith("art-") ? "image/webp" : "audio/mpeg"});
    media.set(key, blob);
    if (stored) saved.add(key);
    else storeBlob(key,blob);
    jobs.get(key).resolve(blob);
    jobs.delete(key);
  }

  // Consecutive ZIP entries share one request. All offsets refer to uncompressed
  // MP3/WebP bytes. The small intervening ZIP headers are never played or drawn.
  function ranges(keys) {
    const groups = [];
    keys.sort((a,b)=>entries[a][0]-entries[b][0] || entries[a][1]-entries[b][1]);
    for (const key of keys) {
      const [file,start,size] = entries[key];
      let group = groups.at(-1);
      if (!group || group.file!==file || start-group.end>160) {
        group = {file, start, keys:[]};
        groups.push(group);
      }
      group.end = start+size;
      group.keys.push(key);
    }
    return groups;
  }

  async function request(group) {
    const {file, start, end, keys} = group;
    const range = `bytes=${start}-${end-1}`;
    const controller = new AbortController();
    transfers.set(controller,group);
    let timer;
    function resetTimeout() {
      clearTimeout(timer);
      timer = setTimeout(()=>controller.abort(), 15000);
    }
    async function receive(response, length, onData) {
      if (!response.body?.getReader) {
        const data = new Uint8Array(await response.arrayBuffer());
        onData?.(data,data.byteLength);
        if (data.byteLength!==length) throw Error("Incomplete archive");
        return data;
      }
      const reader = response.body.getReader();
      const data = new Uint8Array(length);
      let bytes = 0;
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        resetTimeout();
        data.set(part.value,bytes);
        bytes += part.value.byteLength;
        onData?.(data,bytes);
      }
      if (bytes!==length) throw Error("Interrupted transfer");
      return data;
    }
    resetTimeout();
    try {
      if (!fullFiles.has(file)) {
        const response = await fetch(fileUrl(file), {headers:{Range:range}, signal:controller.signal});
        if (response.status===200) {
          // Some local servers and company proxies ignore Range. Share a single
          // full response in that case, including across concurrent requests.
          if (fullFiles.has(file)) {
            response.body?.cancel().catch(()=>{});
          } else {
            const full = receive(response,files[file][2]).catch(error=>{fullFiles.delete(file); throw error;});
            fullFiles.set(file,full);
          }
        } else if (response.status===206 &&
            response.headers.get("Content-Range")===`bytes ${start}-${end-1}/${files[file][2]}`) {
          // Release early sounds while the rest of this lesson is still arriving.
          let next = 0;
          await receive(response,end-start,(data,bytes)=>{
            while (next < keys.length) {
              const key = keys[next], [,pos,size] = entries[key];
              if (pos+size > start+bytes) break;
              accept(key, data.subarray(pos-start,pos-start+size));
              next++;
            }
          });
          return;
        } else {
          throw Error("Invalid media response " + response.status);
        }
      }
      const data = await fullFiles.get(file);
      for (const key of keys) {
        const [,pos,size] = entries[key];
        accept(key, data.subarray(pos,pos+size));
      }
    } catch (error) {
      controller.abort();
      throw error;
    } finally {
      transfers.delete(controller);
      clearTimeout(timer);
    }
    function accept(key, bytes) {
      if (!valid(key, bytes)) {
        fullFiles.delete(file);
        throw Error("Wrong media version");
      }
      deliver(key, bytes, false);
    }
  }
  async function flush() {
    batchTimer = null;
    const keys = Array.from(queued);
    queued.clear();
    const db = await cache;
    if (db) await Promise.all(keys.map(async key=>{
      try {
        const hit = await db.match(storageKey(key));
        if (!hit) return;
        const bytes = new Uint8Array(await hit.arrayBuffer());
        if (valid(key,bytes)) deliver(key,bytes,true);
      } catch { /* Private mode or a cleared cache: use the network. */ }
    }));
    for (const group of ranges(keys.filter(key=>!media.has(key)))) {
      request(group).catch(error=>{
        for (const key of group.keys) {
          jobs.get(key)?.reject(error);
          jobs.delete(key);
        }
      });
    }
  }
  function load(key) {
    if (media.has(key)) {
      storeBlob(key,media.get(key));
      return Promise.resolve(media.get(key));
    }
    if (!entries[key]) return Promise.reject(Error("Missing media " + key));
    if (!jobs.has(key)) {
      let resolve, reject;
      const promise = new Promise((yes,no)=>{resolve=yes; reject=no;});
      jobs.set(key,{promise,resolve,reject});
      queued.add(key);
      batchTimer ??= setTimeout(flush,0);
    }
    return jobs.get(key).promise;
  }

  const escape = s=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function picture(ref, caption, w, h) {
    const key = "art-"+ref;
    if (!entries[key]) throw Error("Missing illustration " + key);
    return `<svg role="img" aria-label="${escape(caption)}" viewBox="0 0 ${w} ${h}">
      <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><image data-tile="${key}" width="${w}" height="${h}"/>
      <g class="tile-wait" transform="translate(${w/2} ${h/2})" fill="#63816d">
      <circle cx="-24" r="6"/><circle r="6"/><circle cx="24" r="6"/></g></svg></svg>`;
  }
  async function fill(image) {
    const key = image.dataset.tile;
    const blob = await load(key);
    if (!image.isConnected) return;
    if (!urls.has(key)) urls.set(key,URL.createObjectURL(blob));
    image.setAttribute("href",urls.get(key));
  }

  function drawTiles(root) {
    for (const image of root.querySelectorAll("image[data-tile]:not([href])")) {
      fill(image).catch(()=>image.classList.add("tile-error"));
    }
  }
  // Inserted cards may be removed again before the bytes arrive. Never repaint
  // the whole card or reset the child's choice when a download finishes.
  new MutationObserver(records=>{
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType===1 && node.isConnected) drawTiles(node);
      }
    }
  }).observe(document.body,{childList:true, subtree:true});

  function report(state) {
    if (state!==current) return;
    const host = document.getElementById("envelope-host");
    const note = document.getElementById("media-status");
    if (!host || !note) return;
    const complete = state.items.every(key=>media.has(key));
    const offline = shellSaved && state.items.every(key=>saved.has(key));
    const status = complete ? (offline ? "saved" : "ready") : state.failed ? "failed" : "loading";
    host.dataset.media = status;
    note.textContent = {loading:"正在准备本课的图和声音…",ready:"本课图和声音已就绪",
      saved:"✓ 本课已存好，可离线学", failed:"图或声音没下完，联网后可重试"}[status];
  }
  async function prepare(state) {
    state.failed = false;
    report(state);
    const result = await Promise.allSettled(state.items.map(load));
    state.failed = result.some(item=>item.status==="rejected");
    report(state);
    await Promise.all(state.items.map(key=>writes.get(key)));
    report(state);
  }
  function open(day) {
    const previous = current;
    current = {items: day ? days[day-1] : []};
    // Leaving a lesson should free the link for the next one. Keep requests
    // shared with the destination, and never interrupt an explicit week save.
    if (previous && !savingWeeks) {
      for (const [controller,group] of transfers) {
        if (!fullFiles.has(group.file) && group.keys.every(key=>
            previous.items.includes(key) && !current.items.includes(key))) controller.abort();
      }
    }
    if (day) prepare(current);
  }
  function retry() {
    if (current?.items.length) prepare(current);
    drawTiles(document);
  }
  window.addEventListener("online",retry);
  document.addEventListener("click",e=>{
    if (e.target.closest("[data-retry-media]")) retry();
  });

  async function saveWeek(number, progress) {
    let completed = 0;
    const week = days.slice((number-1)*7,number*7);
    // Queue the seven lessons in one pass so neighbouring ranges can merge.
    const savedDays = await Promise.allSettled(week.map(async items=>{
      await Promise.all(items.map(load));
      await Promise.all(items.map(key=>writes.get(key)));
      if (!items.every(key=>saved.has(key))) throw Error("No cache");
      progress(++completed);
    }));
    if (savedDays.some(day=>day.status==="rejected")) throw Error("Incomplete week");
    if (!shellSaved) await pageAvailable();
    if (!shellSaved) throw Error("No saved page");
  }
  async function weekControl(number, list) {
    const box = document.createElement("div");
    box.className = "week-save";
    box.innerHTML = '<button type="button" class="smallbtn">保存本周</button><span role="status"></span>';
    const button = box.firstElementChild;
    const label = box.lastElementChild;
    const db = await cache;
    if (!list.isConnected) return;
    list.before(box);
    if (!db || !("serviceWorker" in navigator)) {
      box.innerHTML = '<a class="smallbtn" href="offline.html" download="拼音邮局.html">下载整套离线版</a>';
      return;
    }
    const keys = new Set(days.slice((number-1)*7,number*7).flat());
    const stored = new Set(await db.keys().then(rows=>rows.map(row=>row.url)).catch(()=>[]));
    if (!box.isConnected) return;
    const missing = [...keys].filter(key=>!stored.has(storageKey(key)));
    const size = missing.reduce((sum,key)=>sum+entries[key][2],0);
    function done() {
      button.disabled = true;
      button.textContent = "✓ 本周已存好";
      label.textContent = "用这个浏览器打开原网址，离线也能学。";
    }
    if (!size && await pageAvailable() && shellSaved) {done(); return;}
    const amount = size<1000000 ? Math.ceil(size/1000)+" KB" : (size/1000000).toFixed(1)+" MB";
    label.textContent = size ? "提前保存本周的图和声音，约 "+amount+"。" : "检查本周是否可离线学习。";
    button.onclick = async ()=>{
      button.disabled = true;
      button.textContent = "保存中…";
      const progress = n=>{label.textContent="第 "+number+" 周　"+n+" / 7 课";};
      progress(0);
      savingWeeks++;
      try {
        await saveWeek(number,progress);
        done();
      } catch {
        button.disabled = false;
        button.textContent = "继续保存";
        label.innerHTML = '没存完，请检查网络和浏览器存储空间，也可以<a href="offline.html" download="拼音邮局.html">下载整套离线版</a>。';
      } finally {
        savingWeeks--;
      }
    };
  }

  let checkPage;
  async function pageAvailable() {
    let timer;
    try {
      return await Promise.race([checkPage, new Promise(resolve=>{timer=setTimeout(()=>resolve(false),8000);})]);
    } finally {
      clearTimeout(timer);
    }
  }
  if (window.isSecureContext && "serviceWorker" in navigator) {
    checkPage = navigator.serviceWorker.register("./sw.js").then(registration=>{
      // The previous worker ignored version links. A direct visit to a new
      // release should refresh that worker even in a recently opened browser.
      if (registration.active && !registration.installing && new URLSearchParams(location.search).has("v")) {
        registration.update().catch(()=>{});
      }
      return navigator.serviceWorker.ready;
    })
      .then(async ()=>{
        const pages = await caches.open("pinyin-post-page-1");
        shellSaved = !!await pages.match(new URL("./", location.href));
        if (current) report(current);
        return shellSaved;
      }).catch(()=>false);
  }
  window.courseMedia = {load, picture, fill, open, weekControl};
})();
