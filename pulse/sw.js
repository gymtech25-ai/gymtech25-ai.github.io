const CACHE_NAME = "gymtech-pulse-v2.6.2";
const APP_SHELL = [
  "./",
  "./manifest.webmanifest",
  "./logo-gymtech.webp",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./images/anatomy-3d.png",
  "./images/ex-incline-stitch.jpg",
  "./images/ex-pull.jpg",
  "./images/ex-push.jpg",
  "./images/hero-athlete-stitch.jpg",
  "./images/hero-athlete.jpg",
  "./images/hero-welcome.jpg",
];
// Rutas relativas al scope del SW: funciona en raíz (Android / dev) y en subcarpeta (/pulse/).
const SHELL_URL = new URL("./", self.registration.scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return networkRes;
        })
        .catch(() => caches.match(req).then((c) => c || caches.match(SHELL_URL)))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return networkRes;
        })
        .catch(() => cached || caches.match(SHELL_URL));

      return cached || fetchPromise;
    })
  );
});
