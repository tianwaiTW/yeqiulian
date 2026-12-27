const CACHE = "wf-board-v40";
const CACHE_PREFIX = "wf-board-";
const SHELL = ["./", "./index.html", "./styles.css", "./app.js", "./config.js", "./app-version.js", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png"];
const DATA_PREFIX = "./data/";

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  // Only remove caches owned by this app; never wipe other PWAs hosted on the same origin.
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

// Normalize keys: ignore cache-busting query strings (?t=...) so every load does not create a new entry.
function cacheKeyFor(url) {
  return url.origin + url.pathname;
}

// Network-first with HTTP-error and offline fallback. Fetch bypasses the HTTP cache so a stale
// shell never wins over the network; the Cache API is the single offline source.
async function networkFirst(req) {
  const url = new URL(req.url);
  const key = cacheKeyFor(url);
  try {
    const res = await fetch(req, { cache: "no-store" });
    if (res && res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {});
      return res;
    }
    const hit = await caches.match(key);
    return hit || res;
  } catch (e) {
    const hit = await caches.match(key);
    return hit || Response.error();
  }
}

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  // Cross-origin data/APIs go straight to the network.
  if (url.origin !== self.location.origin) return;
  const scope = new URL(self.registration.scope);
  if (url.pathname.startsWith(scope.pathname + "data/")) {
    e.respondWith(networkFirst(e.request));
    return;
  }
  // App shell (incl. navigation) is network-first with Cache API fallback.
  e.respondWith(networkFirst(e.request));
});
