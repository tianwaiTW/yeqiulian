const CACHE = "wf-board-v38";
const SHELL = ["./", "./index.html", "./styles.css", "./app.js", "./config.js", "./app-version.js", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png"];
const DATA_PREFIX = "./data/";

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (url.pathname.startsWith(new URL(self.registration.scope).pathname + "data/")) {
    // 数据：网络优先，失败回退缓存（离线也能看上次数据）
    e.respondWith(
      fetch(e.request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      }).catch(() => caches.match(e.request))
    );
    return;
  }
  // 应用外壳：缓存优先
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }))
  );
});
