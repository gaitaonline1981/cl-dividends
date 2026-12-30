/* Service worker — Crypto Lunaticos · Inteligencia de Dividendos
   Shell cache-first + datos (data/) network-first con fallback a caché.
   Las respuestas servidas desde caché llevan X-CL-From-Cache: 1 para que la
   app avise "mostrando último corte guardado" aunque navigator.onLine sea true. */
const CACHE = "cl-dash-v1";

const PRECACHE = [
  "./",
  "index.html",
  "styles.css",
  "app.js",
  "logo.svg",
  "manifest.webmanifest",
  "vendor/chart.umd.min.js",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-512-maskable.png",
  "icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all([
          ...keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)),
          self.skipWaiting(),
        ])
      )
      .then(() => self.clients.claim())
  );
});

// Marca una respuesta como servida desde caché (aviso de corte en la app).
async function mark(res) {
  const m = new Response(await res.clone().arrayBuffer(), {
    status: res.status,
    headers: res.headers,
  });
  m.headers.set("X-CL-From-Cache", "1");
  return m;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  if (!req.url.startsWith(self.location.origin)) return;

  // Datos: red primero; si falla o no está ok, último corte cacheado.
  if (new URL(req.url).pathname.includes("/data/")) {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          if (!res || !res.ok) {
            const cached = await caches.match(req);
            return cached ? mark(cached) : res;
          }
          event.waitUntil(
            caches.open(CACHE).then((c) => c.put(req, res.clone()))
          );
          return res;
        } catch (err) {
          const cached = await caches.match(req);
          return cached ? mark(cached) : Response.error();
        }
      })()
    );
    return;
  }

  // Shell y assets: caché primero, red como respaldo.
  event.respondWith(
    (async () => {
      const hit = await caches.match(req);
      if (hit) return mark(hit);
      try {
        const res = await fetch(req);
        if (res && res.ok) {
          event.waitUntil(
            caches.open(CACHE).then((c) => c.put(req, res.clone()))
          );
        }
        return res;
      } catch (err) {
        return Response.error();
      }
    })()
  );
});
