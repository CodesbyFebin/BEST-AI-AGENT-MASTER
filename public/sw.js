/*
 * BestAIAgent.in service worker — offline discovery.
 *
 * Cache name is versioned and must match PWA_CACHE in lib/ultimate/platform.ts.
 * tests/ultimate-modules.test.mjs asserts the two are equal.
 *
 * Strategy:
 *   navigation  → network first, cached copy fallback, then the offline page
 *   /_next/static → cache first (content-hashed filenames never change)
 *   everything else → untouched
 */

const CACHE = "bestaiagent-v1";
const OFFLINE_URL = new URL("offline/", self.registration.scope).pathname;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(async (cache) => {
        const response = await fetch(OFFLINE_URL, { cache: "no-store" });
        if (!response.ok) throw new Error("Offline page precache failed: " + response.status);
        await cache.put(OFFLINE_URL, response);
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("bestaiagent-") && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {}));
          }
          return response;
        })
        .catch(async () => (await (await caches.open(CACHE)).match(request)) || (await (await caches.open(CACHE)).match(OFFLINE_URL)) || Response.error())
    );
    return;
  }

  if (url.pathname.includes("/_next/static/")) {
    event.respondWith(
      caches.open(CACHE).then((cache) => cache.match(request)).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {}));
            }
            return response;
          })
      )
    );
  }
});
