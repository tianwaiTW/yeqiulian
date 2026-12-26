const CACHE = "wf-board-v39";
const SHELL = ["./", "./index.html", "./styles.css", "./app.js", "./config.js", "./app-version.js", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png"];
const DATA_PREFIX = "./data/";

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// 网络优先：成功就回写缓存并返回最新内容；失败（离线）回退缓存
function networkFirst(req, noStore) {
  const p = noStore ? fetch(req, { cache: "no-store" }) : fetch(req);
  return p.then(res => {
    if (res && res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
    }
    return res;
  }).catch(() => caches.match(req).then(hit => hit || Response.error()));
}

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  // 跨域请求（如 GitHub Pages 的数据接口）直接走网络，不经过 SW
  if (url.origin !== self.location.origin) return;
  const scope = new URL(self.registration.scope);
  if (url.pathname.startsWith(scope.pathname + "data/")) {
    // 数据：网络优先，失败回退缓存（离线也能看上次数据）
    e.respondWith(networkFirst(e.request, false));
    return;
  }
  // 应用外壳：网络优先（保证拿到新版本），失败回退缓存（离线可用）
  const isNav = e.request.mode === "navigate";
  e.respondWith(networkFirst(e.request, !isNav));
});
