/* InfraPath Pro — Offline-First Service Worker */
const CACHE_NAME = "infrapath-pro-v26";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./favicon.ico",
  "./css/main.css",
  "./js/logger.js",
  "./js/api-client.js",
  "./js/data.js",
  "./js/i18n.js",
  "./js/domain.js",
  "./js/store.js",
  "./js/sync-engine.js",
  "./js/topology.js",
  "./js/exam-data.js",
  "./js/exam-engine.js",
  "./js/timer.js",
  "./js/ai.js",
  "./js/notion.js",
  "./js/simulator-models.js",
  "./js/simulator-data.js",
  "./js/curriculum-data.js",
  "./js/simulator-engine.js",
  "./js/simulator-views.js",
  "./js/views.js",
  "./js/audio.js",
  "./js/app.js",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/brand-mark.png",
  "./assets/icons/logo.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Never cache local API calls or cross-origin requests
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) {
    return;
  }

  // Network-first for HTML/JS/CSS so updates appear immediately, falling back to cache offline
  event.respondWith(
    fetch(req, { cache: "no-cache" })
      .then((networkResp) => {
        if (networkResp && networkResp.ok) {
          const copy = networkResp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return networkResp;
      })
      .catch(() =>
        caches.match(req).then((cached) => {
          if (cached) return cached;
          if (req.mode === "navigate" || req.destination === "document") {
            return caches.match("./index.html");
          }
          return new Response("Not found", { status: 404, statusText: "Not Found" });
        })
      )
  );
});
