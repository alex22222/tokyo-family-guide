const CACHE = "tokyo-family-guide-v23";
const FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./routes.js",
  "./maps.js",
  "./weather.js",
  "./vendor/leaflet/leaflet.js",
  "./vendor/leaflet/leaflet.css",
  "./vendor/leaflet/images/layers.png",
  "./vendor/leaflet/images/layers-2x.png",
  "./vendor/leaflet/images/marker-icon.png",
  "./favicon.svg",
  "./manifest.json",
  "./apple-touch-icon.png",
  "./icon-192.png",
  "./icon-512.png",
  "./og.jpg",
  "./header-fuji.jpg"
];

function isFreshRequest(request) {
  if (request.mode === "navigate") return true;
  const path = new URL(request.url).pathname;
  return path.endsWith("/") || path.endsWith("/index.html") || path.endsWith("/styles.css") || path.endsWith("/app.js") || path.endsWith("/routes.js") || path.endsWith("/maps.js") || path.endsWith("/weather.js");
}

async function putCache(request, response) {
  const cache = await caches.open(CACHE);
  await cache.put(request, response.clone());
  if (request.mode === "navigate") await cache.put("./index.html", response.clone());
}

async function networkFirst(request) {
  try {
    const response = await fetch(request, { cache: "no-store" });
    if (response && response.ok) await putCache(request, response);
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (request.mode === "navigate") {
      const fallback = await caches.match("./index.html");
      if (fallback) return fallback;
    }
    throw error;
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.hostname === "api.open-meteo.com") {
    event.respondWith(fetch(event.request, { cache: "no-store" }));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (isFreshRequest(event.request)) {
    event.respondWith(networkFirst(event.request));
    return;
  }
  event.respondWith(
    fetch(event.request).then((response) => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy));
      }
      return response;
    }).catch(() => caches.match(event.request).then((cached) => cached || caches.match("./index.html")))
  );
});
