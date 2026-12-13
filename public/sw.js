// Service worker – fonctionnement hors ligne de l'outil d'évaluation CDR.
// Stratégie : navigation en réseau d'abord (repli sur le cache), ressources en cache d'abord.
// Toute nouvelle version doit changer CACHE_VERSION pour purger l'ancien cache.

const CACHE_VERSION = "cdr-eval-v2.4.6";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./vite.svg",
  "./img/anamed.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation : réseau d'abord pour récupérer la dernière version, cache en secours.
  // Une réponse en erreur (502 d'un proxy, 5xx) est traitée comme une coupure :
  // on sert la version en cache plutôt qu'une page d'erreur.
  if (request.mode === "navigate") {
    const repli = () =>
      caches.match(request).then((cached) => cached || caches.match("./index.html"));

    event.respondWith(
      fetch(request)
        .then((response) => {
          if (!response || !response.ok) return repli();
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(repli)
    );
    return;
  }

  // Ressources statiques : cache d'abord, puis réseau (et mise en cache).
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
