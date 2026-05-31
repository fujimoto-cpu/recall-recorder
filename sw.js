// Recall PWA Service Worker
// HTML/ナビゲーションは network-first（常に最新を取得・更新が即反映）、
// 静的アセット（icon/manifest）は cache-first。オフライン時はキャッシュにフォールバック。
const CACHE = "recall-v2";
const ASSETS = ["./", "./index.html", "./manifest.json", "./icon.svg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return; // アップロード等POSTは素通し
  const url = new URL(e.request.url);
  const isHTML = e.request.mode === "navigate" || url.pathname === "/" || url.pathname.endsWith(".html");

  if (isHTML) {
    // network-first: 最新HTMLを優先、失敗時のみキャッシュ
    e.respondWith(
      fetch(e.request).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return r;
      }).catch(() => caches.match(e.request).then(h => h || caches.match("./index.html")))
    );
    return;
  }
  // cache-first: アセット
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
