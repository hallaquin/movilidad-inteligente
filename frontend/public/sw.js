/* Service worker: lets the app open without connection, with routes and stops.
   Live data (positions and arrival times) is never cached: old values would mislead. */
const CACHE = "transport-v1";
const OFFLINE_DATA = "/api/network";

async function precache() {
  const cache = await caches.open(CACHE);
  const page = await fetch("/", { cache: "reload" });
  const html = await page.clone().text();
  await cache.put("/", page);
  // The build gives scripts and styles hashed names: read them from the page.
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  await cache.addAll([...assets, OFFLINE_DATA, "/logo-gob-mincyt.png", "/manifest.json", "/icons/icon-192.png"]);
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request, fallbackKey = request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(fallbackKey, response.clone());
    else if (response.status >= 500) return (await cache.match(fallbackKey)) || response;
    return response;
  } catch (error) {
    const cached = await cache.match(fallbackKey);
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (url.pathname === OFFLINE_DATA) {
    event.respondWith(networkFirst(request));
  } else if (url.pathname.startsWith("/api/") || /^\/(docs|redoc|openapi\.json)/.test(url.pathname)) {
    return; // straight to the network
  } else if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, "/"));
  } else {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request)));
  }
});
