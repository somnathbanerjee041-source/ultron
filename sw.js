// ULTRON OS — PWA Service Worker (App Shell Cache + Network-Only API)
const CACHE_NAME = "ultron-os-shell-v1";
const APP_SHELL_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json"
];

// Install event: App shell files cache karo
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL_ASSETS))
  );
  self.skipWaiting();
});

// Activate event: Purane caches clean karo
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

// Fetch event: API calls hamesha network par bhejo, app shell offline fallback ke saath serve karo
self.addEventListener("fetch", (event) => {
  const req = event.request;

  // POST ya Supabase Edge Function calls ko cache mat karo
  if (req.method !== "GET" || req.url.includes("supabase.co")) {
    return;
  }

  event.respondWith(
    caches.match(req).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(req)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && req.url.startsWith(self.location.origin)) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return networkResponse;
        })
        .catch(() => caches.match("./index.html"));
    })
  );
});