const cachePrefix = "tic-tac-toe-offline-";
const cacheName = cachePrefix + "1";
const home = new URL("./", self.location.href);
const indexPath = new URL("./index.html", home).pathname;
const assetUrls = ["manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"]
  .map(path => new URL(path, home).href);

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const files = [home.href, ...assetUrls];
    await cache.addAll(files.map(url => new Request(url, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    const oldCaches = names.filter(name => name.startsWith(cachePrefix) && name !== cacheName);
    await Promise.all(oldCaches.map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function loadGame(request) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected) {
      // A failed cache write must not prevent an online game from loading.
      await cache.put(home.href, response.clone()).catch(() => {});
    }
    return response;
  } catch (error) {
    const savedGame = await cache.match(home.href);
    if (savedGame) return savedGame;
    throw error;
  }
}

async function loadAsset(request) {
  const cache = await caches.open(cacheName);
  return (await cache.match(request)) ?? fetch(request);
}

self.addEventListener("fetch", event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== home.origin) return;

  if (request.mode === "navigate" && (url.pathname === home.pathname || url.pathname === indexPath)) {
    event.respondWith(loadGame(request));
  } else if (assetUrls.includes(url.href)) {
    event.respondWith(loadAsset(request));
  }
});
