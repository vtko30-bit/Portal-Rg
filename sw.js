const CACHE_NAME = "portal-rg-cache-v3";
const APP_SHELL = ["./", "./index.html", "./offline.html", "./manifest.webmanifest", "./icon-rg.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(APP_SHELL);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const isNavigationRequest = event.request.mode === "navigate";

  event.respondWith(
    (async () => {
      if (isNavigationRequest) {
        try {
          const response = await fetch(event.request);
          const cache = await caches.open(CACHE_NAME);
          cache.put(event.request, response.clone());
          return response;
        } catch (error) {
          const cachedPage = await caches.match(event.request);
          if (cachedPage) return cachedPage;
          const offlinePage = await caches.match("./offline.html");
          if (offlinePage) return offlinePage;
          return caches.match("./index.html");
        }
      }

      const cached = await caches.match(event.request);
      if (cached) return cached;

      try {
        const response = await fetch(event.request);
        if (!response || response.status !== 200 || response.type !== "basic") {
          return response;
        }
        const cache = await caches.open(CACHE_NAME);
        cache.put(event.request, response.clone());
        return response;
      } catch (error) {
        return caches.match("./icon-rg.png");
      }
    })()
  );
});
