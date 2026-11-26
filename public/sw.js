// Service Worker mínimo do PWA.
// - Só toca em IMAGENS (GET). HTML, JS, CSS, API e SSE passam direto pela rede.
// - Imagens: rede primeiro; o cache só é usado se a rede falhar (offline),
//   então logo/arte nova aparece logo após o deploy.
// - Ao trocar a identidade visual, suba CACHE_VERSION: o activate apaga os caches antigos.
const CACHE_VERSION = "rodadapremio-2026-11-25";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", event => event.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(key => key !== CACHE_VERSION).map(key => caches.delete(key))))
    .then(() => self.clients.claim())
));

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET" || req.destination !== "image") return;
  event.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok && new URL(req.url).origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then(cache => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
